const STORAGE_KEY = 'nriti_local_state_v2';

const defaultState = {
  token: null,
  user: null,
  college: null,
  language: 'en',
  theme: 'light', // 'light' (Vintage Paper default) | 'dark' (Candlelight) | 'auto'
  currentRoute: 'welcome',
  learnTab: 'toolkit',
  sessionId: null,
  messages: [], // Kept in memory/local session until deleted; never includes streaks
  isTyping: false,
  offlineStep: null,
  suggestBridgeNote: false,
  gentleWrapUp: false,
  dailyNudge: false,
  moodLogs: [], // Private local mood/sleep logs (no streaks, no guilt)
  journalEntries: [],
  programmeProgress: {
    procrastination: 0,
    exams: 0,
    friends: 0,
  },
  cachedHelp: null,
  cachedArticles: [],
};

function loadInitial() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...defaultState };
    const parsed = JSON.parse(raw);
    return {
      ...defaultState,
      ...parsed,
      currentRoute: parsed.token ? 'home' : 'welcome',
    };
  } catch {
    return { ...defaultState };
  }
}

let state = loadInitial();
const listeners = new Set();

export function getState() {
  return state;
}

export function setState(patch) {
  state = { ...state, ...patch };
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        token: state.token,
        user: state.user,
        college: state.college,
        language: state.language,
        theme: state.theme,
        moodLogs: state.moodLogs,
        journalEntries: state.journalEntries,
        programmeProgress: state.programmeProgress,
        cachedHelp: state.cachedHelp,
        cachedArticles: state.cachedArticles,
      }),
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
  listeners.forEach((fn) => fn(state));
}

export function clearAllLocalState() {
  state = { ...defaultState };
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // Ignore
  }
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
