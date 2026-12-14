import './styles/tokens.css';
import { api } from './lib/api.js';
import { getState, setState, subscribe } from './lib/state.js';
import { renderHeader } from './components/Header.js';
import { renderNav } from './components/Nav.js';
import { ensureHelpDialog, openHelpDialog } from './components/HelpDialog.js';
import { ensureFeedbackDialog, openFeedbackDialog } from './components/FeedbackDialog.js';
import { mountMoodCanvas } from './lib/moodCanvas.js';
import { renderWelcomeView } from './components/WelcomeView.js';
import { renderHomeView } from './components/HomeView.js';
import { renderChatView } from './components/ChatView.js';
import { renderHelpView } from './components/HelpView.js';
import { renderLearnView } from './components/LearnView.js';
import { renderSettingsView } from './components/SettingsView.js';
import { renderDashboardView } from './components/DashboardView.js';

const root = document.getElementById('app');

function navigate(route) {
  setState({ currentRoute: route });
  if (!getState().focusTarget) {
    window.scrollTo(0, 0);
  }
}

function render() {
  const state = getState();
  const route = state.currentRoute || (state.token ? 'home' : 'welcome');
  const lang = state.language || 'en';
  const theme = state.theme || 'monsoon';
  const fontStyle = state.fontStyle || 'editorial';
  const fontScale = state.fontScale || 'regular';
  const paperGrain = state.paperGrain !== false;

  document.documentElement.lang = lang === 'hi' ? 'hi' : 'en';
  document.documentElement.setAttribute('data-theme', theme);
  document.documentElement.setAttribute('data-font', fontStyle);
  document.documentElement.setAttribute('data-scale', fontScale);
  document.documentElement.setAttribute('data-grain', paperGrain ? 'on' : 'off');
  ensureHelpDialog({ onOpenDirectory: () => navigate('help') });
  ensureFeedbackDialog();

  let sceneEl = document.getElementById('mood-scene');
  if (!sceneEl) {
    sceneEl = document.createElement('div');
    sceneEl.id = 'mood-scene';
    sceneEl.className = 'mood-scene';
    sceneEl.setAttribute('aria-hidden', 'true');
    sceneEl.innerHTML = `
      <div class="scene-artwork"></div>
      <div class="scene-layer scene-clouds">
        <span class="mist-cloud mist-1"></span>
        <span class="mist-cloud mist-2"></span>
        <span class="mist-cloud mist-3"></span>
      </div>
      <div class="scene-layer scene-kdrama-sky">
        <div class="kdrama-glow"></div>
        <svg class="kdrama-roofs" viewBox="0 0 600 120" preserveAspectRatio="none"><path d="M0 120V78l42-18 42 18v42h24V58h56v62h22V70l52-24 52 24v50h30V48h64v72h26V65l48-19 48 19v55h34V56h60v64z" fill="currentColor"/></svg>
      </div>
      <div class="scene-layer scene-sunset">
        <div class="sunset-sun"></div>
        <div class="sunset-water"></div>
        <svg class="sunset-palms" viewBox="0 0 400 180" preserveAspectRatio="none">
          <path d="M0 180 Q35 120 70 88 Q45 92 22 104 Q55 76 92 78 Q72 64 46 66 Q88 55 118 76 Q102 92 92 120 Q114 96 142 96 Q116 116 95 140 L78 180 Z" fill="currentColor"/>
          <path d="M400 180 Q360 115 325 84 Q352 90 375 102 Q342 72 305 74 Q328 60 352 62 Q312 52 285 72 Q302 88 310 115 Q286 92 260 94 Q288 114 310 138 L328 180 Z" fill="currentColor"/>
        </svg>
      </div>
      <div class="scene-layer scene-steam">
        <div class="sunbeam"></div>
        <span></span><span></span><span></span>
      </div>
      <div class="scene-layer scene-stars">
        <div class="night-moon"></div>
      </div>
    `;
    document.body.prepend(sceneEl);
  }
  mountMoodCanvas(sceneEl, theme);

  root.replaceChildren();

  const main = document.createElement('main');
  main.id = 'app-main';
  if (state.token && route === 'home') {
    main.className = 'is-room-view';
  } else if (state.token && route === 'chat') {
    main.className = 'is-chat-immersive';
  }

  main.append(
    renderHeader({
      language: lang,
      theme,
      onOpenHelp: (msg) => openHelpDialog(msg),
      onOpenFeedback: () => openFeedbackDialog(),
    }),
  );

  let view;
  if (route === 'help') {
    view = renderHelpView({ state });
  } else if (route === 'learn') {
    view = renderLearnView({ state, onNavigate: navigate, onOpenHelp: (msg) => openHelpDialog(msg) });
  } else if (route === 'dashboard') {
    view = renderDashboardView({ state, onNavigate: navigate });
  } else if (!state.token || route === 'welcome') {
    view = renderWelcomeView({ state, onNavigate: navigate });
  } else if (route === 'chat') {
    view = renderChatView({ state, onNavigate: navigate, onOpenHelp: (msg) => openHelpDialog(msg) });
  } else if (route === 'settings') {
    view = renderSettingsView({ state, onNavigate: navigate });
  } else {
    view = renderHomeView({ state, onNavigate: navigate, onOpenHelp: (msg) => openHelpDialog(msg) });
  }

  main.append(view);
  root.append(main);

  if (state.token && route !== 'welcome' && route !== 'dashboard') {
    root.append(
      renderNav({
        language: lang,
        currentRoute: route,
        onNavigate: navigate,
      }),
    );
  }

  if (state.focusTarget) {
    const targetId = state.focusTarget;
    setState({ focusTarget: null }, { silent: true });
    requestAnimationFrame(() => {
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: 'smooth', block: 'start' });
        targetEl.classList.add('spotlight-pulse');
      }
    });
  }

  if (route === 'chat') {
    const typingEl = root.querySelector('.typing-msg');
    if (typingEl) {
      typingEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }
}

subscribe(render);
render();

let flushingFeedback = false;
async function flushPendingFeedback() {
  if (flushingFeedback || (typeof navigator !== 'undefined' && navigator.onLine === false)) return;
  const queued = getState().pendingFeedback || [];
  if (!Array.isArray(queued) || queued.length === 0) return;
  flushingFeedback = true;
  try {
    const remaining = [];
    for (const item of queued) {
      try {
        await api.submitFeedback(item);
      } catch {
        remaining.push(item);
      }
    }
    if (remaining.length !== queued.length) {
      setState({ pendingFeedback: remaining }, { silent: true });
    }
  } finally {
    flushingFeedback = false;
  }
}

window.addEventListener('online', () => {
  flushPendingFeedback().catch(() => {});
});
flushPendingFeedback().catch(() => {});

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js', { updateViaCache: 'none' }).catch(() => {});
  });
}
