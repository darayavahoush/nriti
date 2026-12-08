import { t } from '../i18n/strings.js';

export function renderHeader({ language, onOpenHelp }) {
  const header = document.createElement('header');
  header.className = 'topbar';

  const left = document.createElement('div');
  left.className = 'topbar-meta';

  const exitBtn = document.createElement('button');
  exitBtn.type = 'button';
  exitBtn.id = 'quick-exit';
  exitBtn.textContent = t(language, 'quickExit');
  exitBtn.onclick = () => {
    window.location.replace('https://www.google.com');
  };
  left.append(exitBtn);

  const urgentBtn = document.createElement('button');
  urgentBtn.type = 'button';
  urgentBtn.className = 'urgent';
  urgentBtn.textContent = t(language, 'urgentHelp');
  urgentBtn.onclick = () => onOpenHelp();

  header.append(left, urgentBtn);
  return header;
}
