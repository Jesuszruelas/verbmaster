const express = require('express');
const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const QuizAttempt = require('../models/QuizAttempt');
const StudyNote = require('../models/StudyNote');
const DictionaryCache = require('../models/DictionaryCache');
const LearningEvent = require('../models/LearningEvent');
const SupportTicket = require('../models/SupportTicket');
const AiCache = require('../models/AiCache');
const AiConversation = require('../models/AiConversation');
const { verifyJwt } = require('../middleware/auth');

const router = express.Router();

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

// GET /api/nosql/stats (Admin overview across all 6 MongoDB Atlas collections)
router.get('/stats', verifyJwt, async (req, res) => {
  if (req.user.role !== 'Admin') {
    return res.status(403).json({ message: 'Requiere rol Admin.' });
  }
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const [
      notificationsCount,
      quizAttemptsCount,
      studyNotesCount,
      dictionaryCacheCount,
      learningEventsCount,
      supportTicketsCount,
      openTicketsCount,
      aiCacheCount,
      aiConversationsCount,
    ] = await Promise.all([
      Notification.countDocuments(),
      QuizAttempt.countDocuments(),
      StudyNote.countDocuments(),
      DictionaryCache.countDocuments(),
      LearningEvent.countDocuments(),
      SupportTicket.countDocuments(),
      SupportTicket.countDocuments({ estado: { $ne: 'resuelto' } }),
      AiCache.countDocuments(),
      AiConversation.countDocuments(),
    ]);

    return res.json({
      database: 'MongoDB Atlas',
      mongoState: 'connected',
      collections: [
        { name: 'notifications', count: notificationsCount, ttl: '90 días (fechaCreacion)' },
        { name: 'quiz_attempts', count: quizAttemptsCount, ttl: 'Permanente' },
        { name: 'study_notes', count: studyNotesCount, ttl: 'Permanente' },
        { name: 'dictionary_cache', count: dictionaryCacheCount, ttl: '30 días sin consulta' },
        { name: 'learning_events', count: learningEventsCount, ttl: '180 días (fechaCreacion)' },
        { name: 'support_tickets', count: supportTicketsCount, ttl: 'Permanente', openCount: openTicketsCount },
        { name: 'ai_cache', count: aiCacheCount, ttl: '90 días sin uso' },
        { name: 'ai_conversations', count: aiConversationsCount, ttl: '180 días sin actividad' },
      ],
      totalDocuments:
        notificationsCount +
        quizAttemptsCount +
        studyNotesCount +
        dictionaryCacheCount +
        learningEventsCount +
        supportTicketsCount +
        aiCacheCount +
        aiConversationsCount,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error al consultar métricas NoSQL.', error: err.message });
  }
});

module.exports = router;
