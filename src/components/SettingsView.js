import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState, clearAllLocalState } from '../lib/state.js';

export function renderSettingsView({ state, onNavigate }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';
  const theme = state.theme || 'auto';
  const examOn = Boolean(state.user?.examSeasonMode);

  section.innerHTML = `
    <h2>${t(lang, 'settingsTitle')}</h2>

    <div class="card stack">
      <div class="field">
        <label for="s-lang">Language / भाषा</label>
        <select id="s-lang">
          <option value="en" ${lang === 'en' ? 'selected' : ''}>English</option>
          <option value="hinglish" ${lang === 'hinglish' ? 'selected' : ''}>Hinglish</option>
          <option value="hi" ${lang === 'hi' ? 'selected' : ''}>हिन्दी (Hindi)</option>
        </select>
      </div>

      <div class="field">
        <label for="s-theme">Appearance</label>
        <select id="s-theme">
          <option value="auto" ${theme === 'auto' ? 'selected' : ''}>Match device</option>
          <option value="light" ${theme === 'light' ? 'selected' : ''}>Warm paper (Light)</option>
          <option value="dark" ${theme === 'dark' ? 'selected' : ''}>Evening ink (Dark)</option>
        </select>
      </div>

      <label class="check-label">
        <input type="checkbox" id="s-exam" ${examOn ? 'checked' : ''} />
        <span>
          <strong>Exam-season mode</strong> (off by default)<br/>
          <span class="muted">Shows short sleep &amp; stress reminders around ${state.college?.examStart || 'exam dates'} – ${state.college?.examEnd || ''}. Switch off anytime.</span>
        </span>
      </label>
    </div>

    <div class="card stack">
      <h3>What your college can and cannot see</h3>
      <ul style="margin:0;padding-left:1.25rem">
        <li>Your college <strong>never</strong> sees your nickname, chats, self-test scores, or journal.</li>
        <li>Your college only sees grouped counts (referrals opened, offline steps, post-session feelings) when <strong>10 or more</strong> students use Nriti.</li>
        <li>Chats are encrypted and deleted automatically after 90 days—or immediately when you tap delete.</li>
      </ul>
    </div>

    <div class="card stack">
      <h3>Your data</h3>
      <button type="button" id="s-export">${t(lang, 'exportDataBtn')}</button>
      <button type="button" id="s-delete">${t(lang, 'deleteAllBtn')}</button>
      <p id="s-status" class="muted" role="status"></p>
    </div>

    <div class="card stack">
      <button type="button" id="s-dashboard">${t(lang, 'dashboardOpenBtn')}</button>
    </div>
  `;

  section.querySelector('#s-lang').onchange = async (e) => {
    const newLang = e.target.value;
    if (state.token) {
      await api.updatePreferences({ language: newLang }).catch(() => {});
    }
    setState({
      language: newLang,
      user: state.user ? { ...state.user, language: newLang } : null,
    });
  };

  section.querySelector('#s-theme').onchange = (e) => {
    setState({ theme: e.target.value });
  };

  section.querySelector('#s-exam').onchange = async (e) => {
    const examSeasonMode = e.target.checked;
    if (state.token) {
      await api.updatePreferences({ examSeasonMode }).catch(() => {});
    }
    setState({
      user: state.user ? { ...state.user, examSeasonMode } : null,
    });
  };

  section.querySelector('#s-export').onclick = async () => {
    const status = section.querySelector('#s-status');
    try {
      const data = await api.exportMe();
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'nriti-my-data.json';
      a.click();
      URL.revokeObjectURL(url);
      status.textContent = 'Data exported.';
    } catch (err) {
      status.textContent = err.message;
    }
  };

  section.querySelector('#s-delete').onclick = async () => {
    const status = section.querySelector('#s-status');
    try {
      if (state.token) {
        await api.deleteMe();
      }
      clearAllLocalState();
      onNavigate('welcome');
    } catch (err) {
      status.textContent = err.message;
    }
  };

  section.querySelector('#s-dashboard').onclick = () => onNavigate('dashboard');

  return section;
}
