const express = require('express');
const mongoose = require('mongoose');
const LearningEvent = require('../models/LearningEvent');
const { verifyJwt } = require('../middleware/auth');

const router = express.Router();

const ALLOWED_TYPES = [
  'verb_view',
  'audio_play',
  'dictionary_lookup',
  'quiz_start',
  'quiz_complete',
  'quiz_abandon',
  'note_created',
  'verb_learned',
  'ticket_sent',
];

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

// POST /api/learning-events
router.post('/', verifyJwt, async (req, res) => {
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const body = req.body || {};
    const tipo = ALLOWED_TYPES.includes(body.tipo) ? body.tipo : 'verb_view';
    const doc = await LearningEvent.create({
      usuarioId: req.user.id,
      userName: body.userName || req.user.name || 'Estudiante',
      tipo,
      modulo: String(body.modulo || 'catalogo').slice(0, 40),
      detalles: body.detalles && typeof body.detalles === 'object' ? body.detalles : {},
      fechaCreacion: new Date(),
    });
    return res.status(201).json({ id: doc._id, ok: true });
  } catch (err) {
    return res.status(500).json({ message: 'Error al registrar evento de aprendizaje.', error: err.message });
  }
});

// GET /api/learning-events/user/:usuarioId/summary
router.get('/user/:usuarioId/summary', verifyJwt, async (req, res) => {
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
    const sinceDate = new Date();
    sinceDate.setDate(sinceDate.getDate() - 90);

    const [recentEvents, heatmapRows, byTypeRows] = await Promise.all([
      LearningEvent.find({ usuarioId })
        .sort({ fechaCreacion: -1 })
        .limit(30)
        .lean(),
      LearningEvent.aggregate([
        { $match: { usuarioId, fechaCreacion: { $gte: sinceDate } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$fechaCreacion' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      LearningEvent.aggregate([
        { $match: { usuarioId } },
        { $group: { _id: '$tipo', count: { $sum: 1 } } },
      ]),
    ]);

    const heatmap = {};
    for (const row of heatmapRows) {
      heatmap[row._id] = row.count;
    }

    const breakdown = {};
    for (const row of byTypeRows) {
      breakdown[row._id] = row.count;
    }

    return res.json({
      recentEvents,
      heatmap,
      breakdown,
      totalEvents: Object.values(breakdown).reduce((a, b) => a + b, 0),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error al generar resumen de actividad.', error: err.message });
  }
});

// GET /api/learning-events/admin/analytics
router.get('/admin/analytics', verifyJwt, async (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Requiere rol Admin.' });
  }
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const since14 = new Date();
    since14.setDate(since14.getDate() - 14);

    const [totalEvents, byType, byDay, peakHours, recent] = await Promise.all([
      LearningEvent.countDocuments(),
      LearningEvent.aggregate([
        { $group: { _id: '$tipo', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      LearningEvent.aggregate([
        { $match: { fechaCreacion: { $gte: since14 } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$fechaCreacion' } },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      LearningEvent.aggregate([
        { $group: { _id: { $hour: '$fechaCreacion' }, count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 5 },
      ]),
      LearningEvent.find({}).sort({ fechaCreacion: -1 }).limit(25).lean(),
    ]);

    return res.json({
      totalEvents,
      byType: byType.map((x) => ({ tipo: x._id, count: x.count })),
      byDay: byDay.map((x) => ({ date: x._id, count: x.count })),
      peakHours: peakHours.map((x) => ({ hourUtc: x._id, count: x.count })),
      recent,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error al consultar analítica global.', error: err.message });
  }
});

module.exports = router;
