require('dotenv').config();
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const { connectMongoDB } = require('./config/db');
const notificationsRouter = require('./routes/notifications');
const quizAttemptsRouter = require('./routes/quizAttempts');
const studyNotesRouter = require('./routes/studyNotes');
const dictionaryCacheRouter = require('./routes/dictionaryCache');
const learningEventsRouter = require('./routes/learningEvents');
const supportTicketsRouter = require('./routes/supportTickets');
const nosqlStatsRouter = require('./routes/nosqlStats');
const aiRouter = require('./routes/ai');
const clipsProgressRouter = require('./routes/clipsProgress');

const app = express();
const PORT = process.env.PORT || 4000;
const isProd = process.env.NODE_ENV === 'production';

app.disable('x-powered-by');
app.set('trust proxy', 1);

app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), geolocation=(), microphone=(self)');
  res.setHeader('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
  next();
});

const allowedOrigins = Array.from(
  new Set(
    (
      process.env.CORS_ORIGINS ||
      [
        'https://verbmaster-1.vercel.app',
        'https://verbmaster-web-production.up.railway.app',
        'https://verbmaster-api-production.up.railway.app',
        'https://verbmaster-notifications-production.up.railway.app',
        ...(isProd
          ? []
          : [
              'http://127.0.0.1:5500',
              'http://localhost:5500',
              'http://127.0.0.1:5000',
              'http://localhost:5000',
              'http://127.0.0.1:8080',
              'http://localhost:8080',
              'http://127.0.0.1:4173',
              'http://localhost:4173',
            ]),
      ].join(',')
    )
      .split(',')
      .map((s) => s.trim().replace(/\/+$/, ''))
      .filter(Boolean)
  )
);

app.use(
  cors({
    credentials: true,
    origin(origin, callback) {
      const normalized = origin ? origin.replace(/\/+$/, '') : '';
      if (
        !origin ||
        (!isProd && (origin === 'null' || /^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/i.test(normalized))) ||
        allowedOrigins.includes(normalized)
      ) {
        return callback(null, true);
      }
      return callback(new Error('Origen no permitido por CORS'));
    },
  })
);
app.use(express.json({ limit: '2.5mb' }));

app.get('/', (req, res) => {
  res.json({
    service: 'VerbMaster Notifications (Node.js + Express + Mongoose)',
    database: 'MongoDB Atlas',
    health: '/api/health',
  });
});

app.get('/api/health', (req, res) => {
  const states = ['disconnected', 'connected', 'connecting', 'disconnecting'];
  const state = states[mongoose.connection.readyState] || 'unknown';
  res.json({
    service: 'VerbMaster Notifications (Node.js + Express + Mongoose)',
    database: 'MongoDB Atlas',
    mongoState: state,
    timestamp: new Date().toISOString(),
  });
});

app.use('/api/notifications', notificationsRouter);
app.use('/api/quiz-attempts', quizAttemptsRouter);
app.use('/api/study-notes', studyNotesRouter);
app.use('/api/dictionary', dictionaryCacheRouter);
app.use('/api/learning-events', learningEventsRouter);
app.use('/api/support-tickets', supportTicketsRouter);
app.use('/api/nosql', nosqlStatsRouter);
app.use('/api/ai', aiRouter);
app.use('/api/clips-progress', clipsProgressRouter);

async function start() {
  await connectMongoDB();
  app.listen(PORT, () => {
    console.log(`[VerbMaster Notifications] Escuchando en http://127.0.0.1:${PORT}`);
  });
}

if (require.main === module) {
  start();
}

module.exports = { app, start };
