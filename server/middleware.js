import { verifyToken } from './crypto.js';

export function requireAuth(store) {
  return (req, res, next) => {
    const auth = req.headers.authorization || '';
    const token = auth.startsWith('Bearer ') ? auth.slice(7).trim() : '';
    const claims = verifyToken(token);
    if (!claims || !claims.userId) {
      return res.status(401).json({ error: 'Sign in with your college code first.' });
    }
    let user = store.getUser(claims.userId);
    if (!user && process.env.VERCEL && !store.isUserDeleted(claims.userId)) {
      user = store.ensureUserFromClaims(claims);
    }
    if (!user) {
      return res.status(401).json({ error: 'Account not found or deleted.' });
    }
    req.user = user;
    next();
  };
}

/**
 * Simple in-memory sliding-window rate limiter per IP (Security requirement).
 */
export function createRateLimiter({ windowMs = 60_000, maxRequests = 120 } = {}) {
  const hits = new Map();
  return (req, res, next) => {
    const ip = req.ip || req.socket?.remoteAddress || 'local';
    const now = Date.now();
    const entry = hits.get(ip) || [];
    const recent = entry.filter((ts) => now - ts < windowMs);
    recent.push(now);
    hits.set(ip, recent);
    if (recent.length > maxRequests) {
      return res.status(429).json({ error: 'Too many requests. Please pause a moment.' });
    }
    next();
  };
}
