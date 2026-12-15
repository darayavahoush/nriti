import { api } from '../lib/api.js';
import { getState, setState } from '../lib/state.js';
import { startListening, isSpeechRecognitionSupported } from '../lib/voice.js';

let dialogEl = null;

const RATINGS = [
  { id: 'love', label: 'Works great' },
  { id: 'confusing', label: 'Confusing' },
  { id: 'bug', label: 'Bug / Not working' },
  { id: 'idea', label: 'Suggestion' },
];

const CATEGORIES = ['General', 'Room & Stickers', 'Talk / AI', 'Get Help / Therapists', 'MANAS / Learn', 'Pen & Paper', 'Sleep Audio', 'Settings / Moods'];

export function ensureFeedbackDialog() {
  if (dialogEl) return dialogEl;
  dialogEl = document.createElement('dialog');
  dialogEl.id = 'feedback-dialog';
  dialogEl.setAttribute('aria-labelledby', 'fb-title');
  document.body.append(dialogEl);
  return dialogEl;
}

export function openFeedbackDialog() {
  const dlg = ensureFeedbackDialog();
  const state = getState();
  let selectedRating = 'idea';
  let selectedCategory =
    state.currentRoute === 'learn'
      ? 'MANAS / Learn'
      : state.currentRoute === 'chat'
        ? 'Talk / AI'
        : state.currentRoute === 'help'
          ? 'Get Help / Therapists'
          : state.currentRoute === 'settings'
            ? 'Settings / Moods'
            : 'General';
  let stopMic = null;

  dlg.innerHTML = `
    <div class="stack">
      <div class="between">
        <h2 id="fb-title" style="margin:0;text-align:left;font-size:1.3rem">Quick Pilot Feedback</h2>
        <button type="button" class="ghost" id="fb-close" style="min-height:48px">Close</button>
      </div>
      <p class="muted" style="margin:0">Tell us anything—broken buttons, confusing wording, or ideas. Screen: <strong>${escapeHtml(state.currentRoute || 'home')}</strong> (${escapeHtml(state.theme || 'monsoon')}).</p>

      <div class="chips" style="justify-content:flex-start" id="fb-ratings">
        ${RATINGS.map(
          (r) => `<button type="button" data-fb-rating="${r.id}" class="${r.id === selectedRating ? 'primary' : ''}">${r.label}</button>`,
        ).join('')}
      </div>

      <div class="chips" style="justify-content:flex-start" id="fb-cats">
        ${CATEGORIES.map(
          (c) => `<button type="button" data-fb-cat="${escapeHtml(c)}" class="${c === selectedCategory ? 'primary' : 'ghost'}" style="min-height:48px;font-size:0.88rem">${escapeHtml(c)}</button>`,
        ).join('')}
      </div>

      <textarea id="fb-text" rows="3" aria-label="Your feedback note" placeholder="What felt off, broke, or helped?"></textarea>

      <div class="row">
        <button type="button" class="primary" id="fb-send" style="flex:1">Send &amp; log feedback</button>
        ${isSpeechRecognitionSupported() ? `<button type="button" id="fb-mic">Speak</button>` : ''}
      </div>
      <p id="fb-status" class="muted" role="status" style="margin:0"></p>
    </div>
  `;

  dlg.querySelector('#fb-close').onclick = () => {
    stopMic?.();
    dlg.close();
  };

  dlg.querySelectorAll('[data-fb-rating]').forEach((btn) => {
    btn.onclick = () => {
      selectedRating = btn.dataset.fbRating;
      dlg.querySelectorAll('[data-fb-rating]').forEach((b) => {
        b.className = b.dataset.fbRating === selectedRating ? 'primary' : '';
      });
    };
  });

  dlg.querySelectorAll('[data-fb-cat]').forEach((btn) => {
    btn.onclick = () => {
      selectedCategory = btn.dataset.fbCat;
      dlg.querySelectorAll('[data-fb-cat]').forEach((b) => {
        b.className = b.dataset.fbCat === selectedCategory ? 'primary' : 'ghost';
      });
    };
  });

  const micBtn = dlg.querySelector('#fb-mic');
  if (micBtn) {
    micBtn.onclick = () => {
      if (stopMic) {
        stopMic();
        stopMic = null;
        micBtn.textContent = 'Speak';
        return;
      }
      micBtn.textContent = 'Listening…';
      stopMic = startListening({
        lang: state.language || 'en',
        onResult: (transcript) => {
          const area = dlg.querySelector('#fb-text');
          area.value = area.value ? `${area.value} ${transcript}` : transcript;
        },
        onError: () => {},
        onEnd: () => {
          stopMic = null;
          micBtn.textContent = 'Speak';
        },
      });
    };
  }

  dlg.querySelector('#fb-send').onclick = async () => {
    const sendBtn = dlg.querySelector('#fb-send');
    const status = dlg.querySelector('#fb-status');
    const msg = dlg.querySelector('#fb-text').value.trim();
    sendBtn.disabled = true;
    status.textContent = 'Logging feedback…';

    const payload = {
      rating: selectedRating,
      category: selectedCategory,
      message: msg,
      route: state.currentRoute || 'home',
      theme: state.theme || 'monsoon',
      language: state.language || 'en',
    };

    try {
      await api.submitFeedback(payload);
      status.textContent = 'Thank you—logged! Every note helps polish the pilot.';
    } catch {
      const localQueue = [{ ...payload, ts: Date.now() }, ...(state.pendingFeedback || [])];
      setState({ pendingFeedback: localQueue }, { silent: true });
      status.textContent = 'Saved on this device while offline.';
    }

    setTimeout(() => {
      if (dlg.open) dlg.close();
    }, 1100);
  };

  if (!dlg.open) dlg.showModal();
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
