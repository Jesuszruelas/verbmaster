const express = require('express');
const mongoose = require('mongoose');
const StudyNote = require('../models/StudyNote');
const { verifyJwt } = require('../middleware/auth');

const router = express.Router();

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

// GET /api/study-notes/user/:usuarioId
router.get('/user/:usuarioId', verifyJwt, async (req, res) => {
  const usuarioId = parseInt(req.params.usuarioId, 10);
  if (Number.isNaN(usuarioId)) {
    return res.status(400).json({ message: 'usuarioId inválido.' });
  }
  if (req.user.id !== usuarioId && req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'No puedes consultar notas de otro usuario.' });
  }
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const filter = { usuarioId };
    if (req.query.mazo && req.query.mazo !== 'all') {
      filter.mazo = String(req.query.mazo);
    }
    if (req.query.verbId) {
      const vid = parseInt(req.query.verbId, 10);
      if (!Number.isNaN(vid)) filter.verbId = vid;
    }

    const notes = await StudyNote.find(filter)
      .sort({ favorito: -1, fechaActualizacion: -1 })
      .limit(200)
      .lean();

    const decks = [...new Set(notes.map((n) => n.mazo).filter(Boolean))];
    return res.json({ notes, decks });
  } catch (err) {
    return res.status(500).json({ message: 'Error al consultar notas de estudio.', error: err.message });
  }
});

// POST /api/study-notes
router.post('/', verifyJwt, async (req, res) => {
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const body = req.body || {};
    const titulo = String(body.titulo || '').trim();
    const contenido = String(body.contenido || '').trim();
    if (!titulo || !contenido) {
      return res.status(400).json({ message: 'Título y contenido son obligatorios.' });
    }

    const tags = Array.isArray(body.etiquetas)
      ? body.etiquetas.map((t) => String(t).trim()).filter(Boolean)
      : String(body.etiquetas || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean);

    const doc = await StudyNote.create({
      usuarioId: req.user.id,
      verbId: body.verbId ? Number(body.verbId) : null,
      verbName: String(body.verbName || '').trim(),
      titulo,
      contenido,
      ejemploPropio: String(body.ejemploPropio || '').trim(),
      mazo: String(body.mazo || 'General').trim() || 'General',
      etiquetas: tags.slice(0, 10),
      favorito: Boolean(body.favorito),
      color: String(body.color || '#007AFF'),
      fechaCreacion: new Date(),
      fechaActualizacion: new Date(),
    });

    return res.status(201).json(doc);
  } catch (err) {
    return res.status(500).json({ message: 'Error al crear nota en MongoDB.', error: err.message });
  }
});

// PUT /api/study-notes/:id
router.put('/:id', verifyJwt, async (req, res) => {
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const doc = await StudyNote.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Nota no encontrada.' });
    if (doc.usuarioId !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Sin permiso para editar esta nota.' });
    }

    const body = req.body || {};
    if (body.titulo !== undefined) doc.titulo = String(body.titulo).trim() || doc.titulo;
    if (body.contenido !== undefined) doc.contenido = String(body.contenido).trim() || doc.contenido;
    if (body.ejemploPropio !== undefined) doc.ejemploPropio = String(body.ejemploPropio).trim();
    if (body.mazo !== undefined) doc.mazo = String(body.mazo).trim() || 'General';
    if (body.verbId !== undefined) doc.verbId = body.verbId ? Number(body.verbId) : null;
    if (body.verbName !== undefined) doc.verbName = String(body.verbName).trim();
    if (body.favorito !== undefined) doc.favorito = Boolean(body.favorito);
    if (body.color !== undefined) doc.color = String(body.color);
    if (body.etiquetas !== undefined) {
      doc.etiquetas = Array.isArray(body.etiquetas)
        ? body.etiquetas.map((t) => String(t).trim()).filter(Boolean)
        : String(body.etiquetas)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }
    doc.fechaActualizacion = new Date();
    await doc.save();

    return res.json(doc);
  } catch (err) {
    return res.status(400).json({ message: 'Error al actualizar nota.', error: err.message });
  }
});

// DELETE /api/study-notes/:id
router.delete('/:id', verifyJwt, async (req, res) => {
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const doc = await StudyNote.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Nota no encontrada.' });
    if (doc.usuarioId !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Sin permiso.' });
    }
    await doc.deleteOne();
    return res.json({ message: 'Nota eliminada.' });
  } catch (err) {
    return res.status(400).json({ message: 'ID inválido.', error: err.message });
  }
});

module.exports = router;
