const jwt = require('jsonwebtoken');

const JWT_SECRET = () => process.env.JWT_SECRET || '';
const JWT_ISSUER = () => process.env.JWT_ISSUER || 'VerbMasterAPI';
const JWT_AUDIENCE = () => process.env.JWT_AUDIENCE || 'VerbMasterUsers';
const INTERNAL_KEY = () => process.env.INTERNAL_API_KEY || '';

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

function verifyJwt(req, res, next) {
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

    const roleClaim =
      decoded.role ||
      decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
      'User';

    req.user = {
      id: parseInt(decoded.id, 10),
      role: roleClaim,
      name: decoded.sub || decoded.name || 'Usuario',
      email: decoded.email || '',
      raw: decoded,
    };
    return next();
  } catch (err) {
    return res.status(401).json({ message: 'Token JWT inválido o expirado.' });
  }
}

function optionalJwt(req, res, next) {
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
    const roleClaim =
      decoded.role ||
      decoded['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'] ||
      'User';
    req.user = {
      id: parseInt(decoded.id, 10),
      role: roleClaim,
      name: decoded.sub || decoded.name || 'Usuario',
      email: decoded.email || '',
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

module.exports = { verifyJwt, optionalJwt, verifyInternalKey, verifyInternalOrAdmin };
