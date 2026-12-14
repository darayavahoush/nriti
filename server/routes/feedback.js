import express from 'express';
import { isCosmosFeedbackConfigured, saveFeedbackToCosmos } from '../cosmosFeedback.js';

export function createFeedbackRouter(store) {
  const router = express.Router();

  /**
   * Collects convenient pilot feedback from any screen without logging private chat text.
   */
  router.post('/', async (req, res) => {
    const { rating, category, message, route, theme, language } = req.body || {};
    const cleanMsg = String(message || '').trim();
    const cleanRating = String(rating || 'note').trim();
    if (!cleanMsg && !rating) {
      return res.status(400).json({ error: 'Please pick a tag or write a short note first.' });
    }

    const entry = store.addFeedback({
      rating: cleanRating,
      category: category || 'general',
      message: cleanMsg,
      route: route || 'home',
      theme: theme || 'monsoon',
      language: language || 'en',
    });

    let persisted = 'local-store';
    if (isCosmosFeedbackConfigured()) {
      try {
        await saveFeedbackToCosmos(entry);
        persisted = 'azure-cosmos';
      } catch (err) {
        console.error('[NRITI_FEEDBACK_COSMOS_ERR]', err.message);
      }
    }

    // Structured runtime log so feedback appears cleanly in Vercel logs & local console
    console.info('[NRITI_FEEDBACK]', JSON.stringify({ ...entry, persisted }));

    res.status(201).json({
      ok: true,
      id: entry.id,
      createdAt: entry.createdAt,
      persisted,
    });
  });

  return router;
}
