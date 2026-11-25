const mongoose = require('mongoose');

const dictionaryCacheSchema = new mongoose.Schema(
  {
    word: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    phonetic: {
      type: String,
      default: null,
    },
    audioUrl: {
      type: String,
      default: null,
    },
    meanings: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    searchCount: {
      type: Number,
      default: 1,
    },
    lastSearchedAt: {
      type: Date,
      default: Date.now,
    },
    cachedAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    collection: 'dictionary_cache',
    versionKey: false,
  }
);

dictionaryCacheSchema.index({ searchCount: -1, lastSearchedAt: -1 });
// TTL de 30 días sin búsquedas (2,592,000 segundos)
dictionaryCacheSchema.index({ lastSearchedAt: 1 }, { expireAfterSeconds: 2592000 });

module.exports = mongoose.model('DictionaryCache', dictionaryCacheSchema);
