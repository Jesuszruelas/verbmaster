const express = require('express');
const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const AiConversation = require('../models/AiConversation');
const ClipsProgress = require('../models/ClipsProgress');
const LearningEvent = require('../models/LearningEvent');
const QuizAttempt = require('../models/QuizAttempt');
const StudyNote = require('../models/StudyNote');
const SupportTicket = require('../models/SupportTicket');
const { verifyJwt, verifyInternalKey, verifyInternalOrAdmin, setMinTokenVersion } = require('../middleware/auth');

const router = express.Router();

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

// GET /api/notifications/user/:usuarioId
router.get('/user/:usuarioId', verifyJwt, async (req, res) => {
  const usuarioId = parseInt(req.params.usuarioId, 10);
  if (Number.isNaN(usuarioId)) {
    return res.status(400).json({ message: 'usuarioId inválido.' });
  }

  if (req.user.id !== usuarioId && req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'No puedes consultar avisos de otro usuario.' });
  }

  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const filter = { usuarioId };
    if (req.query.leida === 'false') filter.leida = false;
    if (req.query.leida === 'true') filter.leida = true;

    const docs = await Notification.find(filter)
      .sort({ fechaCreacion: -1 })
      .limit(100)
      .lean();

    return res.json(docs);
  } catch (err) {
    return res.status(500).json({ message: 'Error al consultar notificaciones en MongoDB Atlas.', error: err.message });
  }
});

// POST /api/notifications (creación mediante llave interna desde .NET o Admin)
router.post('/', verifyInternalOrAdmin, async (req, res) => {
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const { usuarioId, tipo, titulo, mensaje, datos } = req.body || {};
    if (!usuarioId || !mensaje) {
      return res.status(400).json({ message: 'usuarioId y mensaje son obligatorios.' });
    }

    const doc = await Notification.create({
      usuarioId: Number(usuarioId),
      tipo: ['examen', 'racha', 'recordatorio', 'sistema'].includes(tipo) ? tipo : 'sistema',
      titulo: titulo || 'Aviso de VerbMaster',
      mensaje,
      datos: datos || {},
      leida: false,
      fechaCreacion: new Date(),
    });

    return res.status(201).json(doc);
  } catch (err) {
    return res.status(500).json({ message: 'Error al crear notificación.', error: err.message });
  }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', verifyJwt, async (req, res) => {
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const doc = await Notification.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Notificación no encontrada.' });

    if (doc.usuarioId !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Sin permiso para modificar esta notificación.' });
    }

    doc.leida = true;
    await doc.save();
    return res.json(doc);
  } catch (err) {
    return res.status(400).json({ message: 'ID de notificación inválido.', error: err.message });
  }
});

// PUT /api/notifications/user/:usuarioId/read-all
router.put('/user/:usuarioId/read-all', verifyJwt, async (req, res) => {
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
    const result = await Notification.updateMany(
      { usuarioId, leida: false },
      { $set: { leida: true } }
    );
    return res.json({ updated: result.modifiedCount });
  } catch (err) {
    return res.status(500).json({ message: 'Error al actualizar notificaciones.', error: err.message });
  }
});

// DELETE /api/notifications/:id
router.delete('/:id', verifyJwt, async (req, res) => {
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const doc = await Notification.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Notificación no encontrada.' });

    if (doc.usuarioId !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Sin permiso para eliminar esta notificación.' });
    }

    await doc.deleteOne();
    return res.json({ message: 'Notificación eliminada.' });
  } catch (err) {
    return res.status(400).json({ message: 'ID de notificación inválido.', error: err.message });
  }
});

// DELETE /api/notifications/user/:usuarioId (invocado al borrar usuario en PostgreSQL)
router.delete('/user/:usuarioId', verifyInternalKey, async (req, res) => {
  const usuarioId = parseInt(req.params.usuarioId, 10);
  if (Number.isNaN(usuarioId)) {
    return res.status(400).json({ message: 'usuarioId inválido.' });
  }

  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const [notifRes] = await Promise.all([
      Notification.deleteMany({ usuarioId }),
      AiConversation.deleteMany({ usuarioId }),
      ClipsProgress.deleteMany({ usuarioId }),
      LearningEvent.deleteMany({ usuarioId }),
      QuizAttempt.deleteMany({ usuarioId }),
      StudyNote.deleteMany({ usuarioId }),
      SupportTicket.deleteMany({ usuarioId }),
    ]);
    return res.json({ deleted: notifRes.deletedCount });
  } catch (err) {
    return res.status(500).json({ message: 'Error al limpiar notificaciones del usuario.', error: err.message });
  }
});

// POST /api/notifications/internal/token-version (sincroniza revocación instantánea desde .NET)
router.post('/internal/token-version', verifyInternalKey, async (req, res) => {
  const { usuarioId, minTokenVersion } = req.body || {};
  const id = parseInt(usuarioId, 10);
  const ver = parseInt(minTokenVersion, 10);
  if (Number.isNaN(id) || Number.isNaN(ver) || ver < 0) {
    return res.status(400).json({ message: 'usuarioId y minTokenVersion válidos son requeridos.' });
  }
  await setMinTokenVersion(id, ver);
  return res.json({ synced: true, usuarioId: id, minTokenVersion: ver });
});

module.exports = router;
