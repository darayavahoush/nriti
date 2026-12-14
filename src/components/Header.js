import { t } from '../i18n/strings.js';
import { getState, setState } from '../lib/state.js';
import { getSleepAudioStatus, startMoodAmbient } from '../lib/sleepAudio.js';
import { playMoodChatSound } from '../lib/soundFx.js';

const THEMES = [
  { id: 'monsoon', label: 'Monsoon' },
  { id: 'midnight', label: 'Starry Night' },
  { id: 'fantasy', label: 'Fantasy' },
  { id: 'goth', label: 'Velvet Goth' },
  { id: 'victorian', label: 'Victorian' },
  { id: 'gta', label: 'GTA Vice' },
  { id: 'kdrama', label: 'Seoul Dusk' },
  { id: 'vicedusk', label: 'Sunset Coast' },
  { id: 'chaiwood', label: 'Botanical' },
  { id: 'rdr', label: 'Frontier Camp' },
  { id: 'ghibli', label: 'Meadow Wind' },
  { id: 'cyberpunk', label: 'Neon Alley' },
];

export function renderHeader({ language, theme = 'monsoon', onOpenHelp, onOpenFeedback }) {
  const header = document.createElement('header');
  header.className = 'topbar';

  const left = document.createElement('div');
  left.className = 'topbar-meta';

  const exitBtn = document.createElement('button');
  exitBtn.type = 'button';
  exitBtn.id = 'quick-exit';
  exitBtn.className = 'ghost';
  exitBtn.textContent = t(language, 'quickExit');
  exitBtn.onclick = () => {
    window.location.replace('https://www.google.com');
  };

  const currentIdx = Math.max(
    0,
    THEMES.findIndex((th) => th.id === theme),
  );
  const nextTheme = THEMES[(currentIdx + 1) % THEMES.length];

  const themeBtn = document.createElement('button');
  themeBtn.type = 'button';
  themeBtn.className = 'icon-btn';
  themeBtn.setAttribute('aria-label', `Current mood: ${THEMES[currentIdx].label}. Tap to switch to ${nextTheme.label}.`);
  themeBtn.textContent = `Mood: ${THEMES[currentIdx].label}`;
  themeBtn.onclick = () => {
    const st = getState();
    playMoodChatSound(nextTheme.id, 'tap', st.soundFx !== false);
    if (getSleepAudioStatus().isPlaying) {
      startMoodAmbient(nextTheme.id);
    }
    setState({ theme: nextTheme.id });
  };

  const fbBtn = document.createElement('button');
  fbBtn.type = 'button';
  fbBtn.id = 'btn-open-feedback';
  fbBtn.className = 'icon-btn';
  fbBtn.textContent = 'Feedback';
  fbBtn.setAttribute('aria-label', 'Give quick pilot feedback');
  fbBtn.onclick = () => onOpenFeedback?.();

  left.append(exitBtn, themeBtn, fbBtn);

  const urgentBtn = document.createElement('button');
  urgentBtn.type = 'button';
  urgentBtn.className = 'urgent';
  urgentBtn.textContent = t(language, 'urgentHelp');
  urgentBtn.onclick = () => onOpenHelp();

  header.append(left, urgentBtn);
  return header;
}
