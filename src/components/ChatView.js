import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState } from '../lib/state.js';
import { startListening, speakReply, isSpeechRecognitionSupported } from '../lib/voice.js';
import { downloadLockScreenCard } from '../lib/lockCard.js';
import { getSleepAudioStatus, startMoodAmbient, stopSleepMusic } from '../lib/sleepAudio.js';
import { playMoodChatSound, playTherapyBell } from '../lib/soundFx.js';
import { decorateWithOrnaments } from '../lib/themeOrnaments.js';
import { downloadTherapistPdf } from '../lib/therapistPdf.js';

const STARTERS = [
  "I'm scared & my heart is racing",
  "People hurt me or made me feel awful",
  "My thoughts won't stop spinning",
  "My shoulders & body feel super tense",
  "I'm angry & about to snap",
  "I can't sleep tonight",
];

const FOLLOWUP_PROMPTS = [
  'Someone hurt or body-shamed me',
  'Studies & exams feel crushing',
  'Fight with friend, partner, or family',
  'My mind won’t stop overthinking',
  'Just panic in my chest for no reason',
];

const MOOD_AVATARS = {
  monsoon: '/assets/scene-monsoon.jpg',
  kdrama: '/assets/scene-kdrama.jpg',
  vicedusk: '/assets/scene-vicedusk.jpg',
  chaiwood: '/assets/scene-chaiwood.jpg',
  midnight: '/assets/scene-midnight.jpg',
  fantasy: '/assets/scene-fantasy.jpg',
  goth: '/assets/scene-goth.jpg',
  victorian: '/assets/scene-victorian.jpg',
  gta: '/assets/scene-gta.jpg',
  rdr: '/assets/scene-rdr.jpg',
  ghibli: '/assets/scene-ghibli.jpg',
  cyberpunk: '/assets/scene-cyberpunk.jpg',
};

export function renderChatView({ state, onNavigate, onOpenHelp }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';
  const theme = state.theme || 'monsoon';
  const soundFxEnabled = state.soundFx !== false;
  const msgs = state.messages || [];
  const isTyping = Boolean(state.isTyping);
  const avatarImg = MOOD_AVATARS[theme] || '/assets/scene-monsoon.jpg';
  const audioStatus = getSleepAudioStatus();
  let inlineTimer = null;
  const stopInlineTimer = () => {
    clearInterval(inlineTimer);
    clearTimeout(inlineTimer);
    inlineTimer = null;
  };

  section.innerHTML = `
    <div class="chat-stage">
      <div class="room-scenery-bg" style="background-image:url('${avatarImg}')"></div>
      <div class="room-scenery-scrim"></div>
      <div class="chat-stage-inner stack">
        <div class="chat-header-strip">
          <div class="chat-avatar-wrap">
            <img class="chat-avatar" src="${avatarImg}" alt="" />
            <div>
              <h2 style="text-align:left;margin:0">${t(lang, 'talkTitle')}</h2>
              <span class="muted"><span class="status-dot" aria-hidden="true"></span>Nriti · AI listener (not a therapist)</span>
            </div>
          </div>
          <div class="row">
            <button type="button" class="ghost" id="chat-sound-toggle" aria-pressed="${String(audioStatus.isPlaying)}" style="min-height:48px;font-size:0.86rem">
              ${audioStatus.isPlaying ? 'Sound: On' : 'Mood sound'}
            </button>
            ${
              msgs.length > 0
                ? `<button type="button" class="ghost" id="btn-delete-chat" style="min-height:48px;font-size:0.86rem">${t(lang, 'deleteChatBtn')}</button>`
                : ''
            }
          </div>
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
      </div>
    </div>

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
            <div class="row">
              <button type="button" id="btn-offline-done">${t(lang, 'offlineStepDone')}</button>
              <button type="button" class="ghost" id="btn-chat-pocket">Save pocket calm card (PNG)</button>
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
        <button type="button" class="primary" id="bridge-pdf">Download PDF (.pdf)</button>
        <button type="button" id="bridge-copy">Copy report</button>
        <button type="button" id="bridge-download">Download .txt</button>
        <button type="button" class="ghost" id="bridge-close">Hide</button>
      </div>
      ${
        state.myTherapist?.phone || state.myTherapist?.email
          ? `<div class="row">
              ${
                state.myTherapist?.phone
                  ? `<button type="button" class="ghost" id="bridge-wa">Send via WhatsApp to ${state.myTherapist.name || 'Therapist'} ↗</button>`
                  : ''
              }
              ${
                state.myTherapist?.email
                  ? `<button type="button" class="ghost" id="bridge-email">Email to ${state.myTherapist.name || 'Therapist'} ↗</button>`
                  : ''
              }
            </div>`
          : `<button type="button" class="ghost" id="bridge-add-th" style="justify-self:start">Save your therapist for 1-tap connect &amp; PDF prep →</button>`
      }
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
  decorateWithOrnaments(section.querySelector('#chat-form'), theme);
  section.querySelector('#chat-sound-toggle').onclick = () => {
    const st = getSleepAudioStatus();
    if (st.isPlaying) {
      stopSleepMusic();
    } else {
      startMoodAmbient(theme);
    }
    setState({ theme });
  };
  if (msgs.length === 0 && !isTyping) {
    const empty = document.createElement('div');
    empty.className = 'msg';
    empty.textContent =
      "Hey—I'm an AI here to help you step by step. Zero jargon. What's going on right now?";
    decorateWithOrnaments(empty, theme);
    logEl.append(empty);
  } else {
    let lastMythId = null;
    msgs.forEach((m, idx) => {
      if (m.sender === 'assistant' && m.mythMood && m.mythMood.id !== lastMythId) {
        lastMythId = m.mythMood.id;
        const fig = document.createElement('div');
        fig.className = 'myth-vignette';
        const img = document.createElement('img');
        img.src = m.mythMood.img;
        img.alt = '';
        const cap = document.createElement('small');
        cap.textContent = m.mythMood.caption;
        fig.append(img, cap);
        logEl.append(fig);
      }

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

      const isLatest = idx === msgs.length - 1 && !isTyping;
      if (m.sender === 'assistant' && m.suggestedAction) {
        const actionCard = buildActionCard(m.suggestedAction, isLatest);
        if (isLatest) decorateWithOrnaments(actionCard, theme);
        logEl.append(actionCard);
      } else if (m.sender === 'assistant' && !m.suggestedAction && isLatest && m.riskLevel !== 'urgent') {
        const chipList =
          Array.isArray(m.suggestedReplies) && m.suggestedReplies.length > 0
            ? m.suggestedReplies
            : msgs.length <= 2
              ? FOLLOWUP_PROMPTS
              : [];
        if (chipList.length > 0) {
          const quickBox = document.createElement('div');
          quickBox.className = 'chips';
          quickBox.setAttribute('aria-label', 'Contextual next replies');
          quickBox.style.justifyContent = 'flex-start';
          for (const q of chipList) {
            const qb = document.createElement('button');
            qb.type = 'button';
            qb.textContent = q;
            qb.onclick = () => submitText(q);
            quickBox.append(qb);
          }
          logEl.append(quickBox);
        }
      }
    });
  }

  function buildActionCard(action, isLatest) {
    const card = document.createElement('div');
    card.className = isLatest ? 'inline-calm-card is-latest' : 'inline-calm-card is-archived';
    const custom = action.custom || {};
    const esc = (str) =>
      String(str || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    if (action.type === 'summary_menu') {
      const items = Array.isArray(action.items) ? action.items : [];
      card.innerHTML = `
        <div class="between">
          <strong class="calm-card-title">Where we landed — pick 1 hands-on activity</strong>
          <span class="badge">Wrap-up roadmap</span>
        </div>
        <p style="margin:0">Talking further right now will just loop the same feeling. Choose one step below to close tonight cleanly:</p>
        <div class="summary-roadmap-list">
          ${items
            .map(
              (item, idx) => `
              <button type="button" class="summary-roadmap-btn" data-sum-idx="${idx}">
                <strong>${idx + 1}. ${item.label} →</strong>
                <span class="muted" style="font-size:0.86rem">${item.why}</span>
              </button>`,
            )
            .join('')}
        </div>
        <div class="row">
          <button type="button" class="ghost" id="sum-pocket-card">Save pocket calm card &amp; step off screen</button>
        </div>
      `;
      card.querySelectorAll('[data-sum-idx]').forEach((btn) => {
        btn.onclick = () => {
          playMoodChatSound(theme, 'tap', soundFxEnabled);
          const item = items[Number(btn.dataset.sumIdx)];
          if (!item) return;
          if (item.route === 'help') {
            onNavigate('help');
            return;
          }
          setState({
            learnTab: item.tab || 'toolkit',
            ...(item.tool ? { therapyTool: item.tool } : {}),
            ...(item.paperPromptId ? { paperPromptId: item.paperPromptId } : {}),
            focusTarget: item.focusTarget || 'th-detail',
          });
          onNavigate('learn');
        };
      });
      card.querySelector('#sum-pocket-card').onclick = () => {
        playMoodChatSound(theme, 'tap', soundFxEnabled);
        downloadLockScreenCard({ theme });
      };
      return card;
    }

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
          setState({ learnTab: 'toolkit', therapyTool: 'cyclic_sigh', focusTarget: 'th-detail' });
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
          <button type="button" class="ghost" id="inline-go-learn">More calming exercises →</button>
          <button type="button" class="ghost" id="inline-go-help">Free &amp; ₹100+ therapists →</button>
        </div>
      `;

      const orb = card.querySelector('#inline-orb');
      const toggleBtn = card.querySelector('#inline-orb-toggle');
      let step = 0;
      let running = true;

      const tick = () => {
        if (!running) return;
        if (step >= 15) {
          stopInlineTimer();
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
          stopInlineTimer();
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
        stopInlineTimer();
        setState({ learnTab: 'toolkit', therapyTool: 'cyclic_sigh', focusTarget: 'th-detail' });
        onNavigate('learn');
      };
      card.querySelector('#inline-go-help').onclick = () => {
        stopInlineTimer();
        onNavigate('help');
      };
      return card;
    }

    if (action.type === 'cyclic_sigh') {
      if (!isLatest) {
        card.innerHTML = `
          <div class="between">
            <strong>Double-breath calm reset</strong>
            <button type="button" class="ghost" id="cs-old-open">Open again →</button>
          </div>
        `;
        card.querySelector('#cs-old-open').onclick = () => {
          setState({ learnTab: 'toolkit', therapyTool: 'cyclic_sigh', focusTarget: 'th-detail' });
          onNavigate('learn');
        };
        return card;
      }

      card.innerHTML = `
        <div class="between">
          <strong>Slow down a racing heartbeat</strong>
          <span class="badge">Live guide</span>
        </div>
        <div class="inline-orb" id="c-cs-orb" aria-live="polite" style="width:9.5rem;height:9.5rem">Deep inhale (nose)</div>
        <p class="muted" style="text-align:center;margin:0">Inhale nose → quick second sip of air → long slow exhale out your mouth</p>
        <div class="row" style="justify-content:center">
          <button type="button" id="c-cs-toggle">Pause</button>
          <button type="button" class="ghost" id="c-cs-full">Open full view →</button>
        </div>
      `;
      const orb = card.querySelector('#c-cs-orb');
      const toggle = card.querySelector('#c-cs-toggle');
      let running = true;
      let cycle = 0;
      let step = 0;
      const runCycle = () => {
        if (!running) return;
        if (cycle >= 10) {
          running = false;
          orb.textContent = 'Much steadier';
          orb.style.transform = '';
          toggle.textContent = 'Do another round';
          return;
        }
        if (step === 0) {
          orb.textContent = 'Inhale deeply (nose)';
          orb.style.transform = 'scale(1.12)';
          step = 1;
          inlineTimer = setTimeout(runCycle, 2400);
        } else if (step === 1) {
          orb.textContent = 'Quick second sip in!';
          orb.style.transform = 'scale(1.25)';
          step = 2;
          inlineTimer = setTimeout(runCycle, 1100);
        } else {
          orb.textContent = 'Long slow exhale (mouth)';
          orb.style.transform = 'scale(0.84)';
          step = 0;
          cycle += 1;
          inlineTimer = setTimeout(runCycle, 5800);
        }
      };
      runCycle();
      toggle.onclick = () => {
        if (running) {
          running = false;
          stopInlineTimer();
          orb.textContent = 'Paused';
          orb.style.transform = '';
          toggle.textContent = 'Resume';
        } else {
          if (cycle >= 10) cycle = 0;
          running = true;
          toggle.textContent = 'Pause';
          runCycle();
        }
      };
      card.querySelector('#c-cs-full').onclick = () => {
        stopInlineTimer();
        setState({ learnTab: 'toolkit', therapyTool: 'cyclic_sigh', focusTarget: 'th-detail' });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'jpmr') {
      const steps = [
        { grp: 'Hands & Forearms', cue: 'Curl both fists gently for 5 seconds… feel the grip.' },
        { grp: 'Shoulders & Neck', cue: 'Lift both shoulders softly toward your ears.' },
        { grp: 'Jaw & Forehead', cue: 'Raise your eyebrows slightly and lightly clench your jaw.' },
        { grp: 'Legs & Feet', cue: 'Press heels gently into the floor and curl toes.' },
      ];
      card.innerHTML = `
        <div class="between">
          <strong>Release tight shoulders &amp; body tension</strong>
          <span class="badge" id="c-jpmr-badge">${isLatest ? 'Live timer' : 'Step-by-step'}</span>
        </div>
        <div class="card" style="padding:0.85rem">
          <strong id="c-jpmr-grp">${steps[0].grp}</strong>
          <p id="c-jpmr-cue" style="margin:0.25rem 0 0">${steps[0].cue}</p>
        </div>
        <div class="row">
          <button type="button" class="primary" id="c-jpmr-toggle">${isLatest ? 'Pause guide' : 'Start live guide'}</button>
          <button type="button" class="ghost" id="c-jpmr-full">Full 5-part view →</button>
        </div>
      `;
      let idx = 0;
      let phase = 'tense';
      let secs = 5;
      let running = Boolean(isLatest);
      const badge = card.querySelector('#c-jpmr-badge');
      const grpEl = card.querySelector('#c-jpmr-grp');
      const cueEl = card.querySelector('#c-jpmr-cue');
      const toggle = card.querySelector('#c-jpmr-toggle');

      const paintJpmr = () => {
        if (idx >= steps.length) {
          stopInlineTimer();
          running = false;
          grpEl.textContent = 'All muscles released';
          cueEl.textContent = 'Notice the warmth and heaviness in your shoulders now.';
          badge.textContent = 'Done';
          toggle.textContent = 'Repeat exercise';
          return;
        }
        const cur = steps[idx];
        grpEl.textContent = `${idx + 1}/${steps.length}: ${cur.grp}`;
        if (phase === 'tense') {
          cueEl.textContent = `${cur.cue} Breathe in gently…`;
          badge.textContent = `Hold · ${secs}s`;
        } else {
          cueEl.textContent = 'Now drop all tension completely while breathing out slowly.';
          badge.textContent = `Drop & relax · ${secs}s`;
        }
      };

      const startJpmr = () => {
        stopInlineTimer();
        running = true;
        toggle.textContent = 'Pause guide';
        paintJpmr();
        inlineTimer = setInterval(() => {
          secs -= 1;
          if (secs <= 0) {
            if (phase === 'tense') {
              phase = 'release';
              secs = 10;
            } else {
              idx += 1;
              phase = 'tense';
              secs = 5;
            }
          }
          paintJpmr();
        }, 1000);
      };

      if (isLatest) startJpmr();

      toggle.onclick = () => {
        if (running) {
          running = false;
          stopInlineTimer();
          badge.textContent = 'Paused';
          toggle.textContent = 'Resume guide';
        } else {
          if (idx >= steps.length) {
            idx = 0;
            phase = 'tense';
            secs = 5;
          }
          startJpmr();
        }
      };
      card.querySelector('#c-jpmr-full').onclick = () => {
        stopInlineTimer();
        setState({ learnTab: 'toolkit', therapyTool: 'jpmr', focusTarget: 'th-detail' });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'abc') {
      card.innerHTML = `
        <strong class="calm-card-title">${esc(custom.headline || 'Untangle that thought (3 quick boxes)')}</strong>
        ${custom.step1 ? `<p style="margin:0">${esc(custom.step1)}</p>` : ''}
        <div class="nriti-input-group">
          <label for="c-abc-a" class="nriti-input-label"><span>1. What actually happened?</span><span class="edit-cue">✏️ Type here</span></label>
          <input id="c-abc-a" placeholder="Type here… (e.g. ${esc(custom.prefillA || 'Got overwhelmed before studying')})" />
        </div>
        <div class="nriti-input-group">
          <label for="c-abc-b" class="nriti-input-label"><span>2. Harsh thought popping up?</span><span class="edit-cue">✏️ Type here</span></label>
          <input id="c-abc-b" placeholder="Type here… (e.g. ${esc(custom.prefillB || 'I cannot handle any of this')})" />
        </div>
        <div class="nriti-input-group">
          <label for="c-abc-d" class="nriti-input-label"><span>3. One fairer, kinder thought right now</span><span class="edit-cue">✏️ Type here</span></label>
          <input id="c-abc-d" placeholder="Type here… (e.g. ${esc((custom.chipsSecondary && custom.chipsSecondary[0]) || 'One hard hour does not erase my effort')})" />
        </div>
        <div class="row">
          <button type="button" class="primary" id="c-abc-save">Save reflection</button>
          <button type="button" class="ghost" id="c-abc-paper">Do on pen &amp; paper →</button>
          <button type="button" class="ghost" id="c-abc-open">Open full view →</button>
        </div>
        <p id="c-abc-status" class="muted" role="status" style="margin:0"></p>
      `;
      card.querySelector('#c-abc-save').onclick = () => {
        const a = card.querySelector('#c-abc-a').value.trim();
        const b = card.querySelector('#c-abc-b').value.trim();
        const d = card.querySelector('#c-abc-d').value.trim();
        if (!a && !b) return;
        const updated = [{ ts: Date.now(), a, b, c: '', d }, ...(state.abcEntries || [])];
        setState({ abcEntries: updated }, { silent: true });
        card.querySelector('#c-abc-status').textContent = 'Saved cleanly. Getting Nriti’s follow-up…';
        submitText(`I wrote my thought check — Happened: "${a}" | Fear thought: "${b}" | Fairer view: "${d}"`);
      };
      card.querySelector('#c-abc-paper').onclick = () => {
        setState({ learnTab: 'paper', paperPromptId: 'camera_brain', activeCustomAction: { type: 'abc', ...custom } });
        onNavigate('learn');
      };
      card.querySelector('#c-abc-open').onclick = () => {
        setState({ learnTab: 'toolkit', therapyTool: 'abc', focusTarget: 'th-detail', activeCustomAction: { type: 'abc', ...custom } });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'stop') {
      const quickChoices =
        Array.isArray(custom.chipsSecondary) && custom.chipsSecondary.length > 0
          ? custom.chipsSecondary
          : Array.isArray(custom.chipsPrimary) && custom.chipsPrimary.length > 0
            ? custom.chipsPrimary
            : [
                'Put phone face-down 20 min',
                'Drink water before replying',
                'Draft it in notes & sleep on it',
              ];
      card.innerHTML = `
        <div class="between">
          <strong class="calm-card-title">${esc(custom.headline || 'Cool down before texting or reacting')}</strong>
          <span class="badge" id="c-stop-clock">30s pause</span>
        </div>
        <p style="margin:0">${esc(custom.step1 || 'Wait out the adrenaline wave before sending anything—let your thumb rest here for 30 seconds.')}</p>
        <div class="row">
          <button type="button" class="primary calm-tap-hero" id="c-stop-go">Start 30-second pause</button>
        </div>
        <div>
          <span class="muted" style="font-size:0.86rem">1-tap safer move for your situation:</span>
          <div class="calm-choice-chips" style="margin-top:0.35rem">
            ${quickChoices.map((ch) => `<button type="button" class="calm-choice-chip" data-stop-pick="${esc(ch)}">${esc(ch)}</button>`).join('')}
          </div>
        </div>
        <div class="nriti-input-group">
          <label for="c-stop-urge" class="nriti-input-label"><span>What are you itching to say or do? (optional)</span><span class="edit-cue">✏️ Type here</span></label>
          <input id="c-stop-urge" placeholder="Type here… (e.g. ${esc(custom.prefillA || 'Send an angry reply right now')})" />
        </div>
        <div class="nriti-input-group">
          <label for="c-stop-choice" class="nriti-input-label"><span>Your safer move for the next 20 mins</span><span class="edit-cue">✏️ Tap pill above or type</span></label>
          <input id="c-stop-choice" placeholder="Type your own safer choice…" />
        </div>
        <div class="row">
          <button type="button" class="primary" id="c-stop-save">Save decision &amp; tell Nriti ✓</button>
          <button type="button" class="ghost" id="c-stop-full">Open full check-in →</button>
        </div>
        <p id="c-stop-status" class="muted" role="status" style="margin:0"></p>
      `;
      const clock = card.querySelector('#c-stop-clock');
      const goBtn = card.querySelector('#c-stop-go');
      const startStopTimer = () => {
        stopInlineTimer();
        let left = 30;
        goBtn.disabled = true;
        goBtn.textContent = 'Pausing… keep thumb off Send';
        clock.textContent = `${left}s left`;
        inlineTimer = setInterval(() => {
          left -= 1;
          if (left <= 0) {
            stopInlineTimer();
            clock.textContent = 'Pause complete ✓';
            goBtn.disabled = false;
            goBtn.textContent = 'Adrenaline wave passed — pause another 30s';
          } else {
            clock.textContent = `${left}s left`;
          }
        }, 1000);
      };
      goBtn.onclick = startStopTimer;
      if (isLatest) {
        startStopTimer();
      }
      card.querySelectorAll('[data-stop-pick]').forEach((btn) => {
        btn.onclick = () => {
          card.querySelectorAll('[data-stop-pick]').forEach((b) => b.classList.remove('is-picked'));
          btn.classList.add('is-picked');
          const choiceInp = card.querySelector('#c-stop-choice');
          choiceInp.value = btn.dataset.stopPick;
          choiceInp.classList.remove('nriti-input-just-picked');
          void choiceInp.offsetWidth;
          choiceInp.classList.add('nriti-input-just-picked');
        };
      });
      card.querySelector('#c-stop-save').onclick = () => {
        const u = card.querySelector('#c-stop-urge').value.trim();
        const c = card.querySelector('#c-stop-choice').value.trim();
        if (!u && !c) return;
        const summaryChoice = c || 'Wait 20 mins before acting';
        const summaryUrge = u || 'Strong urge in the moment';
        const updated = [{ ts: Date.now(), technique: 'Cool-down pause (STOP)', summary: `Urge: ${summaryUrge} → Choice: ${summaryChoice}` }, ...(state.therapyLogs || [])];
        setState({ therapyLogs: updated }, { silent: true });
        card.querySelector('#c-stop-status').textContent = 'Saved pause. Checking in with Nriti…';
        submitText(`I paused before reacting — Urge was: "${summaryUrge}" | Safer choice: "${summaryChoice}"`);
      };
      card.querySelector('#c-stop-full').onclick = () => {
        stopInlineTimer();
        setState({ learnTab: 'toolkit', therapyTool: 'stop', focusTarget: 'th-detail', activeCustomAction: { type: 'stop', ...custom } });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'self_compassion' || action.type === 'rain') {
      const isSC = action.type === 'self_compassion';
      const truthPills =
        Array.isArray(custom.chipsPrimary) && custom.chipsPrimary.length > 0
          ? custom.chipsPrimary
          : ['Anyone would feel hurt by this', 'Their harshness is not mine to carry', 'I don’t have to earn kindness'];
      const friendPills =
        Array.isArray(custom.chipsSecondary) && custom.chipsSecondary.length > 0
          ? custom.chipsSecondary
          : [
              'I’m allowed to take up space as I am.',
              'One hard comment doesn’t define my whole worth.',
              'I’d be gentle with my best friend—same for me.',
            ];
      const steps = isSC
        ? [
            {
              title: 'Step 1 of 3 — Notice the sting',
              body: custom.step1 || 'Put one hand lightly over your chest or stomach and say quietly: "This genuinely hurts right now."',
              cta: 'I put my hand on my chest — Done ✓',
              pills: [],
              showInput: false,
            },
            {
              title: 'Step 2 of 3 — Separate the pain from your worth',
              body: 'Tap the truth that fits what you’re carrying right now:',
              cta: 'Lock that in — Next step →',
              pills: truthPills,
              showInput: false,
            },
            {
              title: 'Step 3 of 3 — Pick one friend-voice line for THIS moment',
              body: 'Tap one kind line below—or write your own—and lock it in:',
              cta: 'Save kindness & finish ✓',
              pills: friendPills,
              showInput: true,
            },
          ]
        : [
            {
              title: 'Step 1 of 3 — Name what is here',
              body: custom.step1 || 'Tap the heaviest feeling right now without judging yourself for having it:',
              cta: 'Named it — Next step →',
              pills: (Array.isArray(custom.chipsPrimary) && custom.chipsPrimary.length > 0) ? custom.chipsPrimary : ['Hurt', 'Lonely', 'Exhausted', 'Overwhelmed'],
              showInput: false,
            },
            {
              title: 'Step 2 of 3 — Let it sit for 10 seconds',
              body: 'Drop your shoulders—you don’t have to solve the whole month tonight.',
              cta: 'Dropped my shoulders — Next step →',
              pills: [],
              showInput: false,
            },
            {
              title: 'Step 3 of 3 — Pick one tiny comforting move',
              body: 'Tap one gentle thing for the next 10 minutes:',
              cta: 'Save gentle step & finish ✓',
              pills: (Array.isArray(custom.chipsSecondary) && custom.chipsSecondary.length > 0) ? custom.chipsSecondary : ['Drink a slow glass of water', 'Listen to sleep/rain sounds', 'Step off screen & rest 10 min'],
              showInput: true,
            },
          ];
      let stepIdx = 0;
      let pickedTruth = '';
      card.innerHTML = `
        <div class="between">
          <strong class="calm-card-title">${esc(custom.headline || (isSC ? 'Quiet the harsh voice right now' : 'Hold heavy hurt gently'))}</strong>
          <span class="badge" id="c-sc-badge">45s · Step 1/3</span>
        </div>
        <div class="calm-progress" id="c-sc-prog" aria-hidden="true">
          <span class="is-active"></span><span></span><span></span>
        </div>
        <div class="card" style="padding:0.95rem">
          <strong id="c-sc-t"></strong>
          <p id="c-sc-b" style="margin:0.35rem 0 0"></p>
        </div>
        <div id="c-sc-pills" class="calm-choice-chips"></div>
        <div id="c-sc-line-wrap" class="nriti-input-group" style="display:none">
          <label for="c-sc-line" class="nriti-input-label"><span>Or write your own gentle line</span><span class="edit-cue">✏️ Type freely</span></label>
          <input id="c-sc-line" placeholder="Type your own kind words here…" />
        </div>
        <button type="button" class="primary calm-tap-hero" id="c-sc-next"></button>
        <div class="row">
          <button type="button" class="ghost" id="c-sc-paper">Draw 8 circles on paper →</button>
          <button type="button" class="ghost" id="c-sc-mirror">Mirror &amp; voice care →</button>
        </div>
        <p id="c-sc-status" class="muted" role="status" style="margin:0"></p>
      `;

      const paintStep = () => {
        const s = steps[stepIdx];
        card.querySelector('#c-sc-badge').textContent = `45s · Step ${stepIdx + 1}/3`;
        card.querySelectorAll('#c-sc-prog span').forEach((bar, idx) => {
          bar.classList.toggle('is-active', idx <= stepIdx);
        });
        card.querySelector('#c-sc-t').textContent = s.title;
        card.querySelector('#c-sc-b').textContent = s.body;
        card.querySelector('#c-sc-next').textContent = s.cta;
        const lineInput = card.querySelector('#c-sc-line');
        const lineWrap = card.querySelector('#c-sc-line-wrap');
        if (lineWrap) lineWrap.style.display = s.showInput ? 'grid' : 'none';
        const pillWrap = card.querySelector('#c-sc-pills');
        pillWrap.innerHTML = '';
        for (const p of s.pills) {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'calm-choice-chip';
          b.textContent = p;
          b.onclick = () => {
            pillWrap.querySelectorAll('button').forEach((x) => x.classList.remove('is-picked'));
            b.classList.add('is-picked');
            pickedTruth = p;
            if (s.showInput) lineInput.value = p;
          };
          pillWrap.append(b);
        }
      };
      paintStep();

      card.querySelector('#c-sc-next').onclick = () => {
        if (stepIdx < steps.length - 1) {
          stepIdx += 1;
          playTherapyBell('step', soundFxEnabled);
          paintStep();
        } else {
          const line = card.querySelector('#c-sc-line').value.trim() || pickedTruth || 'I deserve gentleness today.';
          const updated = [{ ts: Date.now(), technique: isSC ? 'Self-Kindness Pause' : 'Hold Heavy Hurt (RAIN)', summary: line }, ...(state.therapyLogs || [])];
          setState({ therapyLogs: updated }, { silent: true });
          playTherapyBell('complete', soundFxEnabled);
          card.querySelector('#c-sc-status').textContent = 'Saved. Checking in with Nriti…';
          submitText(`${isSC ? 'My kind sentence to myself' : 'My gentle step right now'}: "${line}"`);
        }
      };
      card.querySelector('#c-sc-paper').onclick = () => {
        setState({ learnTab: 'paper', paperPromptId: isSC ? 'whole_circles' : 'brain_dump' });
        onNavigate('learn');
      };
      card.querySelector('#c-sc-mirror').onclick = () => {
        setState({ learnTab: 'toolkit', focusTarget: 'mirror-card' });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'worry_control') {
      const worryQuick =
        Array.isArray(custom.chipsPrimary) && custom.chipsPrimary.length > 0
          ? custom.chipsPrimary
          : ['Exams / huge syllabus', 'What people think of me', 'Tomorrow’s outcome', 'Past mistakes on repeat'];
      const controlQuick =
        Array.isArray(custom.chipsSecondary) && custom.chipsSecondary.length > 0
          ? custom.chipsSecondary
          : ['10 mins on 1 tiny sub-topic', 'Drink water & sleep on time', 'Do 1 breathing cycle now', 'Text 1 trusted friend'];
      card.innerHTML = `
        <div class="between">
          <strong class="calm-card-title">${esc(custom.headline || 'Empty the racing thoughts out of your head')}</strong>
          <span class="badge">Do this 90s sort</span>
        </div>
        <div>
          <span class="muted" style="font-size:0.86rem">1. Tap a worry outside your control tonight:</span>
          <div class="calm-choice-chips" style="margin-top:0.35rem">
            ${worryQuick.map((w) => `<button type="button" class="calm-choice-chip" data-wc-out="${esc(w)}">${esc(w)}</button>`).join('')}
          </div>
        </div>
        <div>
          <span class="muted" style="font-size:0.86rem">2. Tap ONE tiny thing actually in your control today:</span>
          <div class="calm-choice-chips" style="margin-top:0.35rem">
            ${controlQuick.map((c) => `<button type="button" class="calm-choice-chip" data-wc-in="${esc(c)}">${esc(c)}</button>`).join('')}
          </div>
        </div>
        <div class="nriti-input-group">
          <label for="c-wc-in" class="nriti-input-label"><span>Your own step in your control today</span><span class="edit-cue">✏️ Tap pill above or type</span></label>
          <input id="c-wc-in" placeholder="Type your own… (e.g. ${esc(custom.prefillNext || '10 mins on one small task')})" />
        </div>
        <div class="nriti-input-group">
          <label for="c-wc-out" class="nriti-input-label"><span>Worry you’re parking until tomorrow</span><span class="edit-cue">✏️ Tap pill above or type</span></label>
          <input id="c-wc-out" placeholder="Type your own… (e.g. ${esc(custom.prefillA || 'What might happen next week')})" />
        </div>
        <button type="button" class="primary calm-tap-hero" id="c-wc-save">Park worries &amp; catch breath →</button>
        <div class="row">
          <button type="button" class="ghost" id="c-wc-paper">Draw Control Circles on paper →</button>
          <button type="button" class="ghost" id="c-wc-full">Open full tool →</button>
        </div>
        <p id="c-wc-status" class="muted" role="status" style="margin:0"></p>
      `;
      card.querySelectorAll('[data-wc-out]').forEach((btn) => {
        btn.onclick = () => {
          card.querySelectorAll('[data-wc-out]').forEach((b) => b.classList.remove('is-picked'));
          btn.classList.add('is-picked');
          const outInp = card.querySelector('#c-wc-out');
          outInp.value = btn.dataset.wcOut;
          outInp.classList.remove('nriti-input-just-picked');
          void outInp.offsetWidth;
          outInp.classList.add('nriti-input-just-picked');
        };
      });
      card.querySelectorAll('[data-wc-in]').forEach((btn) => {
        btn.onclick = () => {
          card.querySelectorAll('[data-wc-in]').forEach((b) => b.classList.remove('is-picked'));
          btn.classList.add('is-picked');
          const inInp = card.querySelector('#c-wc-in');
          inInp.value = btn.dataset.wcIn;
          inInp.classList.remove('nriti-input-just-picked');
          void inInp.offsetWidth;
          inInp.classList.add('nriti-input-just-picked');
        };
      });
      card.querySelector('#c-wc-save').onclick = () => {
        const canDo = card.querySelector('#c-wc-in').value.trim();
        const park = card.querySelector('#c-wc-out').value.trim();
        if (!canDo && !park) return;
        const updated = [{ ts: Date.now(), technique: 'Worry Sort', summary: `Control: ${canDo} · Parked: ${park}` }, ...(state.therapyLogs || [])];
        setState({ therapyLogs: updated }, { silent: true });
        card.querySelector('#c-wc-status').textContent = 'Sorted and parked. Checking in with Nriti…';
        submitText(`I sorted my thoughts — In my control: "${canDo}" | Parked: "${park}"`);
      };
      card.querySelector('#c-wc-paper').onclick = () => {
        setState({ learnTab: 'paper', paperPromptId: 'control_circles', activeCustomAction: { type: 'worry_control', ...custom } });
        onNavigate('learn');
      };
      card.querySelector('#c-wc-full').onclick = () => {
        setState({ learnTab: 'toolkit', therapyTool: 'worry_control', focusTarget: 'th-detail', activeCustomAction: { type: 'worry_control', ...custom } });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'sleep_music') {
      card.innerHTML = `
        <strong class="calm-card-title">Soothing 60 BPM sleep music &amp; voice mode</strong>
        <p style="margin:0">Turn on offline rain, ocean, or singing-bowl soundscapes—and even loop affirmations in your own voice.</p>
        <div class="row">
          <button type="button" class="primary calm-tap-hero" id="act-open-sleep">Take me straight to Sleep Music →</button>
        </div>
      `;
      card.querySelector('#act-open-sleep').onclick = () => {
        setState({ learnTab: 'sleep', focusTarget: 'sleep-card' });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'mirror' || action.type === 'inkblot' || action.type === 'tests') {
      const targetTab = action.type === 'mirror' ? 'toolkit' : 'tests';
      card.innerHTML = `
        <strong class="calm-card-title">${action.type === 'mirror' ? 'Gentle Mirror & Daily Affirmation Activity' : action.type === 'inkblot' ? 'Quiet Inkblot Reflection' : '2-minute Check-in (how heavy things feel)'}</strong>
        <div class="row">
          <button type="button" class="primary calm-tap-hero" id="act-open-target">Take me straight there →</button>
        </div>
      `;
      card.querySelector('#act-open-target').onclick = () => {
        setState({
          learnTab: targetTab,
          focusTarget: action.type === 'mirror' ? 'mirror-card' : null,
        });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'defusion') {
      const bubbles = [
        custom.prefillB || 'I’m falling behind everyone',
        ...(Array.isArray(custom.chipsPrimary) ? custom.chipsPrimary : ['What if this ruins everything?']),
      ].filter(Boolean).slice(0, 2);
      card.innerHTML = `
        <div class="between">
          <strong class="calm-card-title">${esc(custom.headline || 'Float & release sticky thoughts')}</strong>
          <span class="badge">Tap bubbles</span>
        </div>
        <div class="stream-pond" style="min-height:8.5rem">
          ${bubbles.map((b) => `<button type="button" class="stream-bubble">${esc(b)}</button>`).join('')}
        </div>
        <div class="row">
          <button type="button" class="ghost" id="c-df-full">Float custom thought →</button>
        </div>
      `;
      card.querySelectorAll('.stream-bubble').forEach((b) => {
        b.onclick = () => {
          if (b.classList.contains('is-released')) return;
          const orig = b.textContent;
          b.classList.add('is-released');
          b.textContent = '✧ Passing cloud — just a thought';
          playTherapyBell('release', soundFxEnabled);
          setState({ therapyLogs: [{ ts: Date.now(), technique: 'ACT Thought Stream', summary: orig }, ...(state.therapyLogs || [])] }, { silent: true });
        };
      });
      card.querySelector('#c-df-full').onclick = () => {
        setState({ learnTab: 'toolkit', therapyTool: 'defusion', focusTarget: 'th-detail', activeCustomAction: { type: 'defusion', ...custom } });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'butterfly_tap') {
      let taps = 0;
      let side = 'left';
      card.innerHTML = `
        <div class="between">
          <strong class="calm-card-title">${esc(custom.headline || 'Butterfly Wing Bilateral Tap')}</strong>
          <span class="badge" id="c-bf-cnt">0 / 16 taps</span>
        </div>
        <p style="margin:0">${esc(custom.step1 || 'Tap alternating wings slowly left-right while exhaling gently.')}</p>
        <div class="grid-2">
          <button type="button" class="butterfly-wing is-next" id="c-bf-l" style="min-height:84px">🦋 Left</button>
          <button type="button" class="butterfly-wing" id="c-bf-r" style="min-height:84px">🦋 Right</button>
        </div>
        <button type="button" class="ghost" id="c-bf-full">Open full guided rhythm →</button>
      `;
      const hit = (w) => {
        taps += 1;
        card.querySelector('#c-bf-cnt').textContent = `${taps} / 16 taps`;
        playTherapyBell(w === 'left' ? 'wingLeft' : 'wingRight', soundFxEnabled);
        side = w === 'left' ? 'right' : 'left';
        card.querySelector('#c-bf-l').classList.toggle('is-next', side === 'left');
        card.querySelector('#c-bf-r').classList.toggle('is-next', side === 'right');
        if (taps === 16) {
          playTherapyBell('complete', soundFxEnabled);
          setState({ therapyLogs: [{ ts: Date.now(), technique: 'Butterfly Wing Tap', summary: 'Completed 16 bilateral taps inline.' }, ...(state.therapyLogs || [])] }, { silent: true });
        }
      };
      card.querySelector('#c-bf-l').onclick = () => hit('left');
      card.querySelector('#c-bf-r').onclick = () => hit('right');
      card.querySelector('#c-bf-full').onclick = () => {
        setState({ learnTab: 'toolkit', therapyTool: 'butterfly_tap', focusTarget: 'th-detail', activeCustomAction: { type: 'butterfly_tap', ...custom } });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'radical_acceptance') {
      let pct = 0;
      let holdInt = null;
      const choices = Array.isArray(custom.chipsSecondary) && custom.chipsSecondary.length ? custom.chipsSecondary : ['Mute the chat for tonight', 'Sleep & protect my peace', 'Journal on paper tomorrow'];
      card.innerHTML = `
        <div class="between">
          <strong class="calm-card-title">${esc(custom.headline || 'Set down fighting what already happened')}</strong>
          <span class="badge">Hold 3s</span>
        </div>
        <p style="margin:0">${esc(custom.step1 || 'You don’t have to like what happened—press & hold to acknowledge tonight’s reality and reclaim your energy.')}</p>
        <button type="button" class="stone-hold-btn" id="c-ra-stone">
          <span class="stone-fill" id="c-ra-fill"></span>
          <span id="c-ra-txt">Hold 3s to set the weight down…</span>
        </button>
        <div class="calm-choice-chips">${choices.map((ch) => `<button type="button" class="calm-choice-chip" data-ra-pick="${esc(ch)}">${esc(ch)}</button>`).join('')}</div>
        <button type="button" class="ghost" id="c-ra-full">Open full check-in →</button>
      `;
      const stone = card.querySelector('#c-ra-stone');
      const fill = card.querySelector('#c-ra-fill');
      const txt = card.querySelector('#c-ra-txt');
      const resetStone = () => {
        clearInterval(holdInt);
        if (pct < 100) {
          pct = 0;
          fill.style.width = '0%';
        }
      };
      stone.addEventListener('pointerdown', () => {
        if (pct >= 100) return;
        clearInterval(holdInt);
        holdInt = setInterval(() => {
          pct = Math.min(100, pct + 5);
          fill.style.width = `${pct}%`;
          if (pct >= 100) {
            clearInterval(holdInt);
            txt.textContent = 'Set down cleanly ✓ — pick 1 peaceful move below';
            playTherapyBell('release', soundFxEnabled);
          }
        }, 120);
      });
      stone.addEventListener('pointerup', resetStone);
      stone.addEventListener('pointerleave', resetStone);
      card.querySelectorAll('[data-ra-pick]').forEach((b) => {
        b.onclick = () => {
          playTherapyBell('complete', soundFxEnabled);
          setState({ therapyLogs: [{ ts: Date.now(), technique: 'Radical Acceptance', summary: b.dataset.raPick }, ...(state.therapyLogs || [])] }, { silent: true });
          submitText(`I set down fighting it — next peaceful boundary: "${b.dataset.raPick}"`);
        };
      });
      card.querySelector('#c-ra-full').onclick = () => {
        setState({ learnTab: 'toolkit', therapyTool: 'radical_acceptance', focusTarget: 'th-detail', activeCustomAction: { type: 'radical_acceptance', ...custom } });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'grounding') {
      const SENSES = ['5 See', '4 Feel', '3 Hear', '2 Smell', '1 Breath'];
      card.innerHTML = `
        <div class="between">
          <strong class="calm-card-title">${esc(custom.headline || '5-4-3-2-1 Room Sensory Anchor')}</strong>
          <span class="badge" id="c-gr-cnt">0 / 5</span>
        </div>
        <p style="margin:0">${esc(custom.step1 || 'Tap each badge as your eyes, hands, ears, and breath notice your real room right now:')}</p>
        <div class="calm-choice-chips">
          ${SENSES.map((s, i) => `<button type="button" class="calm-choice-chip" data-cgr="${i}">${s}</button>`).join('')}
        </div>
        <button type="button" class="ghost" id="act-open-grounding">Open full step-by-step Safari →</button>
      `;
      let hits = 0;
      card.querySelectorAll('[data-cgr]').forEach((b) => {
        b.onclick = () => {
          if (b.classList.contains('is-picked')) return;
          b.classList.add('is-picked');
          hits += 1;
          card.querySelector('#c-gr-cnt').textContent = `${hits} / 5`;
          playTherapyBell(hits === 5 ? 'complete' : 'step', soundFxEnabled);
        };
      });
      card.querySelector('#act-open-grounding').onclick = () => {
        setState({ learnTab: 'toolkit', therapyTool: 'grounding', focusTarget: 'th-detail', activeCustomAction: { type: 'grounding', ...custom } });
        onNavigate('learn');
      };
      return card;
    }

    const STUDIO_TYPES = new Set([
      'tipp',
      'opposite_action',
      'values_compass',
      'somatic_shake',
    ]);
    if (STUDIO_TYPES.has(action.type)) {
      const meta = {
        tipp: {
          title: 'Cool down intense panic fast',
          why: '1) Splash cool water on your face or wrists  2) Walk briskly or shake out arms for 30s  3) Exhale slower than you inhale (4s in, 6s out).',
        },
        opposite_action: {
          title: 'Take one tiny safe step out',
          why: 'If you are safe and embarrassment makes you want to hide completely: sit up, drink water, or send a 1-line check-in to someone safe.',
        },
        radical_acceptance: {
          title: 'Stop fighting what already happened',
          why: 'You don’t have to like what happened—just acknowledge "This happened today, now what protects my peace next?"',
        },
        defusion: {
          title: 'Unstick a thought stuck on repeat',
          why: 'Put that nagging thought inside a floating bubble and watch it pop or drift past instead of wrestling it.',
        },
        values_compass: {
          title: 'Pick one tiny steady direction',
          why: 'Forget fixing the whole year—choose just one small area today (rest, one small task, or calling someone).',
        },
        butterfly_tap: {
          title: 'Butterfly Wing Bilateral Tap',
          why: 'Cross arms on your chest and tap left-right slowly to help shaky panic and shock settle steadily.',
        },
        somatic_shake: {
          title: '30-Sec Adrenaline Shake-Out',
          why: 'Gently shaking out your hands and shoulders discharges exam freeze and trapped restlessness.',
        },
      };
      const info = meta[action.type] || { title: 'Step-by-step calming guide', why: 'Follow these gentle steps right at your own pace.' };
      const titleText = custom.headline || info.title;
      const bodyText = custom.step1 || info.why;
      const starterPills = Array.isArray(custom.chipsPrimary) ? custom.chipsPrimary : [];
      card.innerHTML = `
        <div class="between">
          <strong class="calm-card-title">${esc(titleText)}</strong>
          <span class="badge">Tailored to you</span>
        </div>
        <p style="margin:0">${esc(bodyText)}</p>
        ${
          starterPills.length > 0
            ? `<div class="calm-choice-chips">${starterPills
                .map((p) => `<button type="button" class="calm-choice-chip" data-st-pill="${esc(p)}">${esc(p)}</button>`)
                .join('')}</div>`
            : ''
        }
        <div class="row">
          <button type="button" class="primary calm-tap-hero" id="act-open-studio">Open customized tool →</button>
        </div>
      `;
      card.querySelectorAll('[data-st-pill]').forEach((btn) => {
        btn.onclick = () => {
          setState({
            learnTab: 'toolkit',
            therapyTool: action.type,
            focusTarget: 'th-detail',
            activeCustomAction: { type: action.type, ...custom, pickedPrompt: btn.dataset.stPill },
          });
          onNavigate('learn');
        };
      });
      card.querySelector('#act-open-studio').onclick = () => {
        setState({ learnTab: 'toolkit', therapyTool: action.type, focusTarget: 'th-detail', activeCustomAction: { type: action.type, ...custom } });
        onNavigate('learn');
      };
      return card;
    }

    if (action.type === 'grounding' || action.type === 'timer') {
      const isGrounding = action.type === 'grounding';
      card.innerHTML = `
        <strong class="calm-card-title">${isGrounding ? '5-4-3-2-1 Sensory Room Safari' : 'Break Study Freeze (Timer + Focus Games)'}</strong>
        <p style="margin:0">${isGrounding ? 'Tap 5 things you see, 4 you feel, 3 you hear, 2 you smell, and 1 calm breath right around your room.' : 'Zero willpower? Spark your focus with 8 bite-sized dopamine games, or shrink work to one tiny 5-minute step.'}</p>
        <div class="row">
          <button type="button" class="primary calm-tap-hero" id="act-open-toolkit">${isGrounding ? 'Start Sensory Safari →' : 'Open 5-min Study Timer →'}</button>
          ${!isGrounding ? `<button type="button" class="calm-tap-hero" id="act-open-games">🎮 Wake up brain: 8 Focus Games →</button>` : ''}
        </div>
      `;
      card.querySelector('#act-open-toolkit').onclick = () => {
        setState({
          learnTab: 'toolkit',
          ...(isGrounding ? { therapyTool: 'grounding', focusTarget: 'th-detail' } : { focusTarget: 'task-breaker-card' }),
        });
        onNavigate('learn');
      };
      const gamesBtn = card.querySelector('#act-open-games');
      if (gamesBtn) {
        gamesBtn.onclick = () => {
          setState({ learnTab: 'games', focusTarget: 'games-stage' });
          onNavigate('learn');
        };
      }
      return card;
    }

    if (action.type === 'offline_help') {
      card.innerHTML = `
        <strong class="calm-card-title">Free 24/7 help &amp; breathing (works offline)</strong>
        <p style="margin:0">Even without internet, real people can pick up right now—or open the offline calm toolkit below:</p>
        <a class="call" href="tel:14416">Call Tele-MANAS 14416 (24/7 Free)</a>
        <div class="grid-2">
          <a class="call" href="tel:112" style="margin:0">Emergency 112</a>
          <a class="ext-btn" href="tel:+919999666555">Vandrevala 24/7</a>
        </div>
        <div class="row">
          <button type="button" class="primary" id="act-off-breathe">Start 1-min breathing →</button>
          <button type="button" class="ghost" id="act-off-help">Open Get Help →</button>
        </div>
      `;
      card.querySelector('#act-off-breathe').onclick = () => {
        setState({ learnTab: 'toolkit', therapyTool: 'cyclic_sigh', focusTarget: 'th-detail' });
        onNavigate('learn');
      };
      card.querySelector('#act-off-help').onclick = () => onNavigate('help');
      return card;
    }

    // 'help' — independent, real free & affordable platforms right inside Chat
    card.innerHTML = `
      <strong>Real, affordable people — no college needed</strong>
      <p style="margin:0">Reach free listening lines or low-cost Indian therapy platforms directly:</p>
      <div class="row">
        <a class="ext-btn" href="https://tangentmhi.in/" target="_blank" rel="noopener noreferrer">Tangent (₹100+ PWYW) ↗</a>
        <a class="ext-btn" href="https://mindara.in/" target="_blank" rel="noopener noreferrer">Mindara (₹200+) ↗</a>
        <a class="ext-btn" href="https://pauseforperspective.com/" target="_blank" rel="noopener noreferrer">Pause (Free trainee) ↗</a>
        <a class="ext-btn" href="https://icallhelpline.org/" target="_blank" rel="noopener noreferrer">iCall (Free) ↗</a>
        <a class="ext-btn" href="https://www.mindpeers.co/" target="_blank" rel="noopener noreferrer">MindPeers (₹500+) ↗</a>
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
    stopInlineTimer();
    playMoodChatSound(theme, 'send', soundFxEnabled);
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
      playMoodChatSound(theme, 'receive', soundFxEnabled);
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
        offlineStep: res.offlineStep || state.offlineStep,
        suggestBridgeNote: Boolean(res.suggestBridgeNote),
        gentleWrapUp: Boolean(res.gentleWrapUp),
        dailyNudge: Boolean(res.dailyNudge),
      });
      if (res.openUrgentModal) {
        onOpenHelp(res.reply);
      }
    } catch (err) {
      if (err?.status === 401 && /sign in/i.test(err.message || '')) {
        setState({ isTyping: false, token: null, currentRoute: 'welcome' });
        onNavigate('welcome');
        return;
      }
      const isPanic = /\b(panic|breathe|breathing|scared|heart\s*racing)\b/i.test(text);
      setState({
        isTyping: false,
        messages: [
          ...nextMsgs,
          {
            sender: 'assistant',
            text: isPanic
              ? "Chat is offline right now—start this 1-minute breathing reset immediately, or tap Get Help (Tele-MANAS 14416 / 112)."
              : 'Chat is unreachable offline right now. You can call Tele-MANAS 14416 or 112 anytime, or use offline breathing tools below.',
            suggestedAction: isPanic ? { type: 'cyclic_sigh', autoStart: true } : { type: 'offline_help', autoStart: false },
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
      section.querySelector('#wrap-feedback').textContent = 'Recorded (without personal details). Go live this offline—you can close Nriti now.';
    };
  }

  const pocketBtn = section.querySelector('#btn-chat-pocket');
  if (pocketBtn) {
    pocketBtn.onclick = () => {
      downloadLockScreenCard({
        theme: state.theme || 'monsoon',
        steps: [
          `1. ${state.offlineStep || 'Step away from your screen for 5 minutes.'}`,
          '2. Two quick inhales nose → slow long exhale mouth.',
          '3. Drop shoulders. Text one real person you trust.',
        ],
      });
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
      stopInlineTimer();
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
        history: (state.messages || [])
          .filter((m) => m && typeof m.text === 'string')
          .slice(-16)
          .map((m) => ({ sender: m.sender, text: m.text, riskLevel: m.riskLevel })),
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
  section.querySelector('#bridge-pdf').onclick = () => {
    const content = section.querySelector('#bridge-text').value;
    const ok = downloadTherapistPdf({ state, summaryText: content });
    section.querySelector('#bridge-status').textContent = ok ? 'PDF session report downloaded (.pdf).' : 'Could not create PDF—use Download .txt.';
  };
  const bridgeAddTh = section.querySelector('#bridge-add-th');
  if (bridgeAddTh) {
    bridgeAddTh.onclick = () => onNavigate('help');
  }
  const bridgeWa = section.querySelector('#bridge-wa');
  if (bridgeWa) {
    bridgeWa.onclick = () => {
      const digits = String(state.myTherapist?.phone || '').replace(/\D/g, '');
      const waNum = digits.length === 10 ? `91${digits}` : digits;
      const body = section.querySelector('#bridge-text').value.slice(0, 1400);
      window.open(`https://wa.me/${waNum}?text=${encodeURIComponent(body)}`, '_blank', 'noopener,noreferrer');
    };
  }
  const bridgeMail = section.querySelector('#bridge-email');
  if (bridgeMail) {
    bridgeMail.onclick = () => {
      const email = state.myTherapist?.email || '';
      const body = section.querySelector('#bridge-text').value;
      window.location.href = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent('Session prep summary')}&body=${encodeURIComponent(body)}`;
    };
  }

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
