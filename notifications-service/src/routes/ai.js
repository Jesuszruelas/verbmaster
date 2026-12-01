const express = require('express');
const mongoose = require('mongoose');
const { GoogleGenAI, HarmCategory, HarmBlockThreshold } = require('@google/genai');
const AiCache = require('../models/AiCache');
const AiConversation = require('../models/AiConversation');
const { verifyJwt } = require('../middleware/auth');

const router = express.Router();

function createRateLimiter({ windowMs, maxReqs, message }) {
  const store = new Map();
  let lastCleanup = Date.now();

  function prune(now) {
    if (now - lastCleanup < windowMs && store.size < 500) return;
    lastCleanup = now;
    for (const [k, v] of store.entries()) {
      if (now - v.start > windowMs) {
        store.delete(k);
      }
    }
  }

  return (req, res, next) => {
    const now = Date.now();
    prune(now);

    const ip = String(req.headers['x-forwarded-for'] || req.ip || 'local').split(',')[0].trim();
    const key = req.user && req.user.id ? `u:${req.user.id}:${ip}` : `ip:${ip}`;
    const entry = store.get(key);

    if (!entry || now - entry.start > windowMs) {
      store.set(key, { start: now, count: 1 });
      return next();
    }
    if (entry.count >= maxReqs) {
      return res.status(429).json({
        message: message || 'Demasiadas consultas seguidas. Espera un momento e intenta de nuevo.',
        code: 'RATE_LIMITED',
      });
    }
    entry.count += 1;
    return next();
  };
}

const aiGeneralLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  maxReqs: 40,
  message: 'Demasiadas solicitudes de IA en pocos minutos. Intenta de nuevo en un momento.',
});
const aiChatLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  maxReqs: 30,
  message: 'Demasiadas consultas seguidas. Espera un momento e intenta de nuevo.',
});
const aiModerationLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  maxReqs: 15,
  message: 'Demasiados intentos de validación de imagen. Espera unos minutos e intenta de nuevo.',
});

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const FALLBACK_MODELS = [DEFAULT_MODEL, 'gemini-3.6-flash', 'gemini-3.8-flash'].filter(
  (v, i, arr) => Boolean(v) && arr.indexOf(v) === i
);

function isMongoReady() {
  return mongoose.connection.readyState === 1;
}

function parseJsonResponse(rawText) {
  const cleaned = String(rawText || '')
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned);
}

async function generateJsonWithGemini({ prompt, systemInstruction }) {
  const apiKey = (process.env.GEMINI_API_KEY || '').trim();
  if (!apiKey) {
    const err = new Error('GEMINI_API_KEY no está configurada en el servidor.');
    err.status = 503;
    err.code = 'AI_NOT_CONFIGURED';
    throw err;
  }

  const ai = new GoogleGenAI({ apiKey });
  let lastError = null;

  for (const modelName of FALLBACK_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: prompt,
        config: {
          systemInstruction,
          responseMimeType: 'application/json',
          temperature: 0.4,
        },
      });
      const parsed = parseJsonResponse(response.text);
      return { data: parsed, model: modelName };
    } catch (err) {
      lastError = err;
      const msg = String(err && err.message ? err.message : '');
      const status = err && (err.status || err.statusCode);
      // Only try next model if this specific model ID isn't available; stop on quota/auth errors
      if (status === 429 || /quota|rate limit|resource_exhausted/i.test(msg)) {
        const rateErr = new Error('Se alcanzó el límite gratuito temporal de Gemini API. Intenta de nuevo en unos momentos.');
        rateErr.status = 429;
        rateErr.code = 'AI_RATE_LIMIT';
        throw rateErr;
      }
      if (status === 401 || status === 403 || /api key not valid|permission/i.test(msg)) {
        const authErr = new Error('La GEMINI_API_KEY configurada no es válida o no tiene permisos.');
        authErr.status = 502;
        authErr.code = 'AI_AUTH_ERROR';
        throw authErr;
      }
    }
  }

  throw lastError || new Error('No se pudo obtener respuesta de Gemini API.');
}

async function getOrComputeCached({ cacheKey, feature, prompt, systemInstruction }) {
  if (isMongoReady()) {
    const cached = await AiCache.findOneAndUpdate(
      { cacheKey },
      { $inc: { hitCount: 1 }, $set: { lastUsedAt: new Date() } },
      { new: true }
    ).lean();

    if (cached && cached.payload) {
      return {
        ...cached.payload,
        source: 'mongodb-cache',
        model: cached.model,
        hitCount: cached.hitCount,
      };
    }
  }

  const { data, model } = await generateJsonWithGemini({ prompt, systemInstruction });

  if (isMongoReady()) {
    try {
      await AiCache.findOneAndUpdate(
        { cacheKey },
        {
          $setOnInsert: {
            cacheKey,
            feature,
            model,
            payload: data,
            createdAt: new Date(),
          },
          $inc: { hitCount: 1 },
          $set: { lastUsedAt: new Date() },
        },
        { upsert: true }
      );
    } catch { }
  }

  return {
    ...data,
    source: 'gemini-api',
    model,
    hitCount: 1,
  };
}

// GET /api/ai/status
router.get('/status', (req, res) => {
  res.json({
    configured: Boolean((process.env.GEMINI_API_KEY || '').trim()),
    model: DEFAULT_MODEL,
    freeTierMode: true,
    mongoCache: isMongoReady(),
  });
});

// POST /api/ai/explain-quiz-error
router.post('/explain-quiz-error', verifyJwt, aiGeneralLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const verbName = String(body.verbName || '').trim();
    const translation = String(body.translation || '').trim();
    const promptTxt = String(body.prompt || '').trim();
    const userAnswer = String(body.userAnswer || '').trim();
    const correctAnswer = String(body.correctAnswer || '').trim();
    const mode = String(body.mode || 'formas').trim();

    if (!correctAnswer) {
      return res.status(400).json({ message: 'Se requiere la respuesta correcta para explicarla.' });
    }

    const cacheKey = `explain:${mode}:${verbName.toLowerCase()}:${userAnswer.toLowerCase()}:${correctAnswer.toLowerCase()}:${promptTxt.toLowerCase().slice(0, 60)}`;
    const systemInstruction =
      'Eres un profesor amable de inglés para hispanohablantes en la plataforma VerbMaster. Responde SIEMPRE en JSON válido con las claves: "explanation" (explicación breve en español de máximo 2 frases), "rule" (regla gramatical concreta en 1 frase) y "mnemonic" (truco rápido para recordarlo).';

    const prompt = `Modo de quiz: ${mode}
Verbo: ${verbName || 'N/A'} (${translation || 'sin traducción'})
Pregunta: ${promptTxt || 'Conjugación del verbo'}
Respuesta del alumno: "${userAnswer || '(en blanco)'}"
Respuesta correcta: "${correctAnswer}"
Explica de forma clara y motivadora por qué la respuesta correcta es "${correctAnswer}" y cómo evitar el error.`;

    const result = await getOrComputeCached({
      cacheKey,
      feature: 'quiz_explain',
      prompt,
      systemInstruction,
    });

    return res.json(result);
  } catch (err) {
    return res.status(err.status || 500).json({
      message: err.message || 'Error al generar explicación con Gemini.',
      code: err.code || 'AI_ERROR',
    });
  }
});

// POST /api/ai/verb-coach
router.post('/verb-coach', verifyJwt, aiGeneralLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const verbName = String(body.verbName || '').trim();
    if (!verbName) {
      return res.status(400).json({ message: 'Se requiere verbName.' });
    }

    const cacheKey = `coach:${verbName.toLowerCase()}`;
    const systemInstruction =
      'Eres un coach de inglés para hispanohablantes. Responde SIEMPRE en JSON válido con las claves: "summary" (uso principal en 1 frase), "collocations" (arreglo de 3 frases cortas o phrasal verbs comunes en inglés con su significado en español), "commonMistake" (error típico de hispanohablantes con este verbo) y "memoryTrick" (truco corto para memorizar sus formas).';

    const prompt = `Verbo en inglés: "${verbName}"
Presente: ${body.present || verbName}
Pasado: ${body.past || ''}
Participio: ${body.participle || ''}
Futuro: ${body.future || ''}
Traducción: ${body.translation || ''}`;

    const result = await getOrComputeCached({
      cacheKey,
      feature: 'verb_coach',
      prompt,
      systemInstruction,
    });

    return res.json(result);
  } catch (err) {
    return res.status(err.status || 500).json({
      message: err.message || 'Error al consultar coach IA.',
      code: err.code || 'AI_ERROR',
    });
  }
});

// POST /api/ai/generate-sentences
router.post('/generate-sentences', verifyJwt, aiGeneralLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const verbName = String(body.verbName || '').trim();
    if (!verbName) {
      return res.status(400).json({ message: 'Selecciona un verbo primero.' });
    }

    const count = Math.min(5, Math.max(1, parseInt(body.count || '3', 10)));
    const systemInstruction =
      'Eres un diseñador de ejercicios de inglés. Responde SIEMPRE en JSON válido con la clave "sentences", que es un arreglo de objetos con: "sentence" (oración en inglés natural que DEBE incluir literalmente el marcador [GAP] en el lugar del verbo), "correctWord" (la forma exacta del verbo que va dentro de [GAP]) y "translation" (traducción natural al español).';

    const prompt = `Genera ${count} oraciones de práctica distintas para el verbo "${verbName}" (${body.translation || ''}).
Formas del verbo -> Presente: ${body.present || verbName}, Pasado: ${body.past || ''}, Participio: ${body.participle || ''}.
Nivel sugerido: ${body.level || 'comun'}.
Regla estricta: cada "sentence" debe contener exactamente un marcador [GAP] y "correctWord" debe ser la palabra exacta que reemplaza [GAP].`;

    const { data, model } = await generateJsonWithGemini({ prompt, systemInstruction });
    const sentences = Array.isArray(data.sentences)
      ? data.sentences.filter((s) => s && typeof s.sentence === 'string' && s.sentence.includes('[GAP]') && s.correctWord)
      : [];

    return res.json({ sentences, model, source: 'gemini-api' });
  } catch (err) {
    return res.status(err.status || 500).json({
      message: err.message || 'Error al generar oraciones con Gemini.',
      code: err.code || 'AI_ERROR',
    });
  }
});

// GET /api/ai/chat/history — recupera la conversación guardada del usuario autenticado
router.get('/chat/history', verifyJwt, async (req, res) => {
  if (!isMongoReady()) {
    return res.json({ messages: [], persisted: false });
  }
  try {
    const conv = await AiConversation.findOne({ usuarioId: req.user.id }).lean();
    return res.json({
      messages: Array.isArray(conv?.messages) ? conv.messages : [],
      updatedAt: conv?.updatedAt || null,
      persisted: true,
    });
  } catch (err) {
    return res.status(500).json({ message: 'Error al cargar historial de chat.', error: err.message });
  }
});

// DELETE /api/ai/chat/history — borra únicamente el historial del usuario autenticado
router.delete('/chat/history', verifyJwt, async (req, res) => {
  if (!isMongoReady()) {
    return res.json({ cleared: true, persisted: false });
  }
  try {
    await AiConversation.deleteOne({ usuarioId: req.user.id });
    return res.json({ cleared: true, persisted: true });
  } catch (err) {
    return res.status(500).json({ message: 'Error al limpiar historial.', error: err.message });
  }
});

// POST /api/ai/chat (Mascota Gato Gris IA — requiere cuenta autenticada y memoria persistente por usuario en MongoDB)
router.post('/chat', verifyJwt, aiChatLimiter, async (req, res) => {
  try {
    const body = req.body || {};
    const message = String(body.message || '').trim().slice(0, 600);
    if (!message) {
      return res.status(400).json({ message: 'Escribe o dicta una pregunta para continuar.' });
    }

    let sourceHistory = Array.isArray(body.history) ? body.history.slice(-12) : [];
    if (req.user && isMongoReady()) {
      try {
        const storedConv = await AiConversation.findOne({ usuarioId: req.user.id }).lean();
        if (storedConv && Array.isArray(storedConv.messages) && storedConv.messages.length > 0) {
          sourceHistory = storedConv.messages.slice(-14);
        }
      } catch { }
    }

    const formattedHistory = sourceHistory
      .map((item) => {
        if (!item || typeof item !== 'object') return null;
        const speaker = item.role === 'assistant' || item.role === 'model' || item.role === 'bot' ? 'Mishi' : 'Usuario';
        const txt = String(item.text || '').trim().slice(0, 450);
        return txt ? `${speaker}: ${txt}` : null;
      })
      .filter(Boolean)
      .join('\n');

    const contextObj = body.context && typeof body.context === 'object' ? body.context : {};
    const pageCtx = String(contextObj.page || '').trim().slice(0, 60);
    const activeVerb = String(contextObj.verb || '').trim().slice(0, 40);
    const userName = req.user?.name || String(contextObj.userName || '').trim().slice(0, 40);
    const statsInfo = contextObj.stats && typeof contextObj.stats === 'object'
      ? `Racha: ${Number(contextObj.stats.streak || 0)} días, Verbos aprendidos: ${Number(contextObj.stats.verbsLearned || 0)}`
      : '';

    const systemInstruction = `Eres Mishi, la mascota oficial de VerbMaster: un gato gris curioso, amable y muy inteligente experto en inglés y en la plataforma VerbMaster.
Recuerdas siempre el contexto previo de la conversación con cada usuario para dar respuestas continuas y personalizadas.
Tu objetivo es resolver dudas de inglés (verbos regulares e irregulares, tiempos verbales, participios, diferencias de vocabulario, pronunciación aproximada, ejemplos cortos) y dudas sobre cómo usar VerbMaster (Catálogo de verbos, Diccionario, 6 modos de Quizzes, Clips de video sin copyright, Racha diaria por iniciar sesión o ingresar cada día que se reinicia si pasa más de un día sin ingresar, Notas personales).
Reglas de respuesta:
- Responde SIEMPRE en JSON válido con exactamente las claves:
  "reply": string (respuesta clara, natural, útil y concisa en español con ejemplos en inglés entre comillas; máximo 450 caracteres para que también se pueda escuchar por voz cómodamente; sin emojis excesivos),
  "followups": arreglo de 2 o 3 strings cortos con preguntas de seguimiento útiles,
  "suggestedVerb": string (un verbo base en inglés en minúsculas si la duda trata de un verbo concreto, p.ej. "go", o "" si no aplica).
- Mantén un tono cercano y profesional acorde a una app moderna tipo iOS.`;

    const prompt = `${userName ? `Estudiante: ${userName}\n` : ''}${statsInfo ? `Progreso del estudiante: ${statsInfo}\n` : ''}${pageCtx ? `Página actual: ${pageCtx}\n` : ''}${activeVerb ? `Verbo o escena visible: ${activeVerb}\n` : ''}${formattedHistory ? `Historial reciente con este usuario:\n${formattedHistory}\n\n` : ''}Pregunta actual del usuario: "${message}"`;

    const { data, model } = await generateJsonWithGemini({ prompt, systemInstruction });
    const reply = String(data?.reply || '').trim() || 'Miau, aquí estoy para ayudarte con tus dudas de inglés o de VerbMaster.';
    const followups = Array.isArray(data?.followups)
      ? data.followups.map((q) => String(q || '').trim()).filter(Boolean).slice(0, 3)
      : [];
    const suggestedVerb = String(data?.suggestedVerb || '').trim().toLowerCase().replace(/[^a-z-]/g, '');

    if (req.user && isMongoReady()) {
      try {
        await AiConversation.findOneAndUpdate(
          { usuarioId: req.user.id },
          {
            $set: {
              userName: userName || req.user.name || '',
              updatedAt: new Date(),
            },
            $push: {
              messages: {
                $each: [
                  { role: 'user', text: message, createdAt: new Date() },
                  { role: 'bot', text: reply, followups, suggestedVerb, createdAt: new Date() },
                ],
                $slice: -40,
              },
            },
          },
          { upsert: true, new: true }
        );
      } catch { }
    }

    return res.json({
      reply,
      followups,
      suggestedVerb,
      model,
      source: 'gemini-api',
      persisted: Boolean(req.user && isMongoReady()),
    });
  } catch (err) {
    return res.status(err.status || 500).json({
      message: err.message || 'Error al consultar al asistente IA.',
      code: err.code || 'AI_ERROR',
    });
  }
});

function verifyInternalOrJwt(req, res, next) {
  const internalKey = (process.env.INTERNAL_API_KEY || '').trim();
  const provided = req.headers['x-internal-key'];
  if (internalKey && provided && provided === internalKey) {
    req.isInternalCall = true;
    return next();
  }
  return verifyJwt(req, res, next);
}

function validateAndParseRasterDataUrl(imageDataUrl) {
  const raw = String(imageDataUrl || '').trim();
  const match = raw.match(/^data:(image\/(?:jpeg|jpg|png|webp|gif));base64,([A-Za-z0-9+/=\r\n]+)$/i);
  if (!match) {
    return { valid: false, error: 'Formato de imagen no permitido. Solo se aceptan JPG, PNG, WEBP o GIF.' };
  }

  let mimeType = match[1].toLowerCase();
  if (mimeType === 'image/jpg') mimeType = 'image/jpeg';
  const cleanBase64 = match[2].replace(/\s+/g, '');
  const buffer = Buffer.from(cleanBase64, 'base64');

  if (!buffer.length || buffer.length > 1.6 * 1024 * 1024) {
    return { valid: false, error: 'La imagen está vacía o excede el límite permitido (1.6 MB).' };
  }

  const isJpeg = buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng = buffer.length >= 8 && buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47;
  const isGif = buffer.length >= 4 && buffer.subarray(0, 4).toString('ascii') === 'GIF8';
  const isWebp =
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP';

  if (
    (mimeType === 'image/jpeg' && !isJpeg) ||
    (mimeType === 'image/png' && !isPng) ||
    (mimeType === 'image/gif' && !isGif) ||
    (mimeType === 'image/webp' && !isWebp)
  ) {
    return { valid: false, error: 'El archivo no coincide con una imagen válida o está corrupto.' };
  }

  return { valid: true, mimeType, cleanBase64 };
}

// POST /api/ai/moderate-avatar — analiza imágenes con Gemini Vision para bloquear fotos obscenas o inapropiadas
router.post('/moderate-avatar', verifyInternalOrJwt, aiModerationLimiter, async (req, res) => {
  try {
    const { imageDataUrl } = req.body || {};
    const parsedImg = validateAndParseRasterDataUrl(imageDataUrl);
    if (!parsedImg.valid) {
      return res.status(400).json({ approved: false, category: 'invalid_format', reason: parsedImg.error });
    }

    const apiKey = (process.env.GEMINI_API_KEY || '').trim();
    if (!apiKey) {
      return res.status(503).json({
        approved: false,
        category: 'moderation_unavailable',
        reason: 'Servicio de moderación no configurado en el servidor.',
      });
    }

    const ai = new GoogleGenAI({ apiKey });
    const moderationPrompt = `Eres el moderador estricto de seguridad visual de VerbMaster (plataforma educativa usada también por menores).
Analiza cuidadosamente esta imagen propuesta como foto de perfil.
Debes RECHAZAR (approved: false) si la imagen contiene cualquiera de estos elementos:
- Desnudos totales o parciales, genitales, senos descubiertos, lencería, ropa interior sexualizada, poses eróticas/sugestivas, pornografía o contenido NSFW/hentai.
- Gestos obscenos (por ejemplo dedo medio levantado) o contenido sexual explícito/implícito.
- Violencia gráfica, sangre, gore, autolesiones, abuso o armas en actitud amenazante.
- Símbolos de odio, extremismo (p.ej. esvásticas nazis), insultos o texto vulgar/ofensivo escrito en la imagen.
- Consumo explícito de drogas ilegales o contenido repulsivo/perturbador.
Debes APROBAR (approved: true) si es una foto apropiada y segura (retrato normal, selfie con ropa normal, mascota, avatar ilustrado apto para todo público, paisaje, objeto o caricatura sana).
Responde ÚNICAMENTE en JSON válido con las claves exactas:
{
  "approved": boolean,
  "category": "safe" | "obscene" | "sexual" | "violence" | "hate" | "drugs",
  "reason": string (si approved es false, explica brevemente en español por qué se rechaza sin lenguaje vulgar; si approved es true, "")
}`;

    const safetySettings = [
      { category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_HATE_SPEECH, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_HARASSMENT, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE },
      { category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT, threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE },
    ];

    let lastError = null;
    for (const modelName of FALLBACK_MODELS) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: [
            {
              role: 'user',
              parts: [
                { text: moderationPrompt },
                { inlineData: { mimeType: parsedImg.mimeType, data: parsedImg.cleanBase64 } },
              ],
            },
          ],
          config: {
            responseMimeType: 'application/json',
            temperature: 0.1,
            safetySettings,
          },
        });

        const blockReason = response?.promptFeedback?.blockReason;
        const finishReason = response?.candidates?.[0]?.finishReason;
        if (
          blockReason ||
          finishReason === 'SAFETY' ||
          finishReason === 'PROHIBITED_CONTENT' ||
          finishReason === 'IMAGE_SAFETY'
        ) {
          return res.json({
            approved: false,
            category: 'safety_block',
            reason: 'Imagen rechazada: contiene contenido obsceno, explícito o no apropiado para una foto de perfil.',
            model: modelName,
          });
        }

        const parsed = parseJsonResponse(response.text);
        const approved = parsed?.approved === true;
        const category = String(parsed?.category || (approved ? 'safe' : 'inappropriate'));
        const reason = approved
          ? ''
          : String(parsed?.reason || '').trim() ||
            'Imagen rechazada: no cumple con las normas de contenido apropiado para foto de perfil.';

        return res.json({ approved, category, reason, model: modelName });
      } catch (err) {
        lastError = err;
        const msg = String(err?.message || '');
        const status = err && (err.status || err.statusCode);
        if (status === 429 || /quota|rate limit|resource_exhausted/i.test(msg)) {
          return res.status(429).json({
            approved: false,
            category: 'rate_limited',
            reason: 'Se alcanzó el límite temporal de verificación de imágenes. Intenta de nuevo en unos momentos.',
          });
        }
        if (status === 401 || status === 403 || /api key not valid|permission/i.test(msg)) {
          return res.status(502).json({
            approved: false,
            category: 'moderation_auth_error',
            reason: 'El servicio de verificación de imágenes no tiene permisos válidos en el servidor.',
          });
        }
        if (/safety|prohibited|blocked/i.test(msg)) {
          return res.json({
            approved: false,
            category: 'safety_block',
            reason: 'Imagen rechazada: contiene contenido obsceno, explícito o no apropiado para una foto de perfil.',
          });
        }
      }
    }

    throw lastError || new Error('No se pudo analizar la imagen.');
  } catch (err) {
    return res.status(err.status || 503).json({
      approved: false,
      category: 'moderation_error',
      reason: 'No se pudo verificar la imagen en este momento. Intenta nuevamente en unos segundos.',
    });
  }
});

module.exports = router;
