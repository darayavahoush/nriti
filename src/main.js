import './styles/tokens.css';
import { getState, setState, subscribe } from './lib/state.js';
import { renderHeader } from './components/Header.js';
import { renderNav } from './components/Nav.js';
import { ensureHelpDialog, openHelpDialog } from './components/HelpDialog.js';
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
  window.scrollTo(0, 0);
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
  ensureHelpDialog();

  root.replaceChildren();

  const main = document.createElement('main');
  main.id = 'app-main';

  main.append(
    renderHeader({
      language: lang,
      theme,
      onOpenHelp: (msg) => openHelpDialog(msg),
    }),
  );

  let view;
  if (route === 'help') {
    view = renderHelpView({ state });
  } else if (route === 'learn') {
    view = renderLearnView({ state, onOpenHelp: (msg) => openHelpDialog(msg) });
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

  if (route === 'chat') {
    const typingEl = root.querySelector('.typing-msg');
    if (typingEl) {
      typingEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }
}

subscribe(render);
render();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
