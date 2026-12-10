import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { config } from './config.js';
import { encryptText, decryptText, hashUserForTelemetry } from './crypto.js';

/**
 * Local file-backed encrypted store (mirrors db/schema.sql).
 * In production on Azure Container Apps, connect to Azure PostgreSQL using db/schema.sql.
 * Note: Chat messages are encrypted at rest with AES-256-GCM; keys stay in env / Key Vault.
 */
const defaultDataPath = process.env.NRITI_DATA_FILE
  ? path.resolve(process.env.NRITI_DATA_FILE)
  : process.env.VERCEL
    ? '/tmp/nriti-store.json'
    : path.resolve(process.cwd(), 'data', 'nriti-store.json');

export function createStore(dataFilePath = defaultDataPath) {
  const isMemoryOnly = dataFilePath === ':memory:';

  let state = {
    users: [],
    sessions: [],
    messages: [],
    anonymisedEvents: [],
    deletionRecords: [],
    feedback: [],
  };

  function load() {
    if (isMemoryOnly) return;
    const dir = path.dirname(dataFilePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    if (fs.existsSync(dataFilePath)) {
      try {
        state = JSON.parse(fs.readFileSync(dataFilePath, 'utf8'));
      } catch {
        // Start clean if file is corrupt
      }
    }
  }

  function save() {
    if (isMemoryOnly) return;
    const dir = path.dirname(dataFilePath);
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(dataFilePath, JSON.stringify(state, null, 2), 'utf8');
  }

  load();

  function purgeExpiredChats(nowMs = Date.now()) {
    const cutoff = nowMs;
    const beforeMsgs = state.messages.length;
    state.messages = state.messages.filter((m) => new Date(m.expiresAt).getTime() > cutoff);
    state.sessions = state.sessions.filter((s) => new Date(s.expiresAt).getTime() > cutoff);
    if (state.messages.length !== beforeMsgs) save();
  }

  function createUser({ collegeCode, nickname, isAdultVerified, language = 'en' }) {
    const today = new Date().toISOString().slice(0, 10);
    const user = {
      id: crypto.randomUUID(),
      collegeCode: collegeCode.toUpperCase(),
      nickname: nickname.trim() || 'friend',
      isAdultVerified: Boolean(isAdultVerified),
      consentAcceptedAt: new Date().toISOString(),
      language,
      examSeasonMode: false,
      activeDays: 1,
      lastActiveDate: today,
      createdAt: new Date().toISOString(),
    };
    state.users.push(user);
    save();
    return { ...user };
  }

  function getUser(userId) {
    const user = state.users.find((u) => u.id === userId);
    return user ? { ...user } : null;
  }

  function updateUser(userId, patch) {
    const idx = state.users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;
    const today = new Date().toISOString().slice(0, 10);
    const current = state.users[idx];
    let activeDays = current.activeDays || 1;
    if (current.lastActiveDate !== today) {
      activeDays += 1;
    }
    state.users[idx] = {
      ...current,
      ...patch,
      activeDays,
      lastActiveDate: today,
    };
    save();
    return { ...state.users[idx] };
  }

  function touchUserActivity(userId) {
    const idx = state.users.findIndex((u) => u.id === userId);
    if (idx === -1) return null;
    const today = new Date().toISOString().slice(0, 10);
    if (state.users[idx].lastActiveDate !== today) {
      state.users[idx].activeDays = (state.users[idx].activeDays || 1) + 1;
      state.users[idx].lastActiveDate = today;
      save();
    }
    return { ...state.users[idx] };
  }

  function createSession(userId) {
    purgeExpiredChats();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + config.chatRetentionDays * 86400 * 1000).toISOString();
    const session = {
      id: crypto.randomUUID(),
      userId,
      startedAt: now.toISOString(),
      endedAt: null,
      postFeeling: null,
      offlineStepCompleted: false,
      expiresAt,
    };
    state.sessions.push(session);
    save();
    return { ...session };
  }

  function getSession(sessionId, userId) {
    const s = state.sessions.find((x) => x.id === sessionId && x.userId === userId);
    return s ? { ...s } : null;
  }

  function endSession(sessionId, userId, { postFeeling = null, offlineStepCompleted = false } = {}) {
    const idx = state.sessions.findIndex((x) => x.id === sessionId && x.userId === userId);
    if (idx === -1) return null;
    state.sessions[idx] = {
      ...state.sessions[idx],
      endedAt: new Date().toISOString(),
      postFeeling: postFeeling ?? state.sessions[idx].postFeeling,
      offlineStepCompleted: offlineStepCompleted || state.sessions[idx].offlineStepCompleted,
    };
    save();
    return { ...state.sessions[idx] };
  }

  function addMessage({ sessionId, userId, sender, text, riskLevel = 'everyday', topic = null }) {
    const now = new Date();
    const expiresAt = new Date(now.getTime() + config.chatRetentionDays * 86400 * 1000).toISOString();
    const encrypted = encryptText(text);
    const record = {
      id: crypto.randomUUID(),
      sessionId,
      userId,
      sender,
      riskLevel,
      topic,
      ciphertext: encrypted.ciphertext,
      iv: encrypted.iv,
      authTag: encrypted.authTag,
      createdAt: now.toISOString(),
      expiresAt,
    };
    state.messages.push(record);
    save();
    return {
      id: record.id,
      sessionId,
      sender,
      text,
      riskLevel,
      topic,
      createdAt: record.createdAt,
    };
  }

  function getSessionMessages(sessionId, userId) {
    purgeExpiredChats();
    return state.messages
      .filter((m) => m.sessionId === sessionId && m.userId === userId)
      .map((m) => ({
        id: m.id,
        sessionId: m.sessionId,
        sender: m.sender,
        text: decryptText(m),
        riskLevel: m.riskLevel,
        topic: m.topic,
        createdAt: m.createdAt,
      }));
  }

  function deleteSessionChats(sessionId, userId) {
    const before = state.messages.length;
    state.messages = state.messages.filter((m) => !(m.sessionId === sessionId && m.userId === userId));
    state.sessions = state.sessions.filter((s) => !(s.id === sessionId && s.userId === userId));
    save();
    return before - state.messages.length;
  }

  function exportUserData(userId) {
    purgeExpiredChats();
    const user = getUser(userId);
    if (!user) return null;
    const sessions = state.sessions
      .filter((s) => s.userId === userId)
      .map((s) => ({
        id: s.id,
        startedAt: s.startedAt,
        endedAt: s.endedAt,
        postFeeling: s.postFeeling,
        offlineStepCompleted: s.offlineStepCompleted,
        messages: getSessionMessages(s.id, userId),
      }));
    return {
      exportedAt: new Date().toISOString(),
      user: {
        nickname: user.nickname,
        collegeCode: user.collegeCode,
        language: user.language,
        examSeasonMode: user.examSeasonMode,
        consentAcceptedAt: user.consentAcceptedAt,
      },
      sessions,
    };
  }

  /**
   * F8: Let users delete chats and account -> deletion removes stored data.
   */
  function deleteUserAndData(userId) {
    const user = getUser(userId);
    if (!user) return false;
    state.messages = state.messages.filter((m) => m.userId !== userId);
    state.sessions = state.sessions.filter((s) => s.userId !== userId);
    state.users = state.users.filter((u) => u.id !== userId);
    state.deletionRecords.push({
      id: crypto.randomUUID(),
      userId: user.id,
      collegeCode: user.collegeCode,
      deletedAt: new Date().toISOString(),
    });
    save();
    return true;
  }

  function isUserDeleted(userId) {
    return state.deletionRecords.some((r) => r.userId === userId);
  }

  function ensureUserFromClaims(claims) {
    const existing = getUser(claims.userId);
    if (existing) return existing;
    const today = new Date().toISOString().slice(0, 10);
    const user = {
      id: claims.userId,
      collegeCode: String(claims.collegeCode || 'INDEPENDENT').toUpperCase(),
      nickname: String(claims.nickname || 'friend').slice(0, 40) || 'friend',
      isAdultVerified: true,
      consentAcceptedAt: new Date().toISOString(),
      language: ['en', 'hi', 'hinglish'].includes(claims.language) ? claims.language : 'en',
      examSeasonMode: false,
      activeDays: 1,
      lastActiveDate: today,
      createdAt: new Date().toISOString(),
    };
    state.users.push(user);
    save();
    return { ...user };
  }

  /**
   * Records only anonymised grouped telemetry (NEVER chat text or user ID).
   */
  function recordEvent({ collegeCode, userId, eventType, topic = null, feeling = null }) {
    state.anonymisedEvents.push({
      id: state.anonymisedEvents.length + 1,
      collegeCode: collegeCode.toUpperCase(),
      eventType,
      topic,
      feeling,
      userBucketHash: hashUserForTelemetry(userId, collegeCode.toUpperCase()),
      createdAt: new Date().toISOString(),
    });
    save();
  }

  /**
   * F9: Show colleges grouped statistics only; groups under 10 users are hidden.
   */
  function getCollegeStats(collegeCode) {
    const code = collegeCode.toUpperCase();
    const events = state.anonymisedEvents.filter((e) => e.collegeCode === code);
    const distinctUsers = new Set(events.map((e) => e.userBucketHash)).size;

    if (distinctUsers < config.minGroupThreshold) {
      return {
        collegeCode: code,
        hidden: true,
        minGroupThreshold: config.minGroupThreshold,
        distinctUsersBracket: `< ${config.minGroupThreshold}`,
        message: `Grouped statistics are hidden until at least ${config.minGroupThreshold} students use the service in this period.`,
      };
    }

    const counts = {
      sessionsStarted: 0,
      referralsOpened: 0,
      offlineStepsCompleted: 0,
      urgentHelpsTriggered: 0,
    };
    const feelings = { better: 0, same: 0, worse: 0 };
    const topicBuckets = new Map();

    for (const e of events) {
      if (e.eventType === 'session_start') counts.sessionsStarted += 1;
      if (e.eventType === 'referral_opened') counts.referralsOpened += 1;
      if (e.eventType === 'offline_step_completed') counts.offlineStepsCompleted += 1;
      if (e.eventType === 'urgent_triggered') counts.urgentHelpsTriggered += 1;
      if (e.eventType === 'feeling_recorded' && e.feeling && feelings[e.feeling] !== undefined) {
        feelings[e.feeling] += 1;
      }
      if (e.eventType === 'topic_selected' && e.topic) {
        if (!topicBuckets.has(e.topic)) topicBuckets.set(e.topic, new Set());
        topicBuckets.get(e.topic).add(e.userBucketHash);
      }
    }

    // Also suppress any topic sub-group with fewer than 10 distinct users
    const topicTrends = [];
    for (const [topic, usersSet] of topicBuckets.entries()) {
      if (usersSet.size >= config.minGroupThreshold) {
        topicTrends.push({ topic, studentCount: usersSet.size });
      }
    }
    topicTrends.sort((a, b) => b.studentCount - a.studentCount);

    return {
      collegeCode: code,
      hidden: false,
      minGroupThreshold: config.minGroupThreshold,
      activeStudentsCount: distinctUsers,
      counts,
      feelings,
      topicTrends,
    };
  }

  function addFeedback({ rating = 'idea', category = 'general', message = '', route = 'home', theme = 'monsoon', language = 'en' }) {
    if (!Array.isArray(state.feedback)) state.feedback = [];
    const entry = {
      id: crypto.randomUUID(),
      rating: String(rating || 'idea').slice(0, 32),
      category: String(category || 'general').slice(0, 48),
      message: String(message || '').trim().slice(0, 2000),
      route: String(route || 'home').slice(0, 48),
      theme: String(theme || 'monsoon').slice(0, 32),
      language: String(language || 'en').slice(0, 16),
      createdAt: new Date().toISOString(),
    };
    state.feedback.push(entry);
    save();
    return { ...entry };
  }

  function getFeedbackList() {
    if (!Array.isArray(state.feedback)) return [];
    return [...state.feedback].reverse();
  }

  return {
    createUser,
    getUser,
    updateUser,
    touchUserActivity,
    createSession,
    getSession,
    endSession,
    addMessage,
    getSessionMessages,
    deleteSessionChats,
    exportUserData,
    deleteUserAndData,
    isUserDeleted,
    ensureUserFromClaims,
    recordEvent,
    getCollegeStats,
    addFeedback,
    getFeedbackList,
    purgeExpiredChats,
    _rawState: () => state,
  };
}
