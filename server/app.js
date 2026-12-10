import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import { createStore } from './store.js';
import { createRateLimiter } from './middleware.js';
import { createAuthRouter } from './routes/auth.js';
import { createChatRouter } from './routes/chat.js';
import { createVoiceRouter } from './routes/voice.js';
import { createHelpRouter } from './routes/help.js';
import { createContentRouter } from './routes/content.js';
import { createMeRouter } from './routes/me.js';
import { createAdminRouter } from './routes/admin.js';
import { createFeedbackRouter } from './routes/feedback.js';

export function createApp({ store = createStore(), distDir = path.resolve(process.cwd(), 'dist') } = {}) {
  const app = express();

  app.disable('x-powered-by');
  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.setHeader('X-Frame-Options', 'DENY');
    next();
  });

  app.use(express.json({ limit: '1mb' }));
  app.use('/api', createRateLimiter({ windowMs: 60_000, maxRequests: 180 }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'nriti-api' });
  });

  app.use('/api/auth', createAuthRouter(store));
  app.use('/api/chat', createChatRouter(store));
  app.use('/api/voice', createVoiceRouter(store));
  app.use('/api/help', createHelpRouter(store));
  app.use('/api/content', createContentRouter());
  app.use('/api/me', createMeRouter(store));
  app.use('/api/feedback', createFeedbackRouter(store));
  app.use('/api/admin', createAdminRouter(store));

  if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get(/^(?!\/api).*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return { app, store };
}
