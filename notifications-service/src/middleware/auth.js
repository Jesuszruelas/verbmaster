const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const TokenRevocation = require('../models/TokenRevocation');

const JWT_SECRET = () => process.env.JWT_SECRET || '';
const JWT_ISSUER = () => process.env.JWT_ISSUER || 'VerbMasterAPI';
const JWT_AUDIENCE = () => process.env.JWT_AUDIENCE || 'VerbMasterUsers';
const INTERNAL_KEY = () => process.env.INTERNAL_API_KEY || '';
const AUTH_API_URL = () => {
  const configured = (process.env.AUTH_API_URL || '').trim().replace(/\/+$/, '');
  if (configured) return configured;
  return process.env.NODE_ENV === 'production'
    ? 'https://verbmaster-api-production.up.railway.app'
    : '';
};

const TOKEN_VERSION_PULL_TTL_MS = 30 * 1000;
const tokenVersionCache = new Map();

function clearTokenVersionCache() {
  tokenVersionCache.clear();
}

async function setMinTokenVersion(usuarioId, minTokenVersion) {
  const id = parseInt(usuarioId, 10);
  const ver = parseInt(minTokenVersion, 10);
  if (Number.isNaN(id) || Number.isNaN(ver) || ver < 0) return;

  const existing = tokenVersionCache.get(id);
  const effective = existing ? Math.max(existing.minVersion, ver) : ver;
  tokenVersionCache.set(id, { minVersion: effective, checkedAt: Date.now(), authoritative: true });

  if (mongoose.connection.readyState === 1) {
    try {
      await TokenRevocation.findOneAndUpdate(
        { usuarioId: id },
        { $max: { minTokenVersion: effective }, $set: { updatedAt: new Date() } },
        { upsert: true, new: true }
      );
    } catch { }
  }
}

async function getMinTokenVersion(usuarioId) {
  const id = parseInt(usuarioId, 10);
  if (Number.isNaN(id)) return 0;

  const now = Date.now();
  const cached = tokenVersionCache.get(id);
  let minVersion = cached ? cached.minVersion : 0;

  if (cached && now - cached.checkedAt < TOKEN_VERSION_PULL_TTL_MS) {
    return minVersion;
  }

  if (mongoose.connection.readyState === 1) {
    try {
      const doc = await TokenRevocation.findOne({ usuarioId: id }).lean();
      if (doc && typeof doc.minTokenVersion === 'number') {
        minVersion = Math.max(minVersion, doc.minTokenVersion);
      }
    } catch { }
  }

  const authApiUrl = AUTH_API_URL();
  const internalKey = INTERNAL_KEY();
  if (authApiUrl && internalKey && typeof fetch === 'function') {
    try {
      const res = await fetch(`${authApiUrl}/api/Auth/internal/token-version/${id}`, {
        method: 'GET',
        headers: { 'x-internal-key': internalKey },
        signal: typeof AbortSignal !== 'undefined' && AbortSignal.timeout ? AbortSignal.timeout(1500) : undefined,
      });
      if (res.ok) {
        const data = await res.json();
        if (data && typeof data.tokenVersion === 'number') {
          minVersion = Math.max(minVersion, data.tokenVersion);
        }
      }
    } catch { }
  }

  tokenVersionCache.set(id, { minVersion, checkedAt: now });
  return minVersion;
}

function extractTokenFromRequest(req) {
  const authHeader = req.headers.authorization || '';
  if (authHeader.startsWith('Bearer ')) {
    const bearer = authHeader.slice(7).trim();
    if (bearer && bearer !== 'demo-jwt-token') return bearer;
  }

  const rawCookie = req.headers.cookie || '';
  if (rawCookie) {
    const parts = rawCookie.split(';');
    for (const part of parts) {
      const idx = part.indexOf('=');
      if (idx === -1) continue;
      const key = part.slice(0, idx).trim();
      if (key === 'vm_jwt') {
        try {
          return decodeURIComponent(part.slice(idx + 1).trim());
        } catch {
          return part.slice(idx + 1).trim();
        }
      }
    }
  }
  return '';
}

async function verifyJwt(req, res, next) {
  const secret = JWT_SECRET();
  if (!secret) {
    return res.status(503).json({ message: 'JWT_SECRET no configurado en el servidor.' });
  }

  const token = extractTokenFromRequest(req);
  if (!token) {
    return res.status(401).json({ message: 'Token JWT requerido.' });
  }
  try {
    const decoded = jwt.verify(token, secret, {
      issuer: JWT_ISSUER(),
      audience: JWT_AUDIENCE(),
    });

    const userId = parseInt(decoded.id, 10);
    const tokenTv = Number.isFinite(Number(decoded.tv)) ? Number(decoded.tv) : 0;
    const minTv = await getMinTokenVersion(userId);
    if (tokenTv < minTv) {
      return res.status(401).json({ message: 'Sesión revocada. Inicia sesión nuevamente.' });
    }

    const roleClaim =
      decoded.role ||
      decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
      'User';

    req.user = {
      id: userId,
      role: roleClaim,
      name: decoded.sub || decoded.name || 'Usuario',
      email: decoded.email || '',
      tokenVersion: tokenTv,
      raw: decoded,
    };
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Token JWT inválido o expirado.' });
  }
}

async function optionalJwt(req, res, next) {
  const secret = JWT_SECRET();
  const token = extractTokenFromRequest(req);
  if (!secret || !token) {
    req.user = null;
    return next();
  }
  try {
    const decoded = jwt.verify(token, secret, {
      issuer: JWT_ISSUER(),
      audience: JWT_AUDIENCE(),
    });
    const userId = parseInt(decoded.id, 10);
    const tokenTv = Number.isFinite(Number(decoded.tv)) ? Number(decoded.tv) : 0;
    const minTv = await getMinTokenVersion(userId);
    if (tokenTv < minTv) {
      req.user = null;
      return next();
    }
    const roleClaim =
      decoded.role ||
      decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
      'User';
    req.user = {
      id: userId,
      role: roleClaim,
      name: decoded.sub || decoded.name || 'Usuario',
      email: decoded.email || '',
      tokenVersion: tokenTv,
      raw: decoded,
    };
  } catch {
    req.user = null;
  }
  return next();
}

function verifyInternalKey(req, res, next) {
  const internalKey = INTERNAL_KEY();
  const provided = req.headers['x-internal-key'];
  if (internalKey && provided && provided === internalKey) {
    return next();
  }
  return res.status(403).json({ message: 'Llave interna inválida para creación/eliminación de notificaciones.' });
}

function verifyInternalOrAdmin(req, res, next) {
  const internalKey = INTERNAL_KEY();
  const provided = req.headers['x-internal-key'];
  if (internalKey && provided && provided === internalKey) {
    return next();
  }
  return verifyJwt(req, res, () => {
    if (req.user && req.user.role === 'Admin') {
      return next();
    }
    return res.status(403).json({ message: 'Permisos insuficientes.' });
  });
}

module.exports = {
  verifyJwt,
  optionalJwt,
  verifyInternalKey,
  verifyInternalOrAdmin,
  setMinTokenVersion,
  getMinTokenVersion,
  clearTokenVersionCache,
};
