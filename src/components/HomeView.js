import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState } from '../lib/state.js';
import { startListening, isSpeechRecognitionSupported } from '../lib/voice.js';

const TOPIC_CHIPS = [
  { id: 'studies', label: { en: 'Studies & exams', hi: 'पढ़ाई और परीक्षा', hinglish: 'Padhai aur exams' }, prompt: 'I am overwhelmed with studies and exams.' },
  { id: 'cant-start', label: { en: 'Can’t start', hi: 'शुरू नहीं हो पा रहा', hinglish: 'Shuru nahi ho raha' }, prompt: "I can't even start my work today." },
  { id: 'loneliness', label: { en: 'Loneliness', hi: 'अकेलापन', hinglish: 'Akelapan' }, prompt: 'I feel like I have no one here on campus.' },
  { id: 'relationships', label: { en: 'Relationships', hi: 'रिश्ते', hinglish: 'Relationships' }, prompt: 'I am struggling with a relationship or family pressure.' },
  { id: 'sleep', label: { en: 'Sleep', hi: 'नींद', hinglish: 'Neend' }, prompt: "I'm up till 4 AM and cannot sleep." },
  { id: 'worth', label: { en: 'Self-worth', hi: 'आत्म-संदेह', hinglish: 'Self-doubt' }, prompt: 'I feel like everyone is better than me.' },
];

const TABOO_CARDS = [
  { id: 'consent', label: { en: 'Was that consent?', hi: 'क्या वह सहमति थी?', hinglish: 'Kya woh consent tha?' }, prompt: 'I want to understand consent and boundaries.' },
  { id: 'harassment', label: { en: 'Harassment or blackmail', hi: 'उत्पीड़न या ब्लैकमेल', hinglish: 'Harassment ya blackmail' }, prompt: 'Someone is harassing or pressuring me on campus.' },
  { id: 'sexual-health', label: { en: 'Body & sexual health', hi: 'शरीर और यौन स्वास्थ्य', hinglish: 'Body aur sexual health' }, prompt: 'I have a question about periods, contraception, or sexual health.' },
];

export function renderHomeView({ state, onNavigate, onOpenHelp }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';
  const name = state.user?.nickname || 'friend';
  const examOn = Boolean(state.user?.examSeasonMode);

  section.innerHTML = `
    <figure class="plate-frame">
      <img src="/assets/plate-home.jpg" alt="An arched window opening onto quiet hills at dusk with a small clay lamp on the sill" />
    </figure>
    <h1>${t(lang, 'homeGreeting', name)}</h1>
    <div class="journal-flourish" aria-hidden="true">
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 19c3-8 8-12 14-14-1 7-5 12-14 14Z"/><path d="M6 19c-1-3-1-6 0-9"/></svg>
    </div>
    <p class="muted" style="text-align:center">${t(lang, 'homeSub')}</p>
    ${
      examOn
        ? `<div class="banner-notice banner-moss">
            <strong>${t(lang, 'examBannerTitle')}</strong>
            <p style="margin:0.25rem 0 0">${t(lang, 'examBannerBody')}</p>
            <p class="muted" style="margin:0.25rem 0 0">${state.college?.name || ''}: ${state.college?.examStart || ''} – ${state.college?.examEnd || ''}</p>
          </div>`
        : ''
    }
    <div class="chips" id="topic-chips" aria-label="Common topics"></div>
    <form id="home-quick-form" class="stack">
      <div class="row">
        <input id="home-quick-input" style="flex:1 1 14rem" aria-label="Write what is on your mind" placeholder="${t(lang, 'talkPlaceholder')}" />
        ${isSpeechRecognitionSupported() ? `<button type="button" id="home-mic">${t(lang, 'micBtn')}</button>` : ''}
      </div>
      <button type="submit" class="primary">${t(lang, 'sendBtn')}</button>
    </form>
    <div class="tulsi-divider" aria-hidden="true"></div>
    <h2 style="font-size:1.15rem">${t(lang, 'tabooTitle')}</h2>
    <div class="chips" id="taboo-chips"></div>
    <div class="card">
      <div class="between">
        <span><strong>No-AI tools</strong> — breathing, self-tests &amp; helplines</span>
        <button type="button" id="home-open-learn">${t(lang, 'navLearn')}</button>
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
      const minPause = new Promise((r) => setTimeout(r, 420));
      const [res] = await Promise.all([api.sendMessage({ sessionId, text, topic: topicId }), minPause]);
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

  section.querySelector('#home-open-learn').onclick = () => onNavigate('learn');

  return section;
}
