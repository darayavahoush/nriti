import { t } from '../i18n/strings.js';

export function renderNav({ language, currentRoute, onNavigate }) {
  const nav = document.createElement('nav');
  nav.className = 'bottom-nav';
  nav.setAttribute('aria-label', 'Main navigation');

  const items = [
    { id: 'home', label: t(language, 'navHome') },
    { id: 'chat', label: t(language, 'navTalk') },
    { id: 'help', label: t(language, 'navHelp') },
    { id: 'learn', label: t(language, 'navLearn') },
    { id: 'settings', label: t(language, 'navSettings') },
  ];

  for (const item of items) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = item.label;
    if (currentRoute === item.id) {
      btn.setAttribute('aria-current', 'page');
    }
    btn.onclick = () => onNavigate(item.id);
    nav.append(btn);
  }

  return nav;
}
