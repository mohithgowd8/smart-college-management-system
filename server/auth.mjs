import crypto from 'node:crypto';

const TOKEN_SECRET = process.env.TOKEN_SECRET || 'sicms-dev-secret-change-in-production-9f8e7d6c5b4a';
const SESSION_TTL_MS = 1000 * 60 * 60 * 24; // 24 hours

export function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password, storedHash) {
  if (!storedHash || !storedHash.includes(':')) return false;
  const [salt, keyHex] = storedHash.split(':');
  const derived = crypto.scryptSync(password, salt, 64);
  const stored = Buffer.from(keyHex, 'hex');
  if (derived.length !== stored.length) return false;
  return crypto.timingSafeEqual(derived, stored);
}

export function createSessionToken(payload) {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const exp = Date.now() + SESSION_TTL_MS;
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(`${header}.${body}`).digest('base64url');
  return { token: `${header}.${body}.${sig}`, expiresAt: new Date(exp).toISOString() };
}

export function verifySessionToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  const expected = crypto.createHmac('sha256', TOKEN_SECRET).update(`${header}.${body}`).digest('base64url');
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expected);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed.exp || Date.now() > parsed.exp) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function generateId(prefix = 'id') {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

export function generateResetToken() {
  return crypto.randomBytes(20).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function extractBearerToken(req) {
  const auth = req.headers.authorization || '';
  if (auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  return null;
}

export function getAuthenticatedUser(req, db) {
  const token = extractBearerToken(req);
  if (!token) return null;
  const decoded = verifySessionToken(token);
  if (!decoded?.sid || !decoded?.uid) return null;

  const session = db.prepare('SELECT id, userId, expiresAt, revoked FROM sessions WHERE id = ?').get(decoded.sid);
  if (!session || session.revoked || new Date(session.expiresAt).getTime() < Date.now()) {
    return null;
  }

  const user = db.prepare(
    `SELECT id, email, name, role, departmentId, title, phone, avatarInitials, isActive
     FROM users WHERE id = ?`
  ).get(session.userId);
  if (!user || !user.isActive) return null;
  return { ...user, sessionId: session.id };
}

export function requireAuth(req, res, db) {
  const user = getAuthenticatedUser(req, db);
  if (!user) {
    sendJson(res, 401, { error: 'Authentication required. Please sign in again.' });
    return null;
  }
  return user;
}

export function requireRoles(res, user, allowedRoles) {
  if (!allowedRoles.includes(user.role)) {
    sendJson(res, 403, { error: `Forbidden: role "${user.role}" is not authorized for this action.` });
    return false;
  }
  return true;
}

export function requireSameDepartment(res, user, departmentId) {
  if (user.departmentId !== departmentId) {
    sendJson(res, 403, { error: 'Forbidden: cross-department access is restricted.' });
    return false;
  }
  return true;
}

export function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(data));
}
