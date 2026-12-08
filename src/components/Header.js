import { t } from '../i18n/strings.js';
import { setState } from '../lib/state.js';

export function renderHeader({ language, theme = 'auto', onOpenHelp }) {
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

  const isCurrentlyDark =
    theme === 'dark' ||
    (theme === 'auto' && window.matchMedia?.('(prefers-color-scheme: dark)').matches);

  const themeBtn = document.createElement('button');
  themeBtn.type = 'button';
  themeBtn.className = 'icon-btn';
  themeBtn.setAttribute('aria-label', isCurrentlyDark ? 'Switch to warm paper light mode' : 'Switch to evening dark mode');
  themeBtn.textContent = isCurrentlyDark ? 'Paper' : 'Evening';
  themeBtn.onclick = () => {
    setState({ theme: isCurrentlyDark ? 'light' : 'dark' });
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
