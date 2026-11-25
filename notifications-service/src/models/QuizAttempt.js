const mongoose = require('mongoose');

const quizAnswerSchema = new mongoose.Schema(
  {
    verbId: { type: Number, required: false },
    verbName: { type: String, default: '' },
    translation: { type: String, default: '' },
    prompt: { type: String, default: '' },
    targetForm: { type: String, default: '' },
    userAnswer: { type: String, default: '' },
    correctAnswer: { type: String, default: '' },
    isCorrect: { type: Boolean, required: true },
    timeSpentMs: { type: Number, default: 0 },
  },
  { _id: false }
);

const quizAttemptSchema = new mongoose.Schema(
  {
    usuarioId: {
      type: Number,
      required: true,
      index: true,
    },
    userName: {
      type: String,
      default: 'Estudiante',
    },
    modo: {
      type: String,
      required: true,
      default: 'formas',
      trim: true,
    },
    modoLabel: {
      type: String,
      default: 'Formas Verbales',
    },
    nivel: {
      type: String,
      default: 'todos',
    },
    tiempoGramatical: {
      type: String,
      default: 'pasado',
    },
    puntaje: {
      type: Number,
      required: true,
      default: 0,
    },
    totalPreguntas: {
      type: Number,
      required: true,
      default: 1,
    },
    porcentaje: {
      type: Number,
      default: 0,
    },
    aprobado: {
      type: Boolean,
      default: false,
    },
    duracionSegundos: {
      type: Number,
      default: 0,
    },
    respuestas: {
      type: [quizAnswerSchema],
      default: [],
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    fechaCreacion: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    collection: 'quiz_attempts',
    versionKey: false,
  }
);

quizAttemptSchema.index({ usuarioId: 1, fechaCreacion: -1 });
quizAttemptSchema.index({ fechaCreacion: -1 });

module.exports = mongoose.model('QuizAttempt', quizAttemptSchema);
