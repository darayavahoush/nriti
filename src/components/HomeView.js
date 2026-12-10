import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState } from '../lib/state.js';
import { startListening, isSpeechRecognitionSupported } from '../lib/voice.js';

const TOPIC_CHIPS = [
  { id: 'studies', label: { en: 'Studies & exams piling up', hi: 'पढ़ाई और परीक्षा', hinglish: 'Padhai aur exams' }, prompt: 'I am overwhelmed with studies and exams.' },
  { id: 'cant-start', label: { en: 'Stuck & can’t start', hi: 'शुरू नहीं हो पा रहा', hinglish: 'Shuru nahi ho raha' }, prompt: "I can't even start my work today." },
  { id: 'loneliness', label: { en: 'Feeling lonely', hi: 'अकेलापन', hinglish: 'Akelapan' }, prompt: 'I feel like I have no one here on campus.' },
  { id: 'anxious', label: { en: 'Scared / heart racing', hi: 'घबराहट', hinglish: 'Ghabrahat' }, prompt: "I'm scared and my heart is racing" },
  { id: 'overthinking', label: { en: 'Thoughts won’t stop spinning', hi: 'विचार रुक नहीं रहे', hinglish: 'Mind overthinking kar raha hai' }, prompt: "My thoughts won't stop spinning and I can't stop worrying." },
  { id: 'hurt', label: { en: 'Someone hurt / shamed me', hi: 'किसी ने बुरा बोला', hinglish: 'Kisi ne hurt kiya' }, prompt: 'People made cruel comments about me and I keep beating myself up.' },
  { id: 'sleep', label: { en: 'Can’t sleep tonight', hi: 'नींद नहीं आ रही', hinglish: 'Neend nahi aa rahi' }, prompt: "I can't sleep, open sleep music." },
];

const TABOO_CARDS = [
  { id: 'consent', label: { en: 'Was that consent?', hi: 'क्या वह सहमति थी?', hinglish: 'Kya woh consent tha?' }, prompt: 'I want to understand consent and boundaries.' },
  { id: 'harassment', label: { en: 'Harassment or blackmail', hi: 'उत्पीड़न या ब्लैकमेल', hinglish: 'Harassment ya blackmail' }, prompt: 'Someone is harassing or pressuring me on campus.' },
  { id: 'sexual-health', label: { en: 'Body & sexual health', hi: 'शरीर और यौन स्वास्थ्य', hinglish: 'Body aur sexual health' }, prompt: 'I have a question about periods, contraception, or sexual health.' },
];

const MOOD_SCENES = {
  monsoon: {
    img: '/assets/scene-monsoon.jpg',
    alt: 'A cozy living room sofa with soft blankets and hot masala chai beside a rainy window',
    kicker: 'Monsoon Verandah · hot chai & soft blankets',
  },
  kdrama: {
    img: '/assets/scene-kdrama.jpg',
    alt: 'A glowing Seoul twilight cafe corner with steaming matcha latte and corndog',
    kicker: 'Seoul Dusk · warm matcha & twilight lights',
  },
  vicedusk: {
    img: '/assets/scene-vicedusk.jpg',
    alt: 'A pastel coral sunset balcony with a wicker lounge chair and ocean palms',
    kicker: 'Vice Sunset · warm breeze & sunset balcony',
  },
  chaiwood: {
    img: '/assets/scene-chaiwood.jpg',
    alt: 'A sunlit teakwood study nook with steaming masala chai and an open diary',
    kicker: 'Chai & Teakwood · sunlit desk & quiet notes',
  },
  midnight: {
    img: '/assets/scene-midnight.jpg',
    alt: 'A candlelit bedroom window nook under a starry crescent moon',
    kicker: 'Candlelight Night · soft quilt & starry sky',
  },
};

export function renderHomeView({ state, onNavigate, onOpenHelp }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';
  const name = state.user?.nickname || 'friend';
  const examOn = Boolean(state.user?.examSeasonMode);
  const scene = MOOD_SCENES[state.theme] || MOOD_SCENES.monsoon;

  section.innerHTML = `
    <p class="editorial-kicker">${scene.kicker}</p>
    <figure class="plate-frame">
      <img src="${scene.img}" alt="${scene.alt}" />
    </figure>
    <h1>${t(lang, 'homeGreeting', name)}</h1>
    <p class="muted" style="text-align:center">${t(lang, 'homeSub')}</p>

    ${
      examOn && state.college?.examStart
        ? `<div class="banner-notice banner-moss">
            <strong>${t(lang, 'examBannerTitle')}</strong>
            <p style="margin:0.25rem 0 0">${t(lang, 'examBannerBody')}</p>
            <p class="muted" style="margin:0.25rem 0 0">${state.college?.name || ''}: ${state.college?.examStart || ''} – ${state.college?.examEnd || ''}</p>
          </div>`
        : ''
    }

    <div class="grid-2" aria-label="Illustrated safe space activities">
      <button type="button" class="photo-tile" id="tile-sleep">
        <img src="/assets/plate-sleep.jpg" alt="Neem branches under a thin crescent moon over rooftops" />
        <div class="photo-tile-body">
          <strong>Sleep music &amp; voice</strong>
          <span class="muted">60 BPM + your own affirmations</span>
        </div>
      </button>

      <button type="button" class="photo-tile" id="tile-jpmr">
        <img src="/assets/plate-jpmr.jpg" alt="Calm resting hands on a cotton shawl beside a ceramic cup" />
        <div class="photo-tile-body">
          <strong>Calm body &amp; racing mind</strong>
          <span class="muted">Guided muscle relax, mirror care &amp; thought steps</span>
        </div>
      </button>

      <button type="button" class="photo-tile" id="tile-help">
        <img src="/assets/plate-help.jpg" alt="A lit doorway open at night" />
        <div class="photo-tile-body">
          <strong>Affordable therapists</strong>
          <span class="muted">Free NGOs &amp; ₹500+ online care</span>
        </div>
      </button>

      <button type="button" class="photo-tile" id="tile-tests">
        <img src="/assets/plate-journal.jpg" alt="An open vintage diary with pressed jasmine petals" />
        <div class="photo-tile-body">
          <strong>Quick mood &amp; self-check</strong>
          <span class="muted">See how heavy things feel + plain guides</span>
        </div>
      </button>
    </div>

    <div class="card stack">
      <h2 style="font-size:1.2rem;margin:0">Talk it through</h2>
      <div class="chips" id="topic-chips" aria-label="Common topics"></div>
      <form id="home-quick-form" class="stack">
        <div class="row">
          <input id="home-quick-input" style="flex:1 1 14rem" aria-label="Write what is on your mind" placeholder="${t(lang, 'talkPlaceholder')}" />
          ${isSpeechRecognitionSupported() ? `<button type="button" id="home-mic">${t(lang, 'micBtn')}</button>` : ''}
        </div>
        <button type="submit" class="primary">${t(lang, 'sendBtn')}</button>
      </form>
    </div>

    <div class="card-honey stack">
      <h2 style="font-size:1.15rem;margin:0">${t(lang, 'tabooTitle')}</h2>
      <div class="chips" id="taboo-chips"></div>
    </div>
  `;

  section.querySelector('#tile-sleep').onclick = () => {
    setState({ learnTab: 'sleep' });
    onNavigate('learn');
  };
  section.querySelector('#tile-jpmr').onclick = () => {
    setState({ learnTab: 'toolkit' });
    onNavigate('learn');
  };
  section.querySelector('#tile-help').onclick = () => onNavigate('help');
  section.querySelector('#tile-tests').onclick = () => {
    setState({ learnTab: 'tests' });
    onNavigate('learn');
  };

  async function launchChatWith(text, topicId = null) {
    let sessionId = state.sessionId;
    if (!sessionId) {
      const started = await api.startChat(topicId).catch(() => ({ sessionId: null }));
      sessionId = started.sessionId;
    }
    const nextMsgs = [...(state.messages || []), { sender: 'user', text }];
    setState({ sessionId, messages: nextMsgs, isTyping: true, currentRoute: 'chat' });
    onNavigate('chat');

    try {
      const minPause = new Promise((r) => setTimeout(r, 420));
      const [res] = await Promise.all([
        api.sendMessage({
          sessionId,
          text,
          topic: topicId,
          history: (state.messages || [])
            .filter((m) => m && typeof m.text === 'string')
            .slice(-14)
            .map((m) => ({ sender: m.sender, text: m.text })),
        }),
        minPause,
      ]);
      setState({
        isTyping: false,
        sessionId: res.sessionId,
        messages: [...nextMsgs, { sender: 'assistant', text: res.reply, riskLevel: res.riskLevel, citedArticles: res.citedArticles, suggestedAction: res.suggestedAction || null }],
        offlineStep: res.offlineStep || null,
        suggestBridgeNote: Boolean(res.suggestBridgeNote),
        gentleWrapUp: Boolean(res.gentleWrapUp),
        dailyNudge: Boolean(res.dailyNudge),
      });
      if (res.openUrgentModal) onOpenHelp(res.reply);
    } catch (err) {
      setState({
        isTyping: false,
        messages: [...nextMsgs, { sender: 'assistant', text: err.message || 'Could not reach the chat service. Get Help and Learn still work offline.' }],
      });
    }
  }

  const chipBox = section.querySelector('#topic-chips');
  for (const chip of TOPIC_CHIPS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = chip.label[lang] || chip.label.en;
    btn.onclick = () => launchChatWith(chip.prompt, chip.id);
    chipBox.append(btn);
  }

  const tabooBox = section.querySelector('#taboo-chips');
  for (const card of TABOO_CARDS) {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = card.label[lang] || card.label.en;
    btn.onclick = () => launchChatWith(card.prompt, card.id);
    tabooBox.append(btn);
  }

  section.querySelector('#home-quick-form').onsubmit = (e) => {
    e.preventDefault();
    const val = section.querySelector('#home-quick-input').value.trim();
    if (!val) return;
    launchChatWith(val, 'general');
  };

  const micBtn = section.querySelector('#home-mic');
  if (micBtn) {
    let stopFn = null;
    micBtn.onclick = () => {
      if (stopFn) {
        stopFn();
        stopFn = null;
        micBtn.textContent = t(lang, 'micBtn');
        return;
      }
      micBtn.textContent = t(lang, 'micListening');
      stopFn = startListening({
        lang,
        onResult: async (transcript) => {
          section.querySelector('#home-quick-input').value = transcript;
          await api.transcribeVoice(transcript).catch(() => {});
        },
        onError: () => {},
        onEnd: () => {
          stopFn = null;
          micBtn.textContent = t(lang, 'micBtn');
        },
      });
    };
  }

  return section;
}
