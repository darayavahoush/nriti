import crypto from 'node:crypto';
import { config } from './config.js';

const ALGO = 'aes-256-gcm';

/**
 * Encrypts sensitive chat text using AES-256-GCM.
 * Key lives in environment / Key Vault, separated from database storage.
 */
export function encryptText(plaintext) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv(ALGO, config.encryptionKey, iv);
  const encrypted = Buffer.concat([cipher.update(String(plaintext), 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    ciphertext: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
  };
}

/**
 * Decrypts AES-256-GCM ciphertext back to UTF-8 text.
 */
export function decryptText(payload) {
  if (!payload || !payload.ciphertext) return '';
  const decipher = crypto.createDecipheriv(
    ALGO,
    config.encryptionKey,
    Buffer.from(payload.iv, 'base64'),
  );
  decipher.setAuthTag(Buffer.from(payload.authTag, 'base64'));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(payload.ciphertext, 'base64')),
    decipher.final(),
  ]);
  return decrypted.toString('utf8');
}

/**
 * Signs a stateless HMAC-SHA256 bearer token for pilot users or college admins.
 */
export function signToken(claims) {
  const body = Buffer.from(JSON.stringify({ ...claims, iat: Date.now() })).toString('base64url');
  const sig = crypto.createHmac('sha256', config.authSecret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token) {
  if (!token || typeof token !== 'string' || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', config.authSecret).update(body).digest('base64url');
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

/**
 * Produces a salted non-reversible hash for counting distinct users in k-anonymity buckets
 * without storing user IDs alongside telemetry events.
 */
export function hashUserForTelemetry(userId, collegeCode) {
  return crypto
    .createHmac('sha256', config.authSecret)
    .update(`${collegeCode}:${userId}`)
    .digest('hex')
    .slice(0, 24);
}
