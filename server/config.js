import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

// Auto-load .env.local / .env in runtime servers while keeping unit tests isolated/deterministic.
if (!process.env.NODE_TEST_CONTEXT && process.env.NODE_ENV !== 'test') {
  for (const filename of ['.env.local', '.env']) {
    const full = path.resolve(process.cwd(), filename);
    if (fs.existsSync(full) && typeof process.loadEnvFile === 'function') {
      try {
        process.loadEnvFile(full);
      } catch {
        // Ignore malformed env file cleanly
      }
    }
  }
}

// Generate deterministic-per-process fallback secrets in development/test only.
// In production, Azure Key Vault injects NRITI_ENCRYPTION_KEY and NRITI_AUTH_SECRET.
const devFallbackEncKey = crypto.createHash('sha256').update('nriti-dev-encryption-key-change-in-prod').digest();
const devFallbackAuthSecret = 'nriti-dev-auth-secret-change-in-prod';

function parseEncryptionKey(raw) {
  if (!raw) return devFallbackEncKey;
  if (/^[0-9a-fA-F]{64}$/.test(raw)) return Buffer.from(raw, 'hex');
  const b64 = Buffer.from(raw, 'base64');
  if (b64.length === 32) return b64;
  return crypto.createHash('sha256').update(raw).digest();
}

export const config = {
  port: Number(process.env.PORT || 3001),
  nodeEnv: process.env.NODE_ENV || 'development',
  encryptionKey: parseEncryptionKey(process.env.NRITI_ENCRYPTION_KEY),
  authSecret: process.env.NRITI_AUTH_SECRET || devFallbackAuthSecret,
  databaseUrl: process.env.DATABASE_URL || '',
  azureOpenAI: {
    endpoint: (process.env.AZURE_OPENAI_ENDPOINT || '').replace(/\/+$/, ''),
    apiKey: process.env.AZURE_OPENAI_API_KEY || '',
    deployment: process.env.AZURE_OPENAI_DEPLOYMENT || 'gpt-4.1-mini',
    apiVersion: process.env.AZURE_OPENAI_API_VERSION || '2025-03-01-preview',
  },
  azureSpeech: {
    key: process.env.AZURE_SPEECH_KEY || '',
    region: process.env.AZURE_SPEECH_REGION || 'centralindia',
  },
  cosmos: {
    endpoint: (process.env.AZURE_COSMOS_ENDPOINT || '').replace(/\/+$/, ''),
    key: process.env.AZURE_COSMOS_KEY || '',
    database: process.env.AZURE_COSMOS_DB || 'nriti-db',
    container: process.env.AZURE_COSMOS_FEEDBACK_CONTAINER || 'feedback',
  },
  adminCode: process.env.NRITI_ADMIN_CODE || 'PILOT-DEAN-2026',
  chatRetentionDays: 90,
  minGroupThreshold: 10, // F9: Groups under 10 users are hidden from colleges
  sessionWrapMinutes: 20, // Anti-dependency gentle wrap-up target
};
