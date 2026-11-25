const mongoose = require('mongoose');

const ticketReplySchema = new mongoose.Schema(
  {
    autorNombre: { type: String, required: true },
    autorRol: { type: String, default: 'Admin' },
    mensaje: { type: String, required: true },
    fecha: { type: Date, default: Date.now },
  },
  { _id: false }
);

const supportTicketSchema = new mongoose.Schema(
  {
    usuarioId: {
      type: Number,
      required: false,
      default: null,
      index: true,
    },
    nombre: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
    },
    categoria: {
      type: String,
      enum: ['contacto', 'error_quiz', 'error_verbo', 'sugerencia', 'soporte'],
      default: 'contacto',
    },
    asunto: {
      type: String,
      required: true,
      trim: true,
    },
    mensaje: {
      type: String,
      required: true,
      trim: true,
    },
    estado: {
      type: String,
      enum: ['abierto', 'en_revision', 'resuelto'],
      default: 'abierto',
    },
    contexto: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    respuestas: {
      type: [ticketReplySchema],
      default: [],
    },
    fechaCreacion: {
      type: Date,
      required: true,
      default: Date.now,
    },
    fechaActualizacion: {
      type: Date,
      required: true,
      default: Date.now,
    },
  },
  {
    collection: 'support_tickets',
    versionKey: false,
  }
);

supportTicketSchema.index({ estado: 1, fechaCreacion: -1 });
supportTicketSchema.index({ usuarioId: 1, fechaCreacion: -1 });

module.exports = mongoose.model('SupportTicket', supportTicketSchema);
