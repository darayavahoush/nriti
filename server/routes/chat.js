import express from 'express';
import { requireAuth } from '../middleware.js';
import { generateSupportReply, buildBridgeNote, buildSayItDraft } from '../ai.js';

export function createChatRouter(store) {
  const router = express.Router();
  router.use(requireAuth(store));

  router.post('/start', (req, res) => {
    const { topic } = req.body || {};
    const user = store.touchUserActivity(req.user.id);
    const session = store.createSession(user.id);

    store.recordEvent({
      collegeCode: user.collegeCode,
      userId: user.id,
      eventType: 'session_start',
      topic: topic || null,
    });
    if (topic) {
      store.recordEvent({
        collegeCode: user.collegeCode,
        userId: user.id,
        eventType: 'topic_selected',
        topic,
      });
    }

    res.status(201).json({ sessionId: session.id, startedAt: session.startedAt });
  });

  router.post('/send', async (req, res) => {
    const { sessionId, text, topic } = req.body || {};
    const cleanText = String(text || '').trim();
    if (!cleanText) {
      return res.status(400).json({ error: 'Message cannot be empty.' });
    }

    const user = store.touchUserActivity(req.user.id);
    let session = sessionId ? store.getSession(sessionId, user.id) : null;
    if (!session) {
      session = store.createSession(user.id);
      store.recordEvent({
        collegeCode: user.collegeCode,
        userId: user.id,
        eventType: 'session_start',
        topic: topic || null,
      });
    }

    if (topic) {
      store.recordEvent({
        collegeCode: user.collegeCode,
        userId: user.id,
        eventType: 'topic_selected',
        topic,
      });
    }

    const storedHistory = store.getSessionMessages(session.id, user.id);
    const clientHistory = Array.isArray(req.body?.history)
      ? req.body.history
          .filter((m) => m && (m.sender === 'user' || m.sender === 'assistant') && typeof m.text === 'string')
          .slice(-16)
      : [];
    const history = storedHistory.length > 0 ? storedHistory : clientHistory;
    const sessionMinutes = (Date.now() - new Date(session.startedAt).getTime()) / 60000;

    const result = await generateSupportReply({
      text: cleanText,
      history,
      language: user.language,
      activeDays: user.activeDays || 1,
      sessionMinutes,
    });

    // Store encrypted messages (never logged in plaintext)
    store.addMessage({
      sessionId: session.id,
      userId: user.id,
      sender: 'user',
      text: cleanText,
      riskLevel: result.riskLevel,
      topic: topic || null,
    });

    const assistantMsg = store.addMessage({
      sessionId: session.id,
      userId: user.id,
      sender: 'assistant',
      text: result.reply,
      riskLevel: result.riskLevel,
      topic: topic || null,
    });

    if (result.riskLevel === 'urgent') {
      store.recordEvent({
        collegeCode: user.collegeCode,
        userId: user.id,
        eventType: 'urgent_triggered',
      });
    }

    res.json({
      sessionId: session.id,
      messageId: assistantMsg.id,
      ...result,
    });
  });

  router.post('/end', (req, res) => {
    const { sessionId, postFeeling, offlineStepCompleted } = req.body || {};
    if (!sessionId) return res.status(400).json({ error: 'sessionId required.' });

    const validFeeling = ['better', 'same', 'worse'].includes(postFeeling) ? postFeeling : null;
    const updated = store.endSession(sessionId, req.user.id, {
      postFeeling: validFeeling,
      offlineStepCompleted: Boolean(offlineStepCompleted),
    });
    if (!updated) return res.status(404).json({ error: 'Session not found.' });

    if (validFeeling) {
      store.recordEvent({
        collegeCode: req.user.collegeCode,
        userId: req.user.id,
        eventType: 'feeling_recorded',
        feeling: validFeeling,
      });
    }
    if (offlineStepCompleted) {
      store.recordEvent({
        collegeCode: req.user.collegeCode,
        userId: req.user.id,
        eventType: 'offline_step_completed',
      });
    }

    res.json({ ok: true, session: updated });
  });

  router.delete('/:sessionId', (req, res) => {
    const removed = store.deleteSessionChats(req.params.sessionId, req.user.id);
    res.json({ ok: true, removedMessages: removed });
  });

  router.post('/bridge-note', (req, res) => {
    const { sessionId, testScores = [], abcEntries = [], therapyLogs = [], history: rawHistory = [] } = req.body || {};
    const stored = sessionId ? store.getSessionMessages(sessionId, req.user.id) : [];
    const clientHistory = Array.isArray(rawHistory)
      ? rawHistory
          .filter((m) => m && (m.sender === 'user' || m.sender === 'assistant') && typeof m.text === 'string')
          .slice(-16)
      : [];
    const messages = stored.length > 0 ? stored : clientHistory;
    const note = buildBridgeNote({
      nickname: req.user.nickname,
      messages,
      language: req.user.language,
      testScores,
      abcEntries,
      therapyLogs,
    });
    res.json({ note });
  });

  router.post('/say-it-for-me', (req, res) => {
    const { recipient, context } = req.body || {};
    const draft = buildSayItDraft({
      recipient: recipient || 'friend',
      context: context || '',
      language: req.user.language,
    });
    res.json({ draft });
  });

  return router;
}
