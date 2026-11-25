const mongoose = require('mongoose');

const ClipsProgressSchema = new mongoose.Schema(
  {
    usuarioId: { type: Number, required: true, unique: true, index: true },
    completedIds: { type: [String], default: [] },
    lastClipId: { type: String, default: '' },
    updatedAt: { type: Date, default: Date.now },
  },
  { collection: 'clips_progress' }
);

module.exports = mongoose.model('ClipsProgress', ClipsProgressSchema);
