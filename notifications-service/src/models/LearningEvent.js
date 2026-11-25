const mongoose = require('mongoose');

const learningEventSchema = new mongoose.Schema(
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
    tipo: {
      type: String,
      enum: [
        'verb_view',
        'audio_play',
        'dictionary_lookup',
        'quiz_start',
        'quiz_complete',
        'quiz_abandon',
        'note_created',
        'verb_learned',
        'ticket_sent',
      ],
      required: true,
    },
    modulo: {
      type: String,
      default: 'catalogo',
      trim: true,
    },
    detalles: {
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
    collection: 'learning_events',
    versionKey: false,
  }
);

learningEventSchema.index({ usuarioId: 1, fechaCreacion: -1 });
learningEventSchema.index({ tipo: 1, fechaCreacion: -1 });
// TTL de 180 días (15,552,000 segundos)
learningEventSchema.index({ fechaCreacion: 1 }, { expireAfterSeconds: 15552000 });

module.exports = mongoose.model('LearningEvent', learningEventSchema);
