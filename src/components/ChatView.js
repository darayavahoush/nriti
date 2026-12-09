import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState } from '../lib/state.js';
import { startListening, speakReply, isSpeechRecognitionSupported } from '../lib/voice.js';

const STARTERS = [
  'im scared and anxious',
  "Let's try the ABC CBT technique",
  'I need JPMR muscle relaxation',
  "I can't sleep, open sleep music",
];

const MOOD_AVATARS = {
  monsoon: '/assets/scene-monsoon.jpg',
  kdrama: '/assets/scene-kdrama.jpg',
  vicedusk: '/assets/scene-vicedusk.jpg',
  chaiwood: '/assets/scene-chaiwood.jpg',
  midnight: '/assets/scene-midnight.jpg',
};

export function renderChatView({ state, onNavigate, onOpenHelp }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';
  const msgs = state.messages || [];
  const isTyping = Boolean(state.isTyping);
  const avatarImg = MOOD_AVATARS[state.theme] || '/assets/scene-monsoon.jpg';
  let inlineTimer = null;

  section.innerHTML = `
    <div class="chat-header-strip">
      <div class="chat-avatar-wrap">
        <img class="chat-avatar" src="${avatarImg}" alt="" />
        <div>
          <h2 style="text-align:left;margin:0">${t(lang, 'talkTitle')}</h2>
          <span class="muted"><span class="status-dot" aria-hidden="true"></span>Nriti · AI listener (not a therapist)</span>
        </div>
      </div>
      ${
        msgs.length > 0
          ? `<button type="button" class="ghost" id="btn-delete-chat" style="min-height:48px;font-size:0.86rem">${t(lang, 'deleteChatBtn')}</button>`
          : ''
      }
    </div>

    ${state.gentleWrapUp ? `<div class="banner-notice">${t(lang, 'wrapUpBanner')}</div>` : ''}
    ${state.dailyNudge ? `<div class="banner-notice banner-moss">${t(lang, 'dailyNudgeBanner')}</div>` : ''}

    <div id="chat-log" class="chat-log" aria-live="polite"></div>

    ${
      msgs.length === 0 && !isTyping
        ? `<div class="chips" id="chat-starters" aria-label="Quick conversation starters"></div>`
        : ''
    }

    <form id="chat-form" class="composer-card stack">
      <div class="row">
        <input id="chat-input" style="flex:1 1 14rem" aria-label="Your message" placeholder="${t(lang, 'talkPlaceholder')}" autocomplete="off" ${isTyping ? 'disabled' : ''} />
        ${isSpeechRecognitionSupported() ? `<button type="button" id="chat-mic" ${isTyping ? 'disabled' : ''}>${t(lang, 'micBtn')}</button>` : ''}
      </div>
      <div class="row">
        <button type="submit" class="primary" style="flex:1" ${isTyping ? 'disabled aria-busy="true"' : ''}>${isTyping ? 'Writing…' : t(lang, 'sendBtn')}</button>
        ${
          msgs.some((m) => m.sender === 'assistant')
            ? `<button type="button" class="ghost" id="chat-speak-last">${t(lang, 'readReplyBtn')}</button>`
            : ''
        }
      </div>
    </form>

    ${
      state.suggestBridgeNote
        ? `<div class="banner-notice banner-moss stack" style="gap:0.5rem">
            <strong>Would you like a Therapist / Counsellor Session Report?</strong>
            <p style="margin:0">Because this has been weighing heavily on you, Nriti can prepare a structured summary (themes, your self-check scores, and ABC reflections) so you don’t have to explain everything from zero in therapy.</p>
            <div><button type="button" class="primary" id="btn-open-report-banner">Prepare Session Report</button></div>
          </div>`
        : ''
    }

    ${
      state.offlineStep
        ? `<div class="card-double stack">
            <div class="between">
              <strong>One small offline step</strong>
              <span class="badge">After chatting</span>
            </div>
            <p style="margin:0">${state.offlineStep}</p>
            <div>
              <button type="button" id="btn-offline-done">${t(lang, 'offlineStepDone')}</button>
            </div>
            <div class="stack" style="gap:0.45rem;padding-top:0.4rem;border-top:1px dashed var(--hairline-strong)">
              <span class="muted">${t(lang, 'feelingPrompt')}</span>
              <div class="chips" style="justify-content:flex-start">
                <button type="button" data-feeling="better">${t(lang, 'feelingBetter')}</button>
                <button type="button" data-feeling="same">${t(lang, 'feelingSame')}</button>
                <button type="button" data-feeling="worse">${t(lang, 'feelingWorse')}</button>
              </div>
            </div>
            <p id="wrap-feedback" class="muted" role="status" style="margin:0"></p>
          </div>`
        : ''
    }

    <div class="row">
      <button type="button" class="ghost" id="btn-bridge">Prepare Therapist Session Report</button>
      <button type="button" class="ghost" id="btn-sayit">${t(lang, 'sayItBtn')}</button>
    </div>

    <div id="bridge-box" class="card stack" hidden>
      <h3>Therapist / Counsellor Session Report</h3>
      <p class="muted" style="margin:0">Edit anything you want before copying or downloading. Nothing is ever sent without you.</p>
      <textarea id="bridge-text" rows="10" aria-label="Therapist session report text"></textarea>
      <div class="row">
        <button type="button" class="primary" id="bridge-copy">Copy report</button>
        <button type="button" id="bridge-download">Download .txt</button>
        <button type="button" class="ghost" id="bridge-close">Hide</button>
      </div>
      <p id="bridge-status" class="muted" role="status" style="margin:0"></p>
    </div>

    <div id="sayit-box" class="card stack" hidden>
      <h3>Say it for me</h3>
      <p class="muted">Draft a clear message in your own time. Nothing is ever sent without you copying and sending it yourself.</p>
      <div class="field">
        <label for="sayit-to">Who is it for?</label>
        <select id="sayit-to">
          <option value="parent">Parent / Family</option>
          <option value="friend">Friend / Roommate</option>
          <option value="partner">Partner</option>
          <option value="committee">College Harassment Committee (ICC)</option>
        </select>
      </div>
      <div class="field">
        <label for="sayit-ctx">Short context (optional)</label>
        <input id="sayit-ctx" placeholder="e.g. exam stress, feeling unsafe, needing space" />
      </div>
      <button type="button" class="primary" id="sayit-gen">Draft message</button>
      <textarea id="sayit-out" aria-label="Drafted message" hidden></textarea>
      <div class="row">
        <button type="button" id="sayit-copy" hidden>Copy draft</button>
        <button type="button" class="ghost" id="sayit-close">Hide</button>
      </div>
      <p id="sayit-status" class="muted" role="status" style="margin:0"></p>
    </div>
  `;

  const logEl = section.querySelector('#chat-log');
  if (msgs.length === 0 && !isTyping) {
    const empty = document.createElement('div');
    empty.className = 'msg';
    empty.textContent =
      "Welcome in. Sit a while—this is a quiet, private journal space. Write in English, Hindi, or Hinglish, or tap a prompt below.";
    logEl.append(empty);
  } else {
    msgs.forEach((m, idx) => {
      const bubble = document.createElement('div');
      bubble.className = `msg${m.sender === 'user' ? ' me' : ''}${m.riskLevel === 'urgent' ? ' urgent-msg' : ''}`;
      bubble.textContent = m.text;
      if (m.citedArticles && m.citedArticles.length > 0) {
        const cite = document.createElement('div');
        cite.className = 'msg-cite';
        cite.textContent = `Reviewed source: ${m.citedArticles[0].title} (${m.citedArticles[0].reviewerName}, ${m.citedArticles[0].reviewedAt})`;
        bubble.append(cite);
      }
      logEl.append(bubble);

      if (m.sender === 'assistant' && m.suggestedAction) {
        const isLatest = idx === msgs.length - 1 && !isTyping;
        logEl.append(buildActionCard(m.suggestedAction, isLatest));
      }
    });
  }

  function buildActionCard(action, isLatest) {
    const card = document.createElement('div');
    card.className = 'inline-calm-card';

    if (action.type === 'breathe') {
      if (!isLatest) {
        card.innerHTML = `
          <div class="between">
            <strong>Calm breathing &amp; affordable support</strong>
            <div class="row">
              <button type="button" class="ghost" id="go-learn-old">Open Breathing →</button>
              <button type="button" class="ghost" id="go-help-old">Affordable therapists →</button>
            </div>
          </div>
        `;
        card.querySelector('#go-learn-old').onclick = () => {
          setState({ learnTab: 'toolkit' });
          onNavigate('learn');
        };
        card.querySelector('#go-help-old').onclick = () => onNavigate('help');
        return card;
      }

      card.innerHTML = `
        <div class="between">
          <strong>A quiet breath right here</strong>
          <span class="badge">1 minute</span>
        </div>
        <div class="inline-orb" id="inline-orb" aria-live="polite">Breathe in</div>
        <div class="row" style="justify-content:center">
          <button type="button" id="inline-orb-toggle">Pause</button>
          <button type="button" class="ghost" id="inline-go-learn">Open JPMR &amp; Toolkit →</button>
          <button type="button" class="ghost" id="inline-go-help">Free &amp; ₹500+ therapists →</button>
        </div>
      `;

      const orb = card.querySelector('#inline-orb');
      const toggleBtn = card.querySelector('#inline-orb-toggle');
      let step = 0;
      let running = true;

      const tick = () => {
        if (!running) return;
        if (step >= 15) {
          clearInterval(inlineTimer);
          running = false;
          orb.textContent = 'Well done';
          orb.style.transform = '';
          toggleBtn.textContent = 'Breathe again';
          return;
        }
        const inhale = step++ % 2 === 0;
        orb.textContent = inhale ? 'Breathe in' : 'Breathe out';
        orb.style.transform = `scale(${inhale ? 1.15 : 0.86})`;
      };

      setTimeout(tick, 60);
      inlineTimer = setInterval(tick, 4000);

      toggleBtn.onclick = () => {
        if (running) {
          running = false;
          clearInterval(inlineTimer);
          orb.textContent = 'Paused';
          orb.style.transform = '';
          toggleBtn.textContent = 'Resume';
        } else {
          if (step >= 15) step = 0;
          running = true;
          toggleBtn.textContent = 'Pause';
          tick();
          inlineTimer = setInterval(tick, 4000);
        }
      };

      card.querySelector('#inline-go-learn').onclick = () => {
        clearInterval(inlineTimer);
        setState({ learnTab: 'toolkit' });
        onNavigate('learn');
      };
      card.querySelector('#inline-go-help').onclick = () => {
        clearInterval(inlineTimer);
        onNavigate('help');
      };
      return card;
    }

    if (action.type === 'jpmr') {
      card.innerHTML = `
        <div class="between">
          <strong>JPMR — Progressive Muscle Relaxation</strong>
          <span class="badge">Body calm</span>
        </div>
        <p style="margin:0">Curl your shoulders up toward your ears and clench your fists gently for 5 seconds while breathing in… then drop them completely for 12 seconds.</p>
        <div class="row">
          <button type="button" class="primary" id="act-open-jpmr">Open full guided JPMR timer →</button>
        </div>
      `;
      card.querySelector('#act-open-jpmr').onclick = () => {
        setState({ learnTab: 'toolkit' });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'abc') {
      card.innerHTML = `
        <strong>ABC Thought Helper (CBT)</strong>
        <input id="c-abc-a" placeholder="A: What happened?" />
        <input id="c-abc-b" placeholder="B: What belief popped into your head?" />
        <input id="c-abc-d" placeholder="D: One fairer, kinder thought" />
        <div class="row">
          <button type="button" class="primary" id="c-abc-save">Save ABC reflection</button>
          <button type="button" class="ghost" id="c-abc-open">Open full CBT Toolkit →</button>
        </div>
        <p id="c-abc-status" class="muted" role="status" style="margin:0"></p>
      `;
      card.querySelector('#c-abc-save').onclick = () => {
        const a = card.querySelector('#c-abc-a').value.trim();
        const b = card.querySelector('#c-abc-b').value.trim();
        const d = card.querySelector('#c-abc-d').value.trim();
        if (!a && !b) return;
        const updated = [{ ts: Date.now(), a, b, c: '', d }, ...(state.abcEntries || [])];
        setState({ abcEntries: updated });
        card.querySelector('#c-abc-status').textContent = 'Saved! It can also be included in your Therapist Session Report.';
      };
      card.querySelector('#c-abc-open').onclick = () => {
        setState({ learnTab: 'toolkit' });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'sleep_music') {
      card.innerHTML = `
        <strong>60 BPM Sleep Music &amp; Voice Affirmations</strong>
        <p style="margin:0">Open the sleep soundscape player and layer your own recorded calm affirmations.</p>
        <div class="row">
          <button type="button" class="primary" id="act-open-sleep">Open Sleep Music Mode →</button>
        </div>
      `;
      card.querySelector('#act-open-sleep').onclick = () => {
        setState({ learnTab: 'sleep' });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'mirror' || action.type === 'inkblot' || action.type === 'tests') {
      const targetTab = action.type === 'mirror' ? 'toolkit' : 'tests';
      card.innerHTML = `
        <strong>${action.type === 'mirror' ? 'Mirror & Daily Affirmation Activity' : action.type === 'inkblot' ? 'Inkblot Reflection Studio' : '2-minute Self-checks'}</strong>
        <div class="row">
          <button type="button" class="primary" id="act-open-target">Open now →</button>
        </div>
      `;
      card.querySelector('#act-open-target').onclick = () => {
        setState({ learnTab: targetTab });
        onNavigate('learn');
      };
      return card;
    }

    const STUDIO_TYPES = new Set([
      'cyclic_sigh',
      'tipp',
      'stop',
      'opposite_action',
      'radical_acceptance',
      'defusion',
      'values_compass',
      'rain',
      'self_compassion',
      'worry_control',
    ]);
    if (STUDIO_TYPES.has(action.type)) {
      const meta = {
        cyclic_sigh: {
          title: '2-minute Physiological Reset (Cyclic Sighing)',
          why: 'When your heart races or panic surges, double-inhale + long-exhale lowers physical arousal fastest.',
        },
        tipp: {
          title: 'Emergency Body Reset (DBT TIPP)',
          why: 'When everything feels overwhelming at once, cooling your face & paced breathing calm the body first.',
        },
        stop: {
          title: 'Pause Before Reacting (DBT STOP)',
          why: 'Helps put a gentle 60-second space between strong feelings and sending something you might regret.',
        },
        opposite_action: {
          title: 'Gentle Opposite Step (DBT Opposite Action)',
          why: 'When embarrassment or fear makes you hide even though you are safe, a tiny step outward shifts the loop.',
        },
        radical_acceptance: {
          title: 'Letting Go of the Fight (DBT Radical Acceptance)',
          why: 'Helps separate the pain of what happened from extra suffering, so you can choose your next boundary.',
        },
        defusion: {
          title: 'Unsticking Harsh Thoughts (ACT Defusion)',
          why: 'Teaches you to step back from loud self-critical thoughts without having to argue with them.',
        },
        values_compass: {
          title: 'Finding One Small Direction (ACT Values Compass)',
          why: 'When you feel lost or numb, picking one tiny meaningful action brings steadiness back.',
        },
        rain: {
          title: 'Holding Heavy Feelings Gently (RAIN)',
          why: 'Walks through heavy emotion slowly—Recognize, Allow, Investigate, and Nurture.',
        },
        self_compassion: {
          title: 'Quieting the Inner Critic (Self-Compassion Break)',
          why: 'Made for moments when you feel worthless or beat yourself up—replaces shame with human kindness.',
        },
        worry_control: {
          title: 'Sorting "What-If" Spirals (Circle of Control)',
          why: 'Separates what you can actually touch today from worries outside your control.',
        },
      };
      const info = meta[action.type] || { title: 'Guided Exercise', why: 'Step-by-step support for what you shared.' };
      card.innerHTML = `
        <div class="between">
          <strong>${info.title}</strong>
          <span class="badge">Suggested for you</span>
        </div>
        <p style="margin:0">${info.why}</p>
        <div class="row">
          <button type="button" class="primary" id="act-open-studio">Start this exercise now →</button>
        </div>
      `;
      card.querySelector('#act-open-studio').onclick = () => {
        setState({ learnTab: 'toolkit', therapyTool: action.type });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'grounding' || action.type === 'timer') {
      card.innerHTML = `
        <strong>${action.type === 'grounding' ? '5-4-3-2-1 Grounding' : 'Start small (5-minute timer)'}</strong>
        <p style="margin:0">${action.type === 'grounding' ? 'Notice 5 things you see, 4 you touch, 3 you hear, 2 you smell, 1 you taste.' : 'Break overwhelm into one tiny 5-minute step.'}</p>
        <div class="row">
          <button type="button" class="primary" id="act-open-toolkit">Open Calm &amp; Body Toolkit →</button>
        </div>
      `;
      card.querySelector('#act-open-toolkit').onclick = () => {
        setState({ learnTab: 'toolkit' });
        onNavigate('learn');
      };
      return card;
    }

    // 'help' — independent, real free & affordable platforms right inside Chat
    card.innerHTML = `
      <strong>Real, affordable people — no college needed</strong>
      <p style="margin:0">Reach free listening lines or low-cost Indian therapy platforms directly:</p>
      <div class="row">
        <a class="ext-btn" href="https://icallhelpline.org/" target="_blank" rel="noopener noreferrer">iCall (Free) ↗</a>
        <a class="ext-btn" href="https://www.mindpeers.co/" target="_blank" rel="noopener noreferrer">MindPeers (₹500+) ↗</a>
        <a class="ext-btn" href="https://www.manntalks.org/" target="_blank" rel="noopener noreferrer">Mann Talks (₹650+) ↗</a>
        <a class="ext-btn" href="https://alternativestory.in/" target="_blank" rel="noopener noreferrer">Alternative Story ↗</a>
      </div>
      <div>
        <button type="button" class="ghost" id="act-open-help">Browse all therapists &amp; helplines →</button>
      </div>
    `;
    card.querySelector('#act-open-help').onclick = () => onNavigate('help');
    return card;
  }

  if (isTyping) {
    const typingEl = document.createElement('div');
    typingEl.className = 'msg typing-msg';
    typingEl.setAttribute('role', 'status');
    typingEl.setAttribute('aria-label', t(lang, 'typingLabel'));
    typingEl.innerHTML = `
      <span class="typing-dots" aria-hidden="true"><span></span><span></span><span></span></span>
      <span class="muted" style="font-size:0.9rem">${t(lang, 'typingLabel')}</span>
    `;
    logEl.append(typingEl);
  }

  async function submitText(text) {
    if (!text || state.isTyping) return;
    clearInterval(inlineTimer);
    const nextMsgs = [...(state.messages || []), { sender: 'user', text }];
    setState({ messages: nextMsgs, isTyping: true });

    try {
      const minPause = new Promise((r) => setTimeout(r, 420));
      const [res] = await Promise.all([
        api.sendMessage({
          sessionId: state.sessionId,
          text,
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
            citedArticles: res.citedArticles,
            suggestedAction: res.suggestedAction || null,
          },
        ],
        offlineStep: res.offlineStep || state.offlineStep,
        suggestBridgeNote: Boolean(res.suggestBridgeNote),
        gentleWrapUp: Boolean(res.gentleWrapUp),
        dailyNudge: Boolean(res.dailyNudge),
      });
      if (res.openUrgentModal) {
        onOpenHelp(res.reply);
      }
    } catch (err) {
      setState({
        isTyping: false,
        messages: [
          ...nextMsgs,
          {
            sender: 'assistant',
            text: err.message || 'Chat is currently unreachable. Open Get Help or Learn—they work offline.',
          },
        ],
      });
    }
  }

  const startersEl = section.querySelector('#chat-starters');
  if (startersEl) {
    for (const s of STARTERS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = s;
      b.onclick = () => submitText(s);
      startersEl.append(b);
    }
  }

  section.querySelector('#chat-form').onsubmit = (e) => {
    e.preventDefault();
    const inputEl = section.querySelector('#chat-input');
    const text = inputEl.value.trim();
    if (!text) return;
    inputEl.value = '';
    submitText(text);
  };

  // Voice tap-to-talk
  const micBtn = section.querySelector('#chat-mic');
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
          section.querySelector('#chat-input').value = transcript;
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

  const speakBtn = section.querySelector('#chat-speak-last');
  if (speakBtn) {
    speakBtn.onclick = () => {
      const lastAssistant = [...msgs].reverse().find((m) => m.sender === 'assistant');
      if (lastAssistant) speakReply(lastAssistant.text, lang);
    };
  }

  const offlineBtn = section.querySelector('#btn-offline-done');
  if (offlineBtn) {
    offlineBtn.onclick = async () => {
      if (state.sessionId) {
        await api.endChat({ sessionId: state.sessionId, offlineStepCompleted: true }).catch(() => {});
      }
      section.querySelector('#wrap-feedback').textContent = 'Recorded (without personal details). Glad you stepped away for a moment.';
    };
  }

  section.querySelectorAll('[data-feeling]').forEach((btn) => {
    btn.onclick = async () => {
      const feeling = btn.dataset.feeling;
      if (state.sessionId) {
        await api.endChat({ sessionId: state.sessionId, postFeeling: feeling }).catch(() => {});
      }
      section.querySelector('#wrap-feedback').textContent = 'Thank you for sharing how you feel.';
    };
  });

  const delBtn = section.querySelector('#btn-delete-chat');
  if (delBtn) {
    delBtn.onclick = async () => {
      clearInterval(inlineTimer);
      if (state.sessionId) {
        await api.deleteChat(state.sessionId).catch(() => {});
      }
      setState({
        sessionId: null,
        messages: [],
        isTyping: false,
        offlineStep: null,
        suggestBridgeNote: false,
        gentleWrapUp: false,
      });
    };
  }

  const bridgeBox = section.querySelector('#bridge-box');
  async function openSessionReport() {
    bridgeBox.hidden = false;
    const area = section.querySelector('#bridge-text');
    try {
      const res = await api.bridgeNote({
        sessionId: state.sessionId,
        testScores: state.lastTestScores || [],
        abcEntries: state.abcEntries || [],
        therapyLogs: state.therapyLogs || [],
      });
      area.value = res.note;
    } catch {
      area.value = 'Therapist Session Report: Share main themes, timeline, self-check scores, and what support would help today.';
    }
    bridgeBox.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }

  section.querySelector('#btn-bridge').onclick = openSessionReport;
  const bannerBtn = section.querySelector('#btn-open-report-banner');
  if (bannerBtn) bannerBtn.onclick = openSessionReport;

  section.querySelector('#bridge-close').onclick = () => {
    bridgeBox.hidden = true;
  };
  section.querySelector('#bridge-copy').onclick = async () => {
    await navigator.clipboard?.writeText(section.querySelector('#bridge-text').value).catch(() => {});
    section.querySelector('#bridge-status').textContent = 'Report copied to clipboard.';
  };
  section.querySelector('#bridge-download').onclick = () => {
    const content = section.querySelector('#bridge-text').value;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nriti-session-report-${new Date().toISOString().slice(0, 10)}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    section.querySelector('#bridge-status').textContent = 'Report downloaded (.txt).';
  };

  const sayBox = section.querySelector('#sayit-box');
  section.querySelector('#btn-sayit').onclick = () => {
    sayBox.hidden = false;
  };
  section.querySelector('#sayit-close').onclick = () => {
    sayBox.hidden = true;
  };
  section.querySelector('#sayit-gen').onclick = async () => {
    const recipient = section.querySelector('#sayit-to').value;
    const context = section.querySelector('#sayit-ctx').value.trim();
    const outEl = section.querySelector('#sayit-out');
    const copyBtn = section.querySelector('#sayit-copy');
    try {
      const res = await api.sayItForMe({ recipient, context });
      outEl.value = res.draft;
    } catch {
      outEl.value = 'I wanted to share something difficult with you calmly. Do you have a few minutes to talk?';
    }
    outEl.hidden = false;
    copyBtn.hidden = false;
  };
  section.querySelector('#sayit-copy').onclick = async () => {
    await navigator.clipboard?.writeText(section.querySelector('#sayit-out').value).catch(() => {});
    section.querySelector('#sayit-status').textContent = 'Draft copied. You choose if and when to send it.';
  };

  return section;
}
