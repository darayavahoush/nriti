import { getState, setState } from './state.js';

let pendingRefresh = null;

async function refreshSessionIfNeeded() {
  if (pendingRefresh) return pendingRefresh;
  const st = getState();
  if (!st.token && !st.user) return false;
  pendingRefresh = (async () => {
    try {
      const res = await fetch('/api/auth/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          collegeCode: st.college?.code || st.user?.collegeCode || 'INDEPENDENT',
          nickname: st.user?.nickname || 'friend',
          isAdult: true,
          consentAccepted: true,
          language: st.language || 'en',
        }),
      });
      if (!res.ok) return false;
      const fresh = await res.json();
      setState({ token: fresh.token, user: fresh.user, college: fresh.college }, { silent: true });
      return true;
    } catch {
      return false;
    } finally {
      pendingRefresh = null;
    }
  })();
  return pendingRefresh;
}

async function request(url, options = {}, retried = false) {
  const { token } = getState();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(url, { ...options, headers });
  const data = await res.json().catch(() => ({}));
  if (res.status === 401 && !retried && !url.startsWith('/api/auth/')) {
    const refreshed = await refreshSessionIfNeeded();
    if (refreshed) {
      return request(url, options, true);
    }
  }
  if (!res.ok) {
    const err = new Error(data.error || 'Request failed');
    err.status = res.status;
    err.code = data.code;
    throw err;
  }
  return data;
}

export const api = {
  join: (payload) => request('/api/auth/join', { method: 'POST', body: JSON.stringify(payload) }),
  startChat: (topic) => request('/api/chat/start', { method: 'POST', body: JSON.stringify({ topic }) }),
  sendMessage: (payload) => request('/api/chat/send', { method: 'POST', body: JSON.stringify(payload) }),
  endChat: (payload) => request('/api/chat/end', { method: 'POST', body: JSON.stringify(payload) }),
  deleteChat: (sessionId) => request(`/api/chat/${encodeURIComponent(sessionId)}`, { method: 'DELETE' }),
  bridgeNote: (payload) =>
    request('/api/chat/bridge-note', {
      method: 'POST',
      body: JSON.stringify(typeof payload === 'string' ? { sessionId: payload } : payload),
    }),
  sayItForMe: (payload) => request('/api/chat/say-it-for-me', { method: 'POST', body: JSON.stringify(payload) }),
  transcribeVoice: (transcript) =>
    request('/api/voice/transcribe', { method: 'POST', body: JSON.stringify({ transcript }) }),
  getHelp: async (filters = {}) => {
    const qs = new URLSearchParams(
      Object.entries(filters).filter(([, v]) => v !== '' && v != null),
    ).toString();
    try {
      const data = await request(`/api/help${qs ? `?${qs}` : ''}`);
      if (!qs) setState({ cachedHelp: data }, { silent: true });
      return data;
    } catch (err) {
      const cached = getState().cachedHelp;
      if (cached) return { ...cached, offlineFallback: true };
      throw err;
    }
  },
  trackReferralOpened: () => request('/api/help/referral-opened', { method: 'POST', body: '{}' }).catch(() => {}),
  getArticles: async (lang = 'en') => {
    try {
      const data = await request(`/api/content/articles?lang=${encodeURIComponent(lang)}`);
      setState({ cachedArticles: data.articles || [] }, { silent: true });
      return data.articles || [];
    } catch {
      return getState().cachedArticles || [];
    }
  },
  scoreSelfTest: (payload) => request('/api/content/selftest', { method: 'POST', body: JSON.stringify(payload) }),
  updatePreferences: (payload) => request('/api/me/preferences', { method: 'PATCH', body: JSON.stringify(payload) }),
  exportMe: () => request('/api/me/export'),
  deleteMe: () => request('/api/me', { method: 'DELETE' }),
  submitFeedback: (payload) => request('/api/feedback', { method: 'POST', body: JSON.stringify(payload) }),
  getAdminStats: (collegeCode, adminCode) =>
    request(`/api/admin/stats?collegeCode=${encodeURIComponent(collegeCode)}`, {
      headers: { 'x-admin-code': adminCode },
    }),
  getAdminFeedback: (adminCode) =>
    request('/api/admin/feedback', {
      headers: { 'x-admin-code': adminCode },
    }),
};
