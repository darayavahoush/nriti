import { t } from '../i18n/strings.js';
import { setState } from '../lib/state.js';

const THEMES = [
  { id: 'monsoon', label: 'Monsoon' },
  { id: 'kdrama', label: 'Seoul Dusk' },
  { id: 'vicedusk', label: 'Vice Sunset' },
  { id: 'chaiwood', label: 'Chai & Wood' },
  { id: 'midnight', label: 'Candlelight' },
];

export function renderHeader({ language, theme = 'monsoon', onOpenHelp }) {
  const header = document.createElement('header');
  header.className = 'topbar';

  const left = document.createElement('div');
  left.className = 'topbar-meta';

  const exitBtn = document.createElement('button');
  exitBtn.type = 'button';
  exitBtn.id = 'quick-exit';
  exitBtn.className = 'ghost';
  exitBtn.textContent = t(language, 'quickExit');
  exitBtn.onclick = () => {
    window.location.replace('https://www.google.com');
  };

  const currentIdx = Math.max(
    0,
    THEMES.findIndex((th) => th.id === theme),
  );
  const nextTheme = THEMES[(currentIdx + 1) % THEMES.length];

  const themeBtn = document.createElement('button');
  themeBtn.type = 'button';
  themeBtn.className = 'icon-btn';
  themeBtn.setAttribute('aria-label', `Current mood: ${THEMES[currentIdx].label}. Tap to switch to ${nextTheme.label}.`);
  themeBtn.textContent = `Mood: ${THEMES[currentIdx].label}`;
  themeBtn.onclick = () => {
    setState({ theme: nextTheme.id });
  };

  left.append(exitBtn, themeBtn);

  const urgentBtn = document.createElement('button');
  urgentBtn.type = 'button';
  urgentBtn.className = 'urgent';
  urgentBtn.textContent = t(language, 'urgentHelp');
  urgentBtn.onclick = () => onOpenHelp();

  header.append(left, urgentBtn);
  return header;
}
