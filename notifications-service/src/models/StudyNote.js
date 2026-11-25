const mongoose = require('mongoose');

const studyNoteSchema = new mongoose.Schema(
  {
    usuarioId: {
      type: Number,
      required: true,
      index: true,
    },
    verbId: {
      type: Number,
      required: false,
      default: null,
      index: true,
    },
    verbName: {
      type: String,
      default: '',
      trim: true,
    },
    titulo: {
      type: String,
      required: true,
      trim: true,
    },
    contenido: {
      type: String,
      required: true,
      trim: true,
    },
    ejemploPropio: {
      type: String,
      default: '',
      trim: true,
    },
    mazo: {
      type: String,
      default: 'General',
      trim: true,
    },
    etiquetas: {
      type: [String],
      default: [],
    },
    favorito: {
      type: Boolean,
      default: false,
    },
    color: {
      type: String,
      default: '#007AFF',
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
    collection: 'study_notes',
    versionKey: false,
  }
);

studyNoteSchema.index({ usuarioId: 1, mazo: 1, fechaActualizacion: -1 });
studyNoteSchema.index({ usuarioId: 1, verbId: 1 });

module.exports = mongoose.model('StudyNote', studyNoteSchema);
