import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState } from '../lib/state.js';
import { startListening, speakReply, isSpeechRecognitionSupported } from '../lib/voice.js';

export function renderChatView({ state, onOpenHelp }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';
  const msgs = state.messages || [];

  section.innerHTML = `
    <div class="chat-header-strip">
      <div>
        <h2 style="text-align:left;margin:0">${t(lang, 'talkTitle')}</h2>
        <span class="muted">Nriti is an AI support tool, not a therapist or doctor.</span>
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

    <form id="chat-form" class="composer-card stack">
      <div class="row">
        <input id="chat-input" style="flex:1 1 14rem" aria-label="Your message" placeholder="${t(lang, 'talkPlaceholder')}" autocomplete="off" />
        ${isSpeechRecognitionSupported() ? `<button type="button" id="chat-mic">${t(lang, 'micBtn')}</button>` : ''}
      </div>
      <div class="row">
        <button type="submit" class="primary" style="flex:1">${t(lang, 'sendBtn')}</button>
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
            <div class="stack" style="gap:0.45rem;padding-top:0.4rem;border-top:1px solid var(--hairline)">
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
  if (msgs.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'msg';
    empty.textContent = "I'm an AI, and I'm listening. You can type or tap Speak in English, Hindi, or Hinglish.";
    logEl.append(empty);
  } else {
    for (const m of msgs) {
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
    }
  }

  section.querySelector('#chat-form').onsubmit = async (e) => {
    e.preventDefault();
    const inputEl = section.querySelector('#chat-input');
    const text = inputEl.value.trim();
    if (!text) return;
    inputEl.value = '';

    const nextMsgs = [...(state.messages || []), { sender: 'user', text }];
    setState({ messages: nextMsgs });

    try {
      const res = await api.sendMessage({ sessionId: state.sessionId, text });
      setState({
        sessionId: res.sessionId,
        messages: [
          ...nextMsgs,
          {
            sender: 'assistant',
            text: res.reply,
            riskLevel: res.riskLevel,
            citedArticles: res.citedArticles,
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
        messages: [
          ...nextMsgs,
          {
            sender: 'assistant',
            text: err.message || 'Chat is currently unreachable. Open Get Help or Learn—they work offline.',
          },
        ],
      });
    }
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
      if (state.sessionId) {
        await api.deleteChat(state.sessionId).catch(() => {});
      }
      setState({
        sessionId: null,
        messages: [],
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
    notice.textContent = 'Ongoing strain noticed: you can tap "Make a Bridge Note" below to prepare a short note for your campus counsellor.';
    section.insertBefore(notice, section.querySelector('#chat-form'));
  }

  return section;
}
