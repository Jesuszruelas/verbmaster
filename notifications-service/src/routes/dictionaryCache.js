const express = require('express');
const mongoose = require('mongoose');
const DictionaryCache = require('../models/DictionaryCache');
const { verifyJwt } = require('../middleware/auth');

const router = express.Router();

const dictRateStore = new Map();
let dictLastPrune = Date.now();
function dictionaryRateLimiter(req, res, next) {
  const windowMs = 60 * 1000;
  const maxReqs = 40;
  const now = Date.now();
  if (now - dictLastPrune >= windowMs || dictRateStore.size >= 500) {
    dictLastPrune = now;
    for (const [k, v] of dictRateStore.entries()) {
      if (now - v.start > windowMs) dictRateStore.delete(k);
    }
  }
  const ip = String(req.headers['x-forwarded-for'] || req.ip || 'local').split(',')[0].trim();
  const entry = dictRateStore.get(ip);
  if (!entry || now - entry.start > windowMs) {
    dictRateStore.set(ip, { start: now, count: 1 });
    return next();
  }
  if (entry.count >= maxReqs) {
    return res.status(429).json({
      message: 'Demasiadas consultas seguidas al diccionario. Espera un momento e intenta de nuevo.',
      code: 'RATE_LIMITED',
    });
  }
  entry.count += 1;
  return next();
}

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

// GET /api/dictionary/stats/top
router.get('/stats/top', verifyJwt, async (req, res) => {
  if (!isMongoReady()) {
    return res.status(503).json({ message: 'MongoDB Atlas no está conectado.' });
  }

  try {
    const [topWords, totalCached, aggTotals] = await Promise.all([
      DictionaryCache.find({})
        .sort({ searchCount: -1, lastSearchedAt: -1 })
        .limit(15)
        .select('word phonetic searchCount lastSearchedAt cachedAt')
        .lean(),
      DictionaryCache.countDocuments(),
      DictionaryCache.aggregate([
        { $group: { _id: null, totalSearches: { $sum: '$searchCount' } } },
      ]),
    ]);

    return res.json({
      totalCached,
      totalSearches: aggTotals[0]?.totalSearches || 0,
      topWords,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error al obtener ranking de diccionario.', error: err.message });
  }
});

// GET /api/dictionary/:word
router.get('/:word', dictionaryRateLimiter, async (req, res) => {
  const cleanWord = String(req.params.word || '').trim().toLowerCase();
  if (!cleanWord || cleanWord.length > 60 || !/^[a-z\s'-]+$/i.test(cleanWord)) {
    return res.status(400).json({ message: 'Ingresa una palabra válida en inglés.' });
  }

  try {
    if (isMongoReady()) {
      const cached = await DictionaryCache.findOneAndUpdate(
        { word: cleanWord },
        {
          $inc: { searchCount: 1 },
          $set: { lastSearchedAt: new Date() },
        },
        { new: true }
      ).lean();

      if (cached) {
        return res.json({
          word: cached.word,
          phonetic: cached.phonetic,
          audioUrl: cached.audioUrl,
          meanings: cached.meanings || [],
          searchCount: cached.searchCount,
          source: 'mongodb-cache',
        });
      }
    }

    const extRes = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(cleanWord)}`);
    if (!extRes.ok) {
      if (extRes.status === 404) {
        return res.status(404).json({ message: `No se encontraron resultados para la palabra '${cleanWord}'.` });
      }
      return res.status(extRes.status).json({ message: 'Error al consultar la API externa de diccionario.' });
    }

    const json = await extRes.json();
    const firstEntry = Array.isArray(json) ? json[0] : null;
    if (!firstEntry) {
      return res.status(404).json({ message: `No se encontraron resultados para la palabra '${cleanWord}'.` });
    }

    let phonetic = firstEntry.phonetic || null;
    let audioUrl = null;
    if (Array.isArray(firstEntry.phonetics)) {
      for (const p of firstEntry.phonetics) {
        if (!phonetic && p && p.text) phonetic = p.text;
        if (p && p.audio && !audioUrl) audioUrl = p.audio;
      }
    }

    const meanings = Array.isArray(firstEntry.meanings)
      ? firstEntry.meanings.slice(0, 4).map((m) => ({
          partOfSpeech: m.partOfSpeech || '',
          definitions: Array.isArray(m.definitions)
            ? m.definitions.slice(0, 3).map((d) => ({
                definition: d.definition || '',
                example: d.example || '',
              }))
            : [],
          synonyms: Array.isArray(m.synonyms) ? m.synonyms.slice(0, 5) : [],
        }))
      : [];

    let searchCount = 1;
    if (isMongoReady()) {
      const saved = await DictionaryCache.findOneAndUpdate(
        { word: cleanWord },
        {
          $setOnInsert: {
            word: cleanWord,
            phonetic,
            audioUrl,
            meanings,
            cachedAt: new Date(),
          },
          $inc: { searchCount: 1 },
          $set: { lastSearchedAt: new Date() },
        },
        { upsert: true, new: true }
      ).lean();
      if (saved) searchCount = saved.searchCount;
    }

    return res.json({
      word: cleanWord,
      phonetic,
      audioUrl,
      meanings,
      searchCount,
      source: isMongoReady() ? 'external-api-cached' : 'external-api',
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error interno al consultar diccionario.', error: err.message });
  }
});

module.exports = router;
