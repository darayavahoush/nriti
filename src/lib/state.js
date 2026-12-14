const STORAGE_KEY = 'nriti_local_state_v3';

const defaultState = {
  token: null,
  user: null,
  college: null,
  language: 'en',
  theme: 'monsoon', // 'monsoon' | 'kdrama' | 'vicedusk' | 'chaiwood' | 'midnight'
  fontStyle: 'editorial', // 'editorial' | 'clean' | 'storybook'
  fontScale: 'regular', // 'regular' | 'large'
  paperGrain: true,
  soundFx: true,
  currentRoute: 'welcome',
  learnTab: 'toolkit',
  therapyTool: 'cyclic_sigh',
  paperPromptId: 'whole_circles',
  activeCustomAction: null,
  focusTarget: null,
  sessionId: null,
  messages: [],
  isTyping: false,
  offlineStep: null,
  suggestBridgeNote: false,
  gentleWrapUp: false,
  dailyNudge: false,
  moodLogs: [],
  journalEntries: [],
  abcEntries: [],
  therapyLogs: [],
  inkblotNotes: [],
  lastTestScores: [], // Non-diagnostic self-check history kept on device for optional therapist report
  affirmations: [], // { id, label, dataUrl, createdAt } stored locally only
  paperEntries: [], // { id, promptId, title, shiftMood, reflection, imageDataUrl, blurred, ts } on-device only
  circleNodes: [
    { id: 'c1', text: 'A mistake or hurt today', kind: 'heavy' },
    { id: 'c2', text: 'Good friend when people need me', kind: 'bright' },
    { id: 'c3', text: 'Things I love & curiosities', kind: 'bright' },
    { id: 'c4', text: 'Tough weeks I already survived', kind: 'bright' },
    { id: 'c5', text: 'Small kindnesses nobody sees', kind: 'bright' },
  ],
  programmeProgress: {
    procrastination: 0,
    exams: 0,
    friends: 0,
  },
  cachedHelp: null,
  cachedArticles: [],
  pendingFeedback: [],
  myTherapist: { name: '', phone: '', email: '', clinic: '', goals: '', nextSession: '' },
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

export function setState(patch, { silent = false } = {}) {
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
        fontStyle: state.fontStyle,
        fontScale: state.fontScale,
        paperGrain: state.paperGrain,
        soundFx: state.soundFx,
        moodLogs: state.moodLogs,
        journalEntries: state.journalEntries,
        abcEntries: state.abcEntries,
        therapyLogs: state.therapyLogs,
        inkblotNotes: state.inkblotNotes,
        lastTestScores: state.lastTestScores,
        affirmations: state.affirmations,
        paperEntries: state.paperEntries,
        circleNodes: state.circleNodes,
        programmeProgress: state.programmeProgress,
        cachedHelp: state.cachedHelp,
        cachedArticles: state.cachedArticles,
        pendingFeedback: state.pendingFeedback || [],
        myTherapist: state.myTherapist || { name: '', phone: '', email: '', clinic: '', goals: '', nextSession: '' },
      }),
    );
  } catch {
    // Ignore storage quota errors cleanly
  }
  if (!silent) {
    listeners.forEach((fn) => fn(state));
  }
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
