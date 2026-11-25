const express = require('express');
const mongoose = require('mongoose');
const QuizAttempt = require('../models/QuizAttempt');
const { verifyJwt } = require('../middleware/auth');

const router = express.Router();

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

// POST /api/quiz-attempts
router.post('/', verifyJwt, async (req, res) => {
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const body = req.body || {};
    const targetUserId = req.user.role === 'Admin' && body.usuarioId ? Number(body.usuarioId) : req.user.id;
    const totalPreguntas = Math.max(1, Number(body.totalPreguntas || (Array.isArray(body.respuestas) ? body.respuestas.length : 1) || 1));
    const puntaje = Math.max(0, Number(body.puntaje ?? 0));
    const porcentaje = typeof body.porcentaje === 'number'
      ? body.porcentaje
      : Math.round((puntaje / totalPreguntas) * 100);

    const doc = await QuizAttempt.create({
      usuarioId: targetUserId,
      userName: body.userName || req.user.name || 'Estudiante',
      modo: String(body.modo || 'formas'),
      modoLabel: String(body.modoLabel || body.modo || 'Formas Verbales'),
      nivel: String(body.nivel || 'todos'),
      tiempoGramatical: String(body.tiempoGramatical || 'pasado'),
      puntaje,
      totalPreguntas,
      porcentaje,
      aprobado: typeof body.aprobado === 'boolean' ? body.aprobado : porcentaje >= 60,
      duracionSegundos: Math.max(0, Number(body.duracionSegundos || 0)),
      respuestas: Array.isArray(body.respuestas) ? body.respuestas.slice(0, 100) : [],
      metadata: body.metadata && typeof body.metadata === 'object' ? body.metadata : {},
      fechaCreacion: body.fechaCreacion ? new Date(body.fechaCreacion) : new Date(),
    });

    return res.status(201).json(doc);
  } catch (err) {
    return res.status(500).json({ message: 'Error al guardar detalle del quiz en MongoDB.', error: err.message });
  }
});

// GET /api/quiz-attempts/user/:usuarioId
router.get('/user/:usuarioId', verifyJwt, async (req, res) => {
  const usuarioId = parseInt(req.params.usuarioId, 10);
  if (Number.isNaN(usuarioId)) {
    return res.status(400).json({ message: 'usuarioId inválido.' });
  }
  if (req.user.id !== usuarioId && req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'No puedes consultar intentos de otro usuario.' });
  }
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit || '50', 10)));
    const docs = await QuizAttempt.find({ usuarioId })
      .sort({ fechaCreacion: -1 })
      .limit(limit)
      .lean();

    // Agregación ligera de verbos más fallados
    const failedCounts = {};
    for (const attempt of docs) {
      for (const ans of attempt.respuestas || []) {
        if (!ans.isCorrect && ans.verbName) {
          failedCounts[ans.verbName] = (failedCounts[ans.verbName] || 0) + 1;
        }
      }
    }
    const weakVerbs = Object.entries(failedCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 8)
      .map(([verbName, errors]) => ({ verbName, errors }));

    return res.json({ attempts: docs, weakVerbs });
  } catch (err) {
    return res.status(500).json({ message: 'Error al consultar intentos de quiz.', error: err.message });
  }
});

// GET /api/quiz-attempts/admin/recent (Admin / Teacher overview)
router.get('/admin/recent', verifyJwt, async (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Requiere rol Admin.' });
  }
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const docs = await QuizAttempt.find({})
      .sort({ fechaCreacion: -1 })
      .limit(30)
      .lean();

    const weakAgg = await QuizAttempt.aggregate([
      { $unwind: '$respuestas' },
      { $match: { 'respuestas.isCorrect': false, 'respuestas.verbName': { $ne: '' } } },
      { $group: { _id: '$respuestas.verbName', errors: { $sum: 1 } } },
      { $sort: { errors: -1 } },
      { $limit: 10 },
    ]);

    return res.json({
      attempts: docs,
      topFailedVerbs: weakAgg.map((x) => ({ verbName: x._id, errors: x.errors })),
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error al obtener analítica de intentos.', error: err.message });
  }
});

// DELETE /api/quiz-attempts/:id
router.delete('/:id', verifyJwt, async (req, res) => {
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }
  try {
    const doc = await QuizAttempt.findById(req.params.id);
    if (!doc) return res.status(404).json({ message: 'Intento no encontrado.' });
    if (doc.usuarioId !== req.user.id && req.user.role !== 'Admin') {
      return res.status(403).json({ message: 'Sin permiso.' });
    }
    await doc.deleteOne();
    return res.json({ message: 'Intento eliminado.' });
  } catch (err) {
    return res.status(400).json({ message: 'ID inválido.', error: err.message });
  }
});

module.exports = router;
