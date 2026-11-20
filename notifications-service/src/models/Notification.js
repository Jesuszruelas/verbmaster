const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    usuarioId: {
      type: Number,
      required: true,
      index: true,
    },
    tipo: {
      type: String,
      enum: ['examen', 'racha', 'recordatorio', 'sistema'],
      required: true,
      default: 'sistema',
    },
    titulo: {
      type: String,
      required: false,
      default: 'Aviso de VerbMaster',
    },
    mensaje: {
      type: String,
      required: true,
      trim: true,
    },
    datos: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    leida: {
      type: Boolean,
      default: false,
    },
    fechaCreacion: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    collection: 'notifications',
    versionKey: false,
  }
);

// Índice compuesto para consulta rápida por usuario, estado de lectura y fecha descendente
notificationSchema.index({ usuarioId: 1, leida: 1, fechaCreacion: -1 });

// Índice TTL: expiración automática a los 90 días (7,776,000 segundos)
notificationSchema.index({ fechaCreacion: 1 }, { expireAfterSeconds: 7776000 });

module.exports = mongoose.model('Notification', notificationSchema);
