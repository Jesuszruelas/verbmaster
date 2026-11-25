const express = require('express');
const mongoose = require('mongoose');
const ClipsProgress = require('../models/ClipsProgress');
const { verifyJwt } = require('../middleware/auth');

const router = express.Router();

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

// GET /api/clips-progress/user/:usuarioId
router.get('/user/:usuarioId', verifyJwt, async (req, res) => {
  const usuarioId = parseInt(req.params.usuarioId, 10);
  if (Number.isNaN(usuarioId)) {
    return res.status(400).json({ message: 'usuarioId inválido.' });
  }
  if (req.user.id !== usuarioId && req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Sin permiso para consultar este progreso.' });
  }
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const doc = await ClipsProgress.findOne({ usuarioId }).lean();
    return res.json({
      usuarioId,
      completedIds: doc && Array.isArray(doc.completedIds) ? doc.completedIds : [],
      lastClipId: (doc && doc.lastClipId) || '',
      updatedAt: doc ? doc.updatedAt : null,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error al obtener progreso de clips.', error: err.message });
  }
});

// PUT /api/clips-progress/user/:usuarioId
router.put('/user/:usuarioId', verifyJwt, async (req, res) => {
  const usuarioId = parseInt(req.params.usuarioId, 10);
  if (Number.isNaN(usuarioId)) {
    return res.status(400).json({ message: 'usuarioId inválido.' });
  }
  if (req.user.id !== usuarioId && req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Sin permiso para actualizar este progreso.' });
  }
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const incoming = Array.isArray(req.body?.completedIds)
      ? req.body.completedIds
          .map((x) => String(x || '').trim().slice(0, 80))
          .filter(Boolean)
          .slice(0, 200)
      : [];
    const lastClipId = typeof req.body?.lastClipId === 'string' ? req.body.lastClipId.trim().slice(0, 80) : '';

    const existing = await ClipsProgress.findOne({ usuarioId }).lean();
    const mergedSet = new Set([...(existing?.completedIds || []), ...incoming]);
    const completedIds = [...mergedSet].slice(0, 200);

    const doc = await ClipsProgress.findOneAndUpdate(
      { usuarioId },
      {
        $set: {
          completedIds,
          lastClipId: lastClipId || existing?.lastClipId || '',
          updatedAt: new Date(),
        },
      },
      { upsert: true, new: true }
    ).lean();

    return res.json({
      usuarioId,
      completedIds: doc.completedIds || [],
      lastClipId: doc.lastClipId || '',
      updatedAt: doc.updatedAt,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error al guardar progreso de clips.', error: err.message });
  }
});

module.exports = router;
