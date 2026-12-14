import express from 'express';
import { config } from '../config.js';
import { findCollege, COLLEGES } from '../data/colleges.js';
import { isCosmosFeedbackConfigured, listFeedbackFromCosmos } from '../cosmosFeedback.js';

export function createAdminRouter(store) {
  const router = express.Router();

  /**
   * F9: Show colleges grouped statistics only; groups under 10 users are hidden.
   * Never exposes individual chats, nicknames, or minutes spent chatting.
   */
  router.get('/stats', (req, res) => {
    const code = req.headers['x-admin-code'] || req.query.adminCode || '';
    if (code !== config.adminCode) {
      return res.status(403).json({ error: 'Valid college admin code required.' });
    }

    const collegeCode = String(req.query.collegeCode || 'PILOT01').trim().toUpperCase();
    const college = findCollege(collegeCode);
    if (!college) {
      return res.status(404).json({
        error: 'College not found.',
        availableColleges: COLLEGES.map((c) => c.code),
      });
    }

    const stats = store.getCollegeStats(collegeCode);
    res.json({
      collegeName: college.name,
      city: college.city,
      ...stats,
    });
  });

  router.get('/feedback', async (req, res) => {
    const code = req.headers['x-admin-code'] || req.query.adminCode || '';
    if (code !== config.adminCode) {
      return res.status(403).json({ error: 'Valid pilot admin code required.' });
    }

    let storage = 'local-store';
    let items = store.getFeedbackList();
    if (isCosmosFeedbackConfigured()) {
      try {
        items = await listFeedbackFromCosmos(200);
        storage = 'azure-cosmos';
      } catch (err) {
        console.error('[NRITI_FEEDBACK_COSMOS_READ_ERR]', err.message);
      }
    }

    res.json({ count: items.length, storage, feedback: items });
  });

  return router;
}
