import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState } from '../lib/state.js';
import { startListening, isSpeechRecognitionSupported } from '../lib/voice.js';
import { getStickerArt } from '../lib/stickers.js';
import { AMBIENT_MODES, startSleepMusic, stopSleepMusic, getSleepAudioStatus } from '../lib/sleepAudio.js';
import { downloadLockScreenCard, REAL_HUMAN_PINGS } from '../lib/lockCard.js';

const MOOD_ROOMS = {
  monsoon: {
    img: '/assets/scene-monsoon.jpg',
    label: 'Monsoon Verandah',
    cue: 'Rain on tiles · Warm chai nearby',
  },
  kdrama: {
    img: '/assets/scene-kdrama.jpg',
    label: 'Seoul Twilight',
    cue: 'Matcha glow · Dusk cafe lights',
  },
  vicedusk: {
    img: '/assets/scene-vicedusk.jpg',
    label: 'Vice Coastal Dusk',
    cue: 'Warm sea breeze · Sunset balcony',
  },
  chaiwood: {
    img: '/assets/scene-chaiwood.jpg',
    label: 'Botanical Conservatory',
    cue: 'Forest skylight · Sunlit desk',
  },
  midnight: {
    img: '/assets/scene-midnight.jpg',
    label: 'Candlelight Night',
    cue: 'Velvet stars · Quiet embers',
  },
};

const QUICK_FEELINGS = [
  { id: 'anxious', label: 'Heart racing / scared', prompt: "I'm scared and my heart is racing" },
  { id: 'hurt', label: 'Someone hurt / shamed me', prompt: 'People made cruel comments about me and I feel awful' },
  { id: 'overthinking', label: 'Thoughts spinning', prompt: "My thoughts won't stop spinning" },
  { id: 'angry', label: 'About to snap', prompt: "I'm angry and about to say something I regret" },
  { id: 'sleep', label: "Can't sleep", prompt: "I can't sleep, open sleep music" },
  { id: 'stuck', label: "Stuck & can't start", prompt: "I can't start my work today" },
];

const LEFT_STICKERS = [
  { id: 'plant', title: 'Untangle thoughts', action: 'journal' },
  { id: 'mug', title: '1-min breathe', action: 'breathe' },
  { id: 'cushion', title: 'Relax muscles', action: 'relax' },
];

const RIGHT_STICKERS = [
  { id: 'mirror', title: 'Mirror & kindness', action: 'mirror' },
  { id: 'radio', title: 'Sleep & voice', action: 'sleep' },
  { id: 'door', title: 'Real therapists', action: 'help' },
];

const BOTTOM_STICKERS = [
  { id: 'window', title: 'Sounds & room', action: 'scenery' },
  { id: 'postcard', title: '2-min check-in', action: 'checkin' },
];

export function renderHomeView({ state, onNavigate, onOpenHelp }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';
  const theme = state.theme || 'monsoon';
  const name = state.user?.nickname || 'friend';
  const examOn = Boolean(state.user?.examSeasonMode);
  const room = MOOD_ROOMS[theme] || MOOD_ROOMS.monsoon;
  const audioStatus = getSleepAudioStatus();

  const buildStickerBtn = (item) => {
    const art = getStickerArt(item.id, theme);
    return `
      <button type="button" class="sticker-btn" data-sticker="${item.action}" aria-label="${item.title} (${art.sub})">
        <span class="sticker-art">${art.svg}</span>
        <span class="sticker-title">${item.title}</span>
        <span class="sticker-sub">${art.sub}</span>
      </button>
    `;
  };

  section.innerHTML = `
    <div class="room-stage" aria-label="Interactive ${room.label} safe space">
      <div class="room-scenery-bg" style="background-image:url('${room.img}')"></div>
      <div class="room-scenery-scrim"></div>

      <div class="room-hud">
        <span class="room-kicker-pill">${room.label} · ${room.cue}</span>
        <button type="button" class="room-kicker-pill" id="room-sound-toggle" aria-pressed="${String(audioStatus.playing)}">
          ${audioStatus.playing ? 'Sound: On (tap to mute)' : 'Play calm room sound'}
        </button>
      </div>

      ${
        examOn && state.college?.examStart
          ? `<div class="banner-notice banner-moss" style="position:relative;z-index:2">
              <strong>${t(lang, 'examBannerTitle')}</strong>
              <span class="muted"> (${state.college?.name || ''}: ${state.college?.examStart || ''} – ${state.college?.examEnd || ''})</span>
            </div>`
          : ''
      }

      <div class="room-board">
        <div class="room-wing" aria-label="Left room stickers">
          ${LEFT_STICKERS.map(buildStickerBtn).join('')}
        </div>

        <div class="talk-dock" aria-label="Talk directly to Nriti AI">
          <div class="between">
            <h1>Hey ${escapeHtml(name)}, what’s up?</h1>
            <span class="badge">AI · No BS</span>
          </div>
          <p class="muted" style="margin:0">Tap what fits right now or say it plain—I’ll guide you straight to what helps.</p>

          <div class="talk-dock-pills" id="room-quick-pills">
            ${QUICK_FEELINGS.map(
              (f) => `<button type="button" data-qprompt="${escapeHtml(f.prompt)}" data-qtopic="${f.id}">${f.label}</button>`,
            ).join('')}
          </div>

          <form id="home-quick-form" class="stack" style="gap:0.55rem">
            <div class="row">
              <input id="home-quick-input" style="flex:1 1 12rem" aria-label="Type what is going on" placeholder="Tell me what happened in a line..." />
              ${isSpeechRecognitionSupported() ? `<button type="button" id="home-mic">${t(lang, 'micBtn')}</button>` : ''}
            </div>
            <button type="submit" class="primary">Talk now →</button>
          </form>
        </div>

        <div class="room-wing" aria-label="Right room stickers">
          ${RIGHT_STICKERS.map(buildStickerBtn).join('')}
        </div>
      </div>

      <div class="room-bottom-bar" aria-label="Room window and check-in stickers">
        ${BOTTOM_STICKERS.map(buildStickerBtn).join('')}
      </div>
    </div>

    <div id="room-drawer" class="card-double stack" hidden></div>

    <div class="card-sage stack">
      <div class="between">
        <strong>Step outside the screen when you’re ready</strong>
        <span class="badge badge-ochre">No-addiction tools</span>
      </div>
      <div class="row">
        <button type="button" id="btn-pocket-card">Save pocket calm card (PNG)</button>
        <button type="button" id="btn-human-ping">Text a real friend / family (1-tap draft)</button>
      </div>
      <div id="human-ping-box" class="stack" hidden style="gap:0.45rem">
        <div class="row">
          ${REAL_HUMAN_PINGS.map(
            (p, i) => `<button type="button" class="ghost" data-ping="${i}">${p.label}</button>`,
          ).join('')}
        </div>
        <p id="ping-status" class="muted" role="status" style="margin:0"></p>
      </div>
    </div>
  `;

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
      const minPause = new Promise((r) => setTimeout(r, 320));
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
        messages: [
          ...nextMsgs,
          {
            sender: 'assistant',
            text: res.reply,
            riskLevel: res.riskLevel,
            mythMood: res.mythMood || null,
            citedArticles: res.citedArticles,
            suggestedAction: res.suggestedAction || null,
          },
        ],
        offlineStep: res.offlineStep || null,
        suggestBridgeNote: Boolean(res.suggestBridgeNote),
        gentleWrapUp: Boolean(res.gentleWrapUp),
        dailyNudge: Boolean(res.dailyNudge),
      });
      if (res.openUrgentModal) onOpenHelp(res.reply);
    } catch (err) {
      setState({
        isTyping: false,
        messages: [
          ...nextMsgs,
          { sender: 'assistant', text: err.message || 'Chat unreachable offline. Use any sticker above—they work offline.' },
        ],
      });
    }
  }

  // Handle all 8 room stickers cleanly
  const drawer = section.querySelector('#room-drawer');
  section.querySelectorAll('[data-sticker]').forEach((btn) => {
    btn.onclick = () => {
      const act = btn.dataset.sticker;
      if (act === 'breathe') {
        setState({ learnTab: 'toolkit', therapyTool: 'cyclic_sigh' });
        onNavigate('learn');
      } else if (act === 'sleep') {
        setState({ learnTab: 'sleep' });
        onNavigate('learn');
      } else if (act === 'journal') {
        setState({ learnTab: 'toolkit', therapyTool: 'abc' });
        onNavigate('learn');
      } else if (act === 'mirror') {
        setState({ learnTab: 'toolkit', therapyTool: 'self_compassion' });
        onNavigate('learn');
      } else if (act === 'relax') {
        setState({ learnTab: 'toolkit', therapyTool: 'jpmr' });
        onNavigate('learn');
      } else if (act === 'checkin') {
        setState({ learnTab: 'tests' });
        onNavigate('learn');
      } else if (act === 'help') {
        onNavigate('help');
      } else if (act === 'scenery') {
        openSceneryDrawer();
      }
    };
  });

  function openSceneryDrawer() {
    drawer.hidden = false;
    drawer.innerHTML = `
      <div class="between">
        <h3>Change room scenery &amp; ambient sound</h3>
        <button type="button" class="ghost" id="drawer-close">Close</button>
      </div>
      <div class="row">
        ${Object.entries(MOOD_ROOMS)
          .map(
            ([id, meta]) =>
              `<button type="button" class="${theme === id ? 'primary' : ''}" data-pick-theme="${id}">${meta.label}</button>`,
          )
          .join('')}
      </div>
      <div class="row">
        ${AMBIENT_MODES.map(
          (m) => `<button type="button" class="ghost" data-pick-sound="${m.id}">${m.label}</button>`,
        ).join('')}
      </div>
    `;
    drawer.querySelector('#drawer-close').onclick = () => {
      drawer.hidden = true;
    };
    drawer.querySelectorAll('[data-pick-theme]').forEach((b) => {
      b.onclick = () => setState({ theme: b.dataset.pickTheme });
    });
    drawer.querySelectorAll('[data-pick-sound]').forEach((b) => {
      b.onclick = () => {
        startSleepMusic(b.dataset.pickSound);
        setState({ theme });
      };
    });
    drawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  // Room sound quick toggle
  section.querySelector('#room-sound-toggle').onclick = () => {
    const st = getSleepAudioStatus();
    if (st.playing) {
      stopSleepMusic();
    } else {
      const defaultSound = theme === 'monsoon' ? 'rain' : theme === 'vicedusk' ? 'ocean' : 'warm_drone';
      startSleepMusic(defaultSound);
    }
    setState({ theme });
  };

  // Central Talk-to-AI quick pills & form
  section.querySelectorAll('[data-qprompt]').forEach((b) => {
    b.onclick = () => launchChatWith(b.dataset.qprompt, b.dataset.qtopic);
  });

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

  // Anti-addiction offline pocket card & human check-in ping
  section.querySelector('#btn-pocket-card').onclick = () => {
    downloadLockScreenCard({ theme });
  };

  const pingBox = section.querySelector('#human-ping-box');
  section.querySelector('#btn-human-ping').onclick = () => {
    pingBox.hidden = !pingBox.hidden;
  };
  section.querySelectorAll('[data-ping]').forEach((btn) => {
    btn.onclick = async () => {
      const item = REAL_HUMAN_PINGS[Number(btn.dataset.ping)];
      if (!item) return;
      await navigator.clipboard?.writeText(item.text).catch(() => {});
      section.querySelector('#ping-status').textContent = `Copied: "${item.text}" — paste to WhatsApp and close Nriti!`;
    };
  });

  return section;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
