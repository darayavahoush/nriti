import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState } from '../lib/state.js';
import { startListening, isSpeechRecognitionSupported } from '../lib/voice.js';
import { getStickerArt } from '../lib/stickers.js';
import { AMBIENT_MODES, startSleepMusic, startMoodAmbient, stopSleepMusic, getSleepAudioStatus } from '../lib/sleepAudio.js';
import { downloadLockScreenCard, REAL_HUMAN_PINGS } from '../lib/lockCard.js';
import { playMoodChatSound } from '../lib/soundFx.js';
import { decorateWithOrnaments } from '../lib/themeOrnaments.js';

const MOOD_ROOMS = {
  monsoon: { img: '/assets/scene-monsoon.jpg', label: 'Monsoon Verandah' },
  midnight: { img: '/assets/scene-midnight.jpg', label: 'Starry Night' },
  fantasy: { img: '/assets/scene-fantasy.jpg', label: 'Fantasy Romance' },
  goth: { img: '/assets/scene-goth.jpg', label: 'Velvet Goth' },
  victorian: { img: '/assets/scene-victorian.jpg', label: 'Victorian Parlour' },
  gta: { img: '/assets/scene-gta.jpg', label: 'GTA Vice Nights' },
  kdrama: { img: '/assets/scene-kdrama.jpg', label: 'Seoul Twilight' },
  vicedusk: { img: '/assets/scene-vicedusk.jpg', label: 'Sunset Coast' },
  chaiwood: { img: '/assets/scene-chaiwood.jpg', label: 'Botanical Conservatory' },
  rdr: { img: '/assets/scene-rdr.jpg', label: 'Frontier Camp' },
  ghibli: { img: '/assets/scene-ghibli.jpg', label: 'Studio Meadow' },
  cyberpunk: { img: '/assets/scene-cyberpunk.jpg', label: 'Neon Ramen Refuge' },
};

const QUICK_FEELINGS = [
  { id: 'anxious', label: 'Heart racing', prompt: "I'm scared and my heart is racing" },
  { id: 'hurt', label: 'Feeling hurt', prompt: 'People made cruel comments about me and I feel awful' },
  { id: 'overthinking', label: 'Overthinking', prompt: "My thoughts won't stop spinning" },
  { id: 'angry', label: 'About to snap', prompt: "I'm angry and about to say something I regret" },
  { id: 'sleep', label: "Can't sleep", prompt: "I can't sleep, open sleep music" },
  { id: 'stuck', label: 'Stuck & heavy', prompt: "I can't start my work today" },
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
  { id: 'window', title: 'Sounds & scenery', action: 'scenery' },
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
      <div class="sticker-wrap">
        <button
          type="button"
          class="sticker-btn"
          data-sticker="${item.action}"
          data-sticker-title="${escapeHtml(item.title)}"
          data-sticker-sub="${escapeHtml(art.sub)}"
          aria-label="${escapeHtml(item.title)} — ${escapeHtml(art.sub)}"
        >
          <span class="sticker-art">${art.svg}</span>
        </button>
      </div>
    `;
  };

  section.innerHTML = `
    <div class="room-stage" aria-label="Interactive ${room.label} safe space">
      <div class="room-scenery-bg" style="background-image:url('${room.img}')"></div>
      <div class="room-scenery-scrim"></div>

      <div class="room-hud">
        <span class="room-kicker-pill">${room.label} · Tap or hold any sticker</span>
        <button type="button" class="room-kicker-pill" id="room-sound-toggle" aria-pressed="${String(audioStatus.isPlaying)}">
          ${audioStatus.isPlaying ? 'Sound: On (switch/off)' : `Play ${room.label} sound`}
        </button>
      </div>

      ${
        examOn && state.college?.examStart
          ? `<div class="banner-notice banner-moss" style="position:relative;z-index:2">
              <strong>${t(lang, 'examBannerTitle')}</strong>
            </div>`
          : ''
      }

      <div id="sticker-popover" class="sticker-popover" hidden role="status">
        <div>
          <strong id="pop-title"></strong>
          <span class="muted" id="pop-sub" style="display:block;font-size:0.86rem"></span>
        </div>
        <div class="row" style="gap:0.4rem">
          <button type="button" class="primary" id="pop-open" style="min-height:48px;padding:0.4rem 1rem">Open →</button>
          <button type="button" class="ghost" id="pop-close" aria-label="Close sticker preview" style="min-height:48px;min-width:48px;padding:0.4rem 0.7rem">✕</button>
        </div>
      </div>

      <div class="room-board">
        <div class="room-wing" aria-label="Left room stickers">
          ${LEFT_STICKERS.map(buildStickerBtn).join('')}
        </div>

        <div class="talk-dock" aria-label="Talk directly to Nriti AI">
          <div class="between">
            <h1>Hey ${escapeHtml(name)}, what’s up?</h1>
            <span class="badge">AI</span>
          </div>

          <div class="talk-dock-pills" id="room-quick-pills">
            ${QUICK_FEELINGS.map(
              (f) => `<button type="button" data-qprompt="${escapeHtml(f.prompt)}" data-qtopic="${f.id}">${f.label}</button>`,
            ).join('')}
          </div>

          <form id="home-quick-form" class="stack" style="gap:0.55rem">
            <div class="row">
              <input id="home-quick-input" style="flex:1 1 12rem" aria-label="Type what is going on" placeholder="Tell me in one line..." />
              ${isSpeechRecognitionSupported() ? `<button type="button" id="home-mic">${t(lang, 'micBtn')}</button>` : ''}
            </div>
            <button type="submit" class="primary">Talk →</button>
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
        <strong>Step outside the screen</strong>
        <span class="badge badge-ochre">No-addiction</span>
      </div>
        <div class="row">
          <button type="button" id="btn-focus-games">🎮 60-sec Brain Spark Games (Exam freeze)</button>
          <button type="button" id="btn-pocket-card">Save calm wallpaper (PNG)</button>
          <button type="button" id="btn-human-ping">Text a friend (1-tap copy)</button>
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

  function runStickerAction(act) {
    playMoodChatSound(theme, 'tap', state.soundFx !== false);
    if (act === 'breathe') {
      setState({ learnTab: 'toolkit', therapyTool: 'cyclic_sigh', focusTarget: 'th-detail' });
      onNavigate('learn');
    } else if (act === 'sleep') {
      setState({ learnTab: 'sleep', focusTarget: 'sleep-card' });
      onNavigate('learn');
    } else if (act === 'journal') {
      setState({ learnTab: 'paper', paperPromptId: 'whole_circles', focusTarget: 'whole-circles-stage' });
      onNavigate('learn');
    } else if (act === 'mirror') {
      setState({ learnTab: 'toolkit', focusTarget: 'mirror-card' });
      onNavigate('learn');
    } else if (act === 'relax') {
      setState({ learnTab: 'toolkit', therapyTool: 'jpmr', focusTarget: 'th-detail' });
      onNavigate('learn');
    } else if (act === 'checkin') {
      setState({ learnTab: 'tests' });
      onNavigate('learn');
    } else if (act === 'help') {
      onNavigate('help');
    } else if (act === 'scenery') {
      openSceneryDrawer();
    }
  }

  const popover = section.querySelector('#sticker-popover');
  const popTitle = section.querySelector('#pop-title');
  const popSub = section.querySelector('#pop-sub');
  const popOpen = section.querySelector('#pop-open');
  let popAction = null;

  function showPopoverFor(btn) {
    popAction = btn.dataset.sticker;
    popTitle.textContent = btn.dataset.stickerTitle || '';
    popSub.textContent = btn.dataset.stickerSub || '';
    popover.hidden = false;
  }

  popOpen.onclick = () => {
    if (popAction) runStickerAction(popAction);
  };
  const popClose = section.querySelector('#pop-close');
  if (popClose) {
    popClose.onclick = () => {
      popover.hidden = true;
    };
  }

  // Pure sticker interaction: quick tap runs directly; hover/focus/long-press (~420ms) peeks the aesthetic tooltip!
  section.querySelectorAll('[data-sticker]').forEach((btn) => {
    let holdTimer = null;
    let didHold = false;

    btn.addEventListener('pointerenter', (e) => {
      if (e.pointerType === 'mouse') showPopoverFor(btn);
    });
    btn.addEventListener('focus', () => showPopoverFor(btn));

    btn.addEventListener('pointerdown', (e) => {
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      didHold = false;
      clearTimeout(holdTimer);
      holdTimer = setTimeout(() => {
        didHold = true;
        showPopoverFor(btn);
      }, 420);
    });

    const cancelHold = () => clearTimeout(holdTimer);
    btn.addEventListener('pointerup', cancelHold);
    btn.addEventListener('pointercancel', cancelHold);
    btn.addEventListener('pointerleave', cancelHold);

    btn.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      didHold = true;
      showPopoverFor(btn);
    });

    btn.onclick = (e) => {
      if (didHold) {
        e.preventDefault();
        didHold = false;
        return;
      }
      runStickerAction(btn.dataset.sticker);
    };
  });

  async function launchChatWith(text, topicId = null) {
    playMoodChatSound(theme, 'send', state.soundFx !== false);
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
      playMoodChatSound(theme, 'receive', state.soundFx !== false);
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
            suggestedReplies: res.suggestedReplies || [],
          },
        ],
        offlineStep: res.offlineStep || null,
        suggestBridgeNote: Boolean(res.suggestBridgeNote),
        gentleWrapUp: Boolean(res.gentleWrapUp),
        dailyNudge: Boolean(res.dailyNudge),
      });
      if (res.openUrgentModal) onOpenHelp(res.reply);
    } catch (err) {
      const isPanic = /\b(panic|breathe|breathing|scared|heart\s*racing)\b/i.test(text);
      setState({
        isTyping: false,
        messages: [
          ...nextMsgs,
          {
            sender: 'assistant',
            text: isPanic
              ? 'You look offline right now—start this 1-minute breathing reset immediately, or call Tele-MANAS 14416 / 112.'
              : 'Chat is unreachable offline right now. You are never trapped: call Tele-MANAS 14416 or 112 anytime, or tap a sticker / breathing reset below.',
            suggestedAction: isPanic ? { type: 'cyclic_sigh', autoStart: true } : { type: 'offline_help', autoStart: false },
          },
        ],
      });
    }
  }

  const drawer = section.querySelector('#room-drawer');
  function openSceneryDrawer() {
    drawer.hidden = false;
    drawer.innerHTML = `
      <div class="between">
        <h3>Switch room scenery &amp; sound</h3>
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
      b.onclick = () => {
        const nextTheme = b.dataset.pickTheme;
        playMoodChatSound(nextTheme, 'tap', state.soundFx !== false);
        if (getSleepAudioStatus().isPlaying) {
          startMoodAmbient(nextTheme);
        }
        setState({ theme: nextTheme });
      };
    });
    drawer.querySelectorAll('[data-pick-sound]').forEach((b) => {
      b.onclick = () => {
        startSleepMusic({ mode: b.dataset.pickSound });
        setState({ theme });
      };
    });
    drawer.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  section.querySelector('#room-sound-toggle').onclick = () => {
    const st = getSleepAudioStatus();
    if (st.isPlaying) {
      stopSleepMusic();
    } else {
      startMoodAmbient(theme);
    }
    setState({ theme });
  };

  decorateWithOrnaments(section.querySelector('.talk-dock'), theme);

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

  section.querySelector('#btn-focus-games').onclick = () => {
    setState({ learnTab: 'games', focusTarget: 'games-stage' });
    onNavigate('learn');
  };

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
      section.querySelector('#ping-status').textContent = `Copied: "${item.text}" — paste & close Nriti!`;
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
