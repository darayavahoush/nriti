/**
 * Offline 60 BPM Sedative Sleep Music Synthesizer + Local Voice Affirmation Mixer.
 * Grounded in sleep-music research (60–80 BPM slow tempo, soft harmonic swells,
 * low-pass filtered pink/brown noise, no sharp percussion, gradual fade-out).
 */

let audioCtx = null;
let masterGain = null;
let noiseNode = null;
let beatInterval = null;
let fadeTimeout = null;
let affirmationInterval = null;
let activeAudioEl = null;
let isPlaying = false;

export function getSleepAudioStatus() {
  return { isPlaying };
}

function createBrownNoiseBuffer(ctx, seconds = 4) {
  const bufferSize = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = buffer.getChannelData(0);
  let lastOut = 0;
  for (let i = 0; i < bufferSize; i++) {
    const white = Math.random() * 2 - 1;
    output[i] = (lastOut + 0.02 * white) / 1.02;
    lastOut = output[i];
    output[i] *= 2.4;
  }
  return buffer;
}

/**
 * Starts soothing 60 BPM sleep soundscape + optional voice affirmations layered quietly.
 */
export function startSleepMusic({
  mode = 'pad60', // 'pad60' | 'rain60' | 'drone'
  minutes = 30,
  affirmations = [],
  playAffirmations = false,
  onStop,
} = {}) {
  stopSleepMusic();

  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;

  audioCtx = new AC();
  masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
  masterGain.gain.exponentialRampToValueAtTime(0.32, audioCtx.currentTime + 2.5);
  masterGain.connect(audioCtx.destination);

  // Soft low-pass filter for warm homely tone (no harsh high frequencies)
  const warmFilter = audioCtx.createBiquadFilter();
  warmFilter.type = 'lowpass';
  warmFilter.frequency.setValueAtTime(mode === 'rain60' ? 420 : 640, audioCtx.currentTime);
  warmFilter.connect(masterGain);

  if (mode === 'rain60' || mode === 'pad60') {
    // Gentle rain / brown noise bed
    const buf = createBrownNoiseBuffer(audioCtx, 4);
    noiseNode = audioCtx.createBufferSource();
    noiseNode.buffer = buf;
    noiseNode.loop = true;
    const noiseGain = audioCtx.createGain();
    noiseGain.gain.setValueAtTime(mode === 'rain60' ? 0.24 : 0.07, audioCtx.currentTime);
    noiseNode.connect(noiseGain);
    noiseGain.connect(warmFilter);
    noiseNode.start();
  }

  // 60 BPM = 1 beat per 1000ms; play gentle 4-second chord swells aligned to 60 BPM
  const chords =
    mode === 'drone'
      ? [
          [130.81, 196.0, 261.63], // C3 - G3 - C4 calm tanpura-inspired fifth
          [130.81, 196.0, 293.66],
        ]
      : [
          [174.61, 220.0, 261.63], // Fmaj
          [130.81, 196.0, 261.63], // Csus2/C
          [146.83, 220.0, 261.63], // Dm7
          [164.81, 196.0, 246.94], // Em7
        ];

  let chordIdx = 0;
  const playSwell = () => {
    if (!audioCtx || audioCtx.state === 'closed') return;
    const now = audioCtx.currentTime;
    const notes = chords[chordIdx % chords.length];
    chordIdx += 1;

    notes.forEach((freq) => {
      const osc = audioCtx.createOscillator();
      const noteGain = audioCtx.createGain();
      osc.type = mode === 'drone' ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, now);

      // 60 BPM aligned 4-beat (4.0s) slow legato envelope
      noteGain.gain.setValueAtTime(0.0001, now);
      noteGain.gain.linearRampToValueAtTime(mode === 'rain60' ? 0.06 : 0.11, now + 1.5);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.0);

      osc.connect(noteGain);
      noteGain.connect(warmFilter);
      osc.start(now);
      osc.stop(now + 4.05);
    });
  };

  playSwell();
  beatInterval = setInterval(playSwell, 4000); // Exactly 4 beats at 60 BPM

  // Play recorded personal affirmations softly every 18 seconds
  if (playAffirmations && affirmations.length > 0) {
    let affIdx = 0;
    const playNextAff = () => {
      if (!isPlaying || affirmations.length === 0) return;
      const item = affirmations[affIdx % affirmations.length];
      affIdx += 1;
      if (item?.dataUrl) {
        try {
          if (activeAudioEl) {
            activeAudioEl.pause();
          }
          activeAudioEl = new Audio(item.dataUrl);
          activeAudioEl.volume = 0.72;
          activeAudioEl.play().catch(() => {});
        } catch {
          // Ignore playback interruption
        }
      }
    };
    setTimeout(playNextAff, 2200);
    affirmationInterval = setInterval(playNextAff, 18000);
  }

  // Sleep timer fade-out
  const totalMs = Math.max(1, Number(minutes || 30)) * 60 * 1000;
  fadeTimeout = setTimeout(() => {
    if (masterGain && audioCtx && audioCtx.state !== 'closed') {
      masterGain.gain.exponentialRampToValueAtTime(0.0001, audioCtx.currentTime + 8);
    }
    setTimeout(() => {
      stopSleepMusic();
      onStop?.();
    }, 8200);
  }, Math.max(5000, totalMs - 8200));

  isPlaying = true;
  return true;
}

export function stopSleepMusic() {
  isPlaying = false;
  clearInterval(beatInterval);
  clearInterval(affirmationInterval);
  clearTimeout(fadeTimeout);
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
    } catch {
      // Ignore
    }
    activeAudioEl = null;
  }
  if (noiseNode) {
    try {
      noiseNode.stop();
    } catch {
      // Ignore
    }
    noiseNode = null;
  }
  if (audioCtx) {
    try {
      audioCtx.close();
    } catch {
      // Ignore
    }
    audioCtx = null;
  }
}

/**
 * Records a short local voice affirmation using MediaRecorder and converts to dataUrl
 * so it persists locally without any server upload.
 */
export async function createVoiceRecorder() {
  if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
    throw new Error('Voice recording is not supported in this browser.');
  }
  const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
  const recorder = new MediaRecorder(stream);
  const chunks = [];

  recorder.ondataavailable = (e) => {
    if (e.data && e.data.size > 0) chunks.push(e.data);
  };

  const stopPromise = new Promise((resolve) => {
    recorder.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      const blob = new Blob(chunks, { type: recorder.mimeType || 'audio/webm' });
      const reader = new FileReader();
      reader.onloadend = () => resolve(String(reader.result || ''));
      reader.readAsDataURL(blob);
    };
  });

  recorder.start();
  return {
    stop: () => {
      if (recorder.state !== 'inactive') recorder.stop();
      return stopPromise;
    },
  };
}
