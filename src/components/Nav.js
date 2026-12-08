import { t } from '../i18n/strings.js';

const ICONS = {
  home: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 10.5 12 3l9 7.5"/><path d="M5 9.5V20h14V9.5"/></svg>',
  chat: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M21 11.5a8.5 8.5 0 0 1-8.5 8.5c-1.5 0-2.9-.4-4.1-1L3 20l1.2-4.6A8.5 8.5 0 1 1 21 11.5Z"/></svg>',
  help: '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 8v4"/><circle cx="12" cy="16" r=".8" fill="currentColor" stroke="none"/></svg>',
  learn: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 19c3-8 8-12 14-14-1 7-5 12-14 14Z"/><path d="M6 19c-1-3-1-6 0-9"/></svg>',
  settings: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2.2" fill="var(--paper)"/><circle cx="15" cy="17" r="2.2" fill="var(--paper)"/></svg>',
};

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
    btn.innerHTML = `${ICONS[item.id]}<span>${item.label}</span>`;
    if (currentRoute === item.id) {
      btn.setAttribute('aria-current', 'page');
    }
    btn.onclick = () => onNavigate(item.id);
    nav.append(btn);
  }

  return nav;
}
