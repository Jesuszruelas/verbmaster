const mongoose = require('mongoose');

const aiCacheSchema = new mongoose.Schema(
  {
    cacheKey: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    feature: {
      type: String,
      enum: ['quiz_explain', 'verb_coach', 'sentence_gen'],
      required: true,
      index: true,
    },
    model: {
      type: String,
      default: 'gemini-3.5-flash-lite',
    },
    payload: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    hitCount: {
      type: Number,
      default: 1,
    },
    lastUsedAt: {
      type: Date,
      default: Date.now,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'ai_cache',
    versionKey: false,
  }
);

// TTL de 90 días sin uso (7,776,000 segundos)
aiCacheSchema.index({ lastUsedAt: 1 }, { expireAfterSeconds: 7776000 });

module.exports = mongoose.model('AiCache', aiCacheSchema);
