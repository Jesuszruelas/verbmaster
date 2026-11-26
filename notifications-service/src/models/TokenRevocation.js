const mongoose = require('mongoose');

const tokenRevocationSchema = new mongoose.Schema(
  {
    usuarioId: { type: Number, required: true, unique: true, index: true },
    minTokenVersion: { type: Number, required: true, default: 0 },
    updatedAt: {
      type: Date,
      default: Date.now,
      expires: 60 * 60 * 24 * 8, // 8 days (covers 7-day JWT lifetime)
    },
  },
  { collection: 'token_revocations', versionKey: false }
);

module.exports = mongoose.model('TokenRevocation', tokenRevocationSchema);
