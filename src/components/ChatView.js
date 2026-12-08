import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState } from '../lib/state.js';
import { startListening, speakReply, isSpeechRecognitionSupported } from '../lib/voice.js';

const STARTERS = [
  'im scared and anxious',
  "I can't seem to start studying",
  "I've been feeling really low",
  "Let's do a breathing exercise",
];

export function renderChatView({ state, onNavigate, onOpenHelp }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';
  const msgs = state.messages || [];
  const isTyping = Boolean(state.isTyping);
  let inlineTimer = null;

  section.innerHTML = `
    <div class="chat-header-strip">
      <div class="chat-avatar-wrap">
        <img class="chat-avatar" src="/assets/plate-home.jpg" alt="" />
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
      <button type="button" class="ghost" id="btn-bridge">${t(lang, 'bridgeNoteBtn')}</button>
      <button type="button" class="ghost" id="btn-sayit">${t(lang, 'sayItBtn')}</button>
    </div>

    <div id="bridge-box" class="card stack" hidden>
      <h3>Bridge Note (only you choose who sees this)</h3>
      <textarea id="bridge-text" aria-label="Bridge note text"></textarea>
      <div class="row">
        <button type="button" id="bridge-copy">Copy note</button>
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

      // Always render the promised interactive calming/referral card right below the assistant reply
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
          <button type="button" class="ghost" id="inline-go-learn">Open full Toolkit →</button>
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

    if (action.type === 'grounding') {
      card.innerHTML = `
        <strong>5-4-3-2-1 Grounding</strong>
        <p style="margin:0">Notice gently: <strong>5</strong> things you see, <strong>4</strong> you can touch, <strong>3</strong> you hear, <strong>2</strong> you smell, <strong>1</strong> you taste.</p>
        <div class="row">
          <button type="button" id="act-open-toolkit">Open Breathing &amp; Grounding →</button>
        </div>
      `;
      card.querySelector('#act-open-toolkit').onclick = () => {
        setState({ learnTab: 'toolkit' });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'timer') {
      card.innerHTML = `
        <strong>Start small (5 minutes)</strong>
        <p style="margin:0">Jump straight into the 5-minute Task Breaker &amp; Focus Timer without opening chat.</p>
        <div class="row">
          <button type="button" class="primary" id="act-open-timer">Open 5-minute Timer →</button>
        </div>
      `;
      card.querySelector('#act-open-timer').onclick = () => {
        setState({ learnTab: 'toolkit' });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'tests') {
      card.innerHTML = `
        <strong>2-minute screening check-in</strong>
        <p style="margin:0">Open PHQ-9 (low mood), GAD-7 (anxiety), or UCLA-3 (loneliness).</p>
        <div class="row">
          <button type="button" class="primary" id="act-open-tests">Open Self-tests →</button>
        </div>
      `;
      card.querySelector('#act-open-tests').onclick = () => {
        setState({ learnTab: 'tests' });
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
      const [res] = await Promise.all([api.sendMessage({ sessionId: state.sessionId, text }), minPause]);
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
  section.querySelector('#btn-bridge').onclick = async () => {
    bridgeBox.hidden = false;
    const area = section.querySelector('#bridge-text');
    try {
      const res = await api.bridgeNote(state.sessionId);
      area.value = res.note;
    } catch {
      area.value = 'Bridge Note: Share the main issue, how long it has lasted, and what support would help today.';
    }
  };
  section.querySelector('#bridge-close').onclick = () => {
    bridgeBox.hidden = true;
  };
  section.querySelector('#bridge-copy').onclick = async () => {
    await navigator.clipboard?.writeText(section.querySelector('#bridge-text').value).catch(() => {});
    section.querySelector('#bridge-status').textContent = 'Copied to clipboard.';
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

  if (state.suggestBridgeNote) {
    const notice = document.createElement('div');
    notice.className = 'banner-notice banner-moss';
    notice.textContent = 'Ongoing strain noticed: you can tap "Make a Bridge Note" below to prepare a short note for your therapist or counsellor.';
    section.insertBefore(notice, section.querySelector('#chat-form'));
  }

  return section;
}
