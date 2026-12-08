import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState } from '../lib/state.js';

export function renderWelcomeView({ state, onNavigate }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';

  section.innerHTML = `
    <figure class="plate-frame">
      <img src="/assets/plate-home.jpg" alt="An arched window opening onto quiet hills at dusk with a small clay lamp on the sill" />
    </figure>
    <h1>${t(lang, 'welcomeTitle')}</h1>
    <div class="journal-flourish" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 19c3-8 8-12 14-14-1 7-5 12-14 14Z"/><path d="M6 19c-1-3-1-6 0-9"/></svg>
    </div>
    <div class="trust-pills" aria-label="Privacy guarantees">
      <span class="trust-pill">Private</span>
      <span class="trust-pill">No streaks</span>
      <span class="trust-pill">18+ campus pilot</span>
    </div>
    <div class="banner-notice">
      <p style="margin:0">${t(lang, 'welcomeNotice')}</p>
    </div>
    <div class="field">
      <label for="w-lang">Language / भाषा</label>
      <select id="w-lang">
        <option value="en" ${lang === 'en' ? 'selected' : ''}>English</option>
        <option value="hinglish" ${lang === 'hinglish' ? 'selected' : ''}>Hinglish</option>
        <option value="hi" ${lang === 'hi' ? 'selected' : ''}>हिन्दी (Hindi)</option>
      </select>
    </div>
    <div class="field">
      <label for="w-code">${t(lang, 'collegeCodeLabel')}</label>
      <input id="w-code" autocomplete="off" placeholder="${t(lang, 'collegeCodePlaceholder')}" />
    </div>
    <div class="field">
      <label for="w-nick">${t(lang, 'nicknameLabel')}</label>
      <input id="w-nick" autocomplete="off" placeholder="${t(lang, 'nicknamePlaceholder')}" />
    </div>
    <label class="check-label">
      <input type="checkbox" id="w-age" />
      <span>${t(lang, 'ageConsentLabel')}</span>
    </label>
    <button type="button" class="primary" id="w-enter">${t(lang, 'enterButton')}</button>
    <p id="w-err" class="error-text" role="alert"></p>
    <div class="row" style="justify-content:center">
      <button type="button" id="w-offline-help">${t(lang, 'navHelp')} (${t(lang, 'helpOfflineBadge')})</button>
      <button type="button" id="w-offline-learn">${t(lang, 'navLearn')}</button>
    </div>
    <p class="muted" style="text-align:center">
      <button type="button" id="w-admin" style="min-height:48px;border:none;background:transparent;text-decoration:underline">${t(lang, 'dashboardOpenBtn')}</button>
    </p>
  `;

  section.querySelector('#w-lang').onchange = (e) => {
    setState({ language: e.target.value });
  };

  section.querySelector('#w-offline-help').onclick = () => onNavigate('help');
  section.querySelector('#w-offline-learn').onclick = () => onNavigate('learn');
  section.querySelector('#w-admin').onclick = () => onNavigate('dashboard');

  section.querySelector('#w-enter').onclick = async () => {
    const code = section.querySelector('#w-code').value.trim();
    const nickname = section.querySelector('#w-nick').value.trim();
    const checked = section.querySelector('#w-age').checked;
    const errEl = section.querySelector('#w-err');

    if (!code || !checked) {
      errEl.textContent = t(lang, 'welcomeErrorMissing');
      return;
    }

    errEl.textContent = '';
    try {
      const data = await api.join({
        collegeCode: code,
        nickname: nickname || 'friend',
        isAdult: checked,
        consentAccepted: checked,
        language: state.language || 'en',
      });
      setState({
        token: data.token,
        user: data.user,
        college: data.college,
        language: data.user.language,
        currentRoute: 'home',
      });
      onNavigate('home');
    } catch (err) {
      errEl.textContent = err.message;
    }
  };

  return section;
}
