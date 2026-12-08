import express from 'express';
import { requireAuth } from '../middleware.js';

export function createMeRouter(store) {
  const router = express.Router();
  router.use(requireAuth(store));

  router.patch('/preferences', (req, res) => {
    const { language, examSeasonMode } = req.body || {};
    const patch = {};
    if (['en', 'hi', 'hinglish'].includes(language)) {
      patch.language = language;
    }
    if (typeof examSeasonMode === 'boolean') {
      patch.examSeasonMode = examSeasonMode;
    }
    const updated = store.updateUser(req.user.id, patch);
    res.json({
      user: {
        id: updated.id,
        nickname: updated.nickname,
        collegeCode: updated.collegeCode,
        language: updated.language,
        examSeasonMode: updated.examSeasonMode,
        activeDays: updated.activeDays,
      },
    });
  });

  router.get('/export', (req, res) => {
    const data = store.exportUserData(req.user.id);
    if (!data) return res.status(404).json({ error: 'User not found.' });
    res.setHeader('Content-Disposition', 'attachment; filename="nriti-my-data.json"');
    res.json(data);
  });

  /**
   * F8: Let users delete chats and account -> removes all stored data.
   */
  router.delete('/', (req, res) => {
    const deleted = store.deleteUserAndData(req.user.id);
    if (!deleted) return res.status(404).json({ error: 'User not found.' });
    res.json({ ok: true, message: 'Your chats and account data have been permanently deleted.' });
  });

  return router;
}
