const express = require('express');
const mongoose = require('mongoose');
const SupportTicket = require('../models/SupportTicket');
const Notification = require('../models/Notification');
const { verifyJwt, optionalJwt } = require('../middleware/auth');

const router = express.Router();

const ticketRateMap = new Map();
function allowTicketSubmission(ip) {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const maxReqs = 6;
  if (ticketRateMap.size > 500) {
    for (const [k, v] of ticketRateMap.entries()) {
      if (now - v.start > windowMs) ticketRateMap.delete(k);
    }
  }
  const entry = ticketRateMap.get(ip);
  if (!entry || now - entry.start > windowMs) {
    ticketRateMap.set(ip, { start: now, count: 1 });
    return true;
  }
  if (entry.count >= maxReqs) return false;
  entry.count += 1;
  return true;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

// POST /api/support-tickets (público o autenticado)
router.post('/', optionalJwt, async (req, res) => {
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  const clientIp = String(req.headers['x-forwarded-for'] || req.ip || 'local').split(',')[0].trim();
  if (!allowTicketSubmission(clientIp)) {
    return res.status(429).json({ message: 'Demasiados envíos seguidos. Intenta de nuevo en unos minutos.' });
  }

  try {
    const body = req.body || {};
    const nombre = String(body.nombre || (req.user && req.user.name) || '').trim().slice(0, 100);
    const email = String(body.email || (req.user && req.user.email) || '').trim().slice(0, 140);
    const asunto = String(body.asunto || '').trim().slice(0, 160);
    const mensaje = String(body.mensaje || '').trim().slice(0, 2000);
    const categoria = ['contacto', 'error_quiz', 'error_verbo', 'sugerencia', 'soporte'].includes(body.categoria)
      ? body.categoria
      : 'contacto';

    if (!nombre || !email || !asunto || !mensaje) {
      return res.status(400).json({ message: 'Nombre, correo, asunto y mensaje son obligatorios.' });
    }
    if (!EMAIL_RE.test(email)) {
      return res.status(400).json({ message: 'Ingresa un correo electrónico válido.' });
    }

    const doc = await SupportTicket.create({
      usuarioId: req.user ? req.user.id : null,
      nombre,
      email,
      categoria,
      asunto,
      mensaje,
      estado: 'abierto',
      contexto: body.contexto && typeof body.contexto === 'object' ? body.contexto : {},
      respuestas: [],
      fechaCreacion: new Date(),
      fechaActualizacion: new Date(),
    });

    return res.status(201).json(doc);
  } catch (err) {
    return res.status(500).json({ message: 'Error al registrar ticket en MongoDB.', error: err.message });
  }
});

// GET /api/support-tickets/user/:usuarioId
router.get('/user/:usuarioId', verifyJwt, async (req, res) => {
  const usuarioId = parseInt(req.params.usuarioId, 10);
  if (Number.isNaN(usuarioId)) {
    return res.status(400).json({ message: 'usuarioId inválido.' });
  }
  if (req.user.id !== usuarioId && req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Sin permiso.' });
  }
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const docs = await SupportTicket.find({ usuarioId })
      .sort({ fechaActualizacion: -1 })
      .limit(50)
      .lean();
    return res.json(docs);
  } catch (err) {
    return res.status(500).json({ message: 'Error al consultar tus reportes.', error: err.message });
  }
});

// GET /api/support-tickets (Admin)
router.get('/', verifyJwt, async (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Requiere rol Admin.' });
  }
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const filter = {};
    if (req.query.estado && req.query.estado !== 'all') filter.estado = req.query.estado;
    if (req.query.categoria && req.query.categoria !== 'all') filter.categoria = req.query.categoria;

    const docs = await SupportTicket.find(filter)
      .sort({ fechaCreacion: -1 })
      .limit(150)
      .lean();
    return res.json(docs);
  } catch (err) {
    return res.status(500).json({ message: 'Error al listar tickets.', error: err.message });
  }
});

// PUT /api/support-tickets/:id/reply (Admin)
router.put('/:id/reply', verifyJwt, async (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Requiere rol Admin.' });
  }
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const doc = await SupportTicket.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Ticket no encontrado.' });

    const body = req.body || {};
    if (body.estado && ['abierto', 'en_revision', 'resuelto'].includes(body.estado)) {
      doc.estado = body.estado;
    }

    const replyMsg = String(body.mensaje || '').trim();
    if (replyMsg) {
      doc.respuestas.push({
        autorNombre: req.user.name || 'Administrador',
        autorRol: 'Admin',
        mensaje: replyMsg,
        fecha: new Date(),
      });
    }

    doc.fechaActualizacion = new Date();
    await doc.save();

    if (doc.usuarioId && replyMsg) {
      try {
        await Notification.create({
          usuarioId: doc.usuarioId,
          tipo: 'sistema',
          titulo: `Respuesta a tu reporte: ${doc.asunto}`,
          mensaje: replyMsg,
          datos: { ticketId: String(doc._id), estado: doc.estado },
          leida: false,
          fechaCreacion: new Date(),
        });
      } catch { }
    }

    return res.json(doc);
  } catch (err) {
    return res.status(400).json({ message: 'Error al actualizar ticket.', error: err.message });
  }
});

// DELETE /api/support-tickets/:id (Admin)
router.delete('/:id', verifyJwt, async (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Requiere rol Admin.' });
  }
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const doc = await SupportTicket.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Ticket no encontrado.' });
    return res.json({ message: 'Ticket eliminado.' });
  } catch (err) {
    return res.status(400).json({ message: 'ID inválido.', error: err.message });
  }
});

module.exports = router;
