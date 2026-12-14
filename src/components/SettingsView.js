import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState, clearAllLocalState } from '../lib/state.js';
import { getSleepAudioStatus, startMoodAmbient } from '../lib/sleepAudio.js';
import { playMoodChatSound } from '../lib/soundFx.js';

const THEME_OPTIONS = [
  { id: 'monsoon', name: 'Monsoon Verandah', desc: 'Rain droplets, mist & hot chai', img: '/assets/scene-monsoon.jpg', colors: ['#0d3538', '#196b65', '#f4b860'] },
  { id: 'midnight', name: 'Starry Night', desc: 'Shooting stars & glowing sky', img: '/assets/scene-midnight.jpg', colors: ['#070b18', '#243a72', '#f6c25b'] },
  { id: 'fantasy', name: 'Fantasy Romance', desc: 'Twilight conservatory & fairy lanterns', img: '/assets/scene-fantasy.jpg', colors: ['#2c184c', '#7c386e', '#ffd085'] },
  { id: 'goth', name: 'Velvet Goth', desc: 'Stone arch, full moon & candles', img: '/assets/scene-goth.jpg', colors: ['#0a070c', '#8e1b2d', '#c8c4d4'] },
  { id: 'victorian', name: 'Victorian Parlour', desc: 'Mahogany ferns & brass lamps', img: '/assets/scene-victorian.jpg', colors: ['#16281c', '#9e2f3c', '#c68a2e'] },
  { id: 'gta', name: 'GTA Vice Nights', desc: 'Neon palms, magenta & cyan', img: '/assets/scene-gta.jpg', colors: ['#120726', '#ff2e9f', '#2de2e6'] },
  { id: 'kdrama', name: 'Seoul Dusk', desc: 'Sakura drift & cozy twilight cafe', img: '/assets/scene-kdrama.jpg', colors: ['#25133b', '#ff708d', '#ffc272'] },
  { id: 'vicedusk', name: 'Sunset Coast', desc: 'Coral terrace & ocean palms', img: '/assets/scene-vicedusk.jpg', colors: ['#1b1847', '#ff7b54', '#1b7880'] },
  { id: 'chaiwood', name: 'Botanical Conservatory', desc: 'Forest skylight & warm chai', img: '/assets/scene-chaiwood.jpg', colors: ['#133327', '#286140', '#e07a3f'] },
  { id: 'rdr', name: 'Frontier Camp (RDR)', desc: 'Campfire embers & canyon dusk', img: '/assets/scene-rdr.jpg', colors: ['#1a0d08', '#8a3c1d', '#e8963e'] },
  { id: 'ghibli', name: 'Studio Meadow', desc: 'Clover breeze & pastel clouds', img: '/assets/scene-ghibli.jpg', colors: ['#2b5c43', '#5ca2b5', '#e09128'] },
  { id: 'cyberpunk', name: 'Neon Alley Refuge', desc: 'Rainy Tokyo ramen booth', img: '/assets/scene-cyberpunk.jpg', colors: ['#060b14', '#2de2e6', '#ffa23a'] },
];

export function renderSettingsView({ state, onNavigate }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';
  const theme = state.theme || 'monsoon';
  const fontStyle = state.fontStyle || 'editorial';
  const fontScale = state.fontScale || 'regular';
  const paperGrain = state.paperGrain !== false;
  const soundFx = state.soundFx !== false;
  const examOn = Boolean(state.user?.examSeasonMode);

  section.innerHTML = `
    <h2>${t(lang, 'settingsTitle')}</h2>

    <div class="card stack">
      <h3>Customise your safe space</h3>
      <p class="muted" style="margin:0">Pick a colour mood, typography, and texture that feels like home to you.</p>

      <div class="theme-swatches" id="s-themes">
        ${THEME_OPTIONS.map(
          (th) => `
          <button type="button" class="swatch-btn" data-theme-pick="${th.id}" aria-pressed="${String(theme === th.id)}">
            <img src="${th.img}" alt="" style="width:100%;height:78px;object-fit:cover;border-radius:10px" />
            <span class="swatch-dots">${th.colors.map((c) => `<i style="background:${c}"></i>`).join('')}</span>
            <strong>${th.name}</strong>
            <span class="muted" style="font-size:0.8rem">${th.desc}</span>
          </button>`,
        ).join('')}
      </div>

      <div class="grid-2">
        <div class="field">
          <label for="s-font">Typography style</label>
          <select id="s-font">
            <option value="editorial" ${fontStyle === 'editorial' ? 'selected' : ''}>Editorial Serif + Sans</option>
            <option value="storybook" ${fontStyle === 'storybook' ? 'selected' : ''}>Storybook Serif</option>
            <option value="clean" ${fontStyle === 'clean' ? 'selected' : ''}>Clean Hyperlegible</option>
          </select>
        </div>
        <div class="field">
          <label for="s-scale">Text size</label>
          <select id="s-scale">
            <option value="regular" ${fontScale === 'regular' ? 'selected' : ''}>Comfortable (18px)</option>
            <option value="large" ${fontScale === 'large' ? 'selected' : ''}>Extra large (20px)</option>
          </select>
        </div>
      </div>

      <label class="check-label">
        <input type="checkbox" id="s-grain" ${paperGrain ? 'checked' : ''} />
        <span>Subtle textured paper finish</span>
      </label>

      <label class="check-label">
        <input type="checkbox" id="s-sfx" ${soundFx ? 'checked' : ''} />
        <span>Mood chat sounds &amp; tactile tones</span>
      </label>

      <div class="field">
        <label for="s-lang">Language / भाषा</label>
        <select id="s-lang">
          <option value="en" ${lang === 'en' ? 'selected' : ''}>English</option>
          <option value="hinglish" ${lang === 'hinglish' ? 'selected' : ''}>Hinglish</option>
          <option value="hi" ${lang === 'hi' ? 'selected' : ''}>हिन्दी (Hindi)</option>
        </select>
      </div>

      ${
        state.college?.examStart
          ? `<label class="check-label">
              <input type="checkbox" id="s-exam" ${examOn ? 'checked' : ''} />
              <span>
                <strong>Exam-season mode</strong> (off by default)<br/>
                <span class="muted">Shows short sleep &amp; stress reminders around ${state.college.examStart} – ${state.college.examEnd}.</span>
              </span>
            </label>`
          : ''
      }
    </div>

    <div class="card stack">
      <h3>What your college can and cannot see</h3>
      <ul style="margin:0;padding-left:1.25rem">
        <li>If you entered independently (or even with a college code), your college <strong>never</strong> sees your nickname, chats, self-test scores, journal, or voice affirmations.</li>
        <li>Voice affirmations &amp; mirror camera never leave your device.</li>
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

  section.querySelectorAll('[data-theme-pick]').forEach((btn) => {
    btn.onclick = () => {
      const nextTheme = btn.dataset.themePick;
      playMoodChatSound(nextTheme, 'tap', state.soundFx !== false);
      if (getSleepAudioStatus().isPlaying) {
        startMoodAmbient(nextTheme);
      }
      setState({ theme: nextTheme });
    };
  });

  section.querySelector('#s-sfx').onchange = (e) => {
    setState({ soundFx: e.target.checked });
  };

  section.querySelector('#s-font').onchange = (e) => {
    setState({ fontStyle: e.target.value });
  };

  section.querySelector('#s-scale').onchange = (e) => {
    setState({ fontScale: e.target.value });
  };

  section.querySelector('#s-grain').onchange = (e) => {
    setState({ paperGrain: e.target.checked });
  };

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

  const examCheckbox = section.querySelector('#s-exam');
  if (examCheckbox) {
    examCheckbox.onchange = async (e) => {
      const examSeasonMode = e.target.checked;
      if (state.token) {
        await api.updatePreferences({ examSeasonMode }).catch(() => {});
      }
      setState({
        user: state.user ? { ...state.user, examSeasonMode } : null,
      });
    };
  }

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
