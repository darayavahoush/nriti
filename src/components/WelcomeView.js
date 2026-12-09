import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState } from '../lib/state.js';

const MOOD_SCENES = {
  monsoon: {
    img: '/assets/scene-monsoon.jpg',
    alt: 'A cozy living room sofa with soft blankets and hot masala chai beside a rainy window',
    kicker: 'Rain outside, warm blanket & hot chai inside',
  },
  kdrama: {
    img: '/assets/scene-kdrama.jpg',
    alt: 'A glowing Seoul twilight cafe corner with steaming matcha latte and corndog',
    kicker: 'Twilight streetlamps, warm matcha & a quiet booth',
  },
  vicedusk: {
    img: '/assets/scene-vicedusk.jpg',
    alt: 'A pastel coral sunset balcony with a wicker lounge chair and ocean palms',
    kicker: 'Pastel sunset breeze & a quiet balcony chair',
  },
  chaiwood: {
    img: '/assets/scene-chaiwood.jpg',
    alt: 'A sunlit teakwood study nook with steaming masala chai and an open diary',
    kicker: 'Afternoon sunbeams, teakwood & hot chai',
  },
  midnight: {
    img: '/assets/scene-midnight.jpg',
    alt: 'A candlelit bedroom window nook under a starry crescent moon',
    kicker: 'Quiet candlelight, soft quilt & starry sky',
  },
};

export function renderWelcomeView({ state, onNavigate }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';
  const scene = MOOD_SCENES[state.theme] || MOOD_SCENES.monsoon;

  section.innerHTML = `
    <p class="editorial-kicker">${scene.kicker}</p>
    <figure class="plate-frame">
      <img src="${scene.img}" alt="${scene.alt}" />
    </figure>
    <h1>${t(lang, 'welcomeTitle')}</h1>
    <div class="journal-flourish" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 19c3-8 8-12 14-14-1 7-5 12-14 14Z"/><path d="M6 19c-1-3-1-6 0-9"/></svg>
    </div>
    <div class="trust-pills" aria-label="Privacy guarantees">
      <span class="trust-pill">Works without a college</span>
      <span class="trust-pill">No streaks</span>
      <span class="trust-pill">18+ only</span>
    </div>
    <div class="banner-notice">
      <p style="margin:0">${t(lang, 'welcomeNotice')}</p>
    </div>

    <div class="card stack">
      <div class="field">
        <label for="w-lang">Language / भाषा</label>
        <select id="w-lang">
          <option value="en" ${lang === 'en' ? 'selected' : ''}>English</option>
          <option value="hinglish" ${lang === 'hinglish' ? 'selected' : ''}>Hinglish</option>
          <option value="hi" ${lang === 'hi' ? 'selected' : ''}>हिन्दी (Hindi)</option>
        </select>
      </div>
      <div class="field">
        <label for="w-nick">${t(lang, 'nicknameLabel')}</label>
        <input id="w-nick" autocomplete="off" placeholder="${t(lang, 'nicknamePlaceholder')}" />
      </div>
      <div class="field">
        <label for="w-code">College code (optional — leave blank to stay independent)</label>
        <input id="w-code" autocomplete="off" placeholder="Optional: PILOT01, PILOT02, or DEMO18" />
      </div>
      <label class="check-label">
        <input type="checkbox" id="w-age" />
        <span>${t(lang, 'ageConsentLabel')}</span>
      </label>
      <button type="button" class="primary" id="w-enter">Enter safe space</button>
      <p id="w-err" class="error-text" role="alert" style="margin:0"></p>
    </div>

    <div class="grid-2">
      <button type="button" class="tile-btn sage" id="w-offline-help">
        <strong>Free &amp; affordable therapists</strong>
        <span class="muted">No sign-in or college needed</span>
      </button>
      <button type="button" class="tile-btn honey" id="w-offline-learn">
        <strong>Calm toolkit &amp; breathing</strong>
        <span class="muted">No AI · works offline</span>
      </button>
    </div>
    <p class="muted" style="text-align:center">
      <button type="button" id="w-admin" style="min-height:48px;border:none;background:transparent;box-shadow:none;text-decoration:underline">${t(lang, 'dashboardOpenBtn')}</button>
    </p>
  `;

  section.querySelector('#w-lang').onchange = (e) => {
    setState({ language: e.target.value });
  };

  section.querySelector('#w-offline-help').onclick = () => onNavigate('help');
  section.querySelector('#w-offline-learn').onclick = () => onNavigate('learn');
  section.querySelector('#w-admin').onclick = () => onNavigate('dashboard');

  section.querySelector('#w-enter').onclick = async () => {
    const code = section.querySelector('#w-code').value.trim() || 'INDEPENDENT';
    const nickname = section.querySelector('#w-nick').value.trim();
    const checked = section.querySelector('#w-age').checked;
    const errEl = section.querySelector('#w-err');

    if (!checked) {
      errEl.textContent = 'Please tick the 18+ consent box to enter.';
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
