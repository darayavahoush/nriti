/**
 * Offline 60 BPM Sedative Sleep Music + Distinct Ambient Soundscapes
 * + Local Voice Affirmation Mixer.
 * Grounded in sleep-music research (Jespersen et al. Cochrane; Trahan et al.; Dickson & Schubert).
 */

let audioCtx = null;
let masterGain = null;
let activeNodes = [];
let beatInterval = null;
let fxInterval = null;
let fadeTimeout = null;
let affirmationInterval = null;
let activeAudioEl = null;
let isPlaying = false;
let currentModeName = '';

export const AMBIENT_MODES = [
  { id: 'monsoon_rain', label: 'Monsoon Verandah Rain & Soft Thunder', desc: 'Gentle rain pitter-patter with warm distant thunder rumble' },
  { id: 'pad60', label: '60 BPM Warm Harmonic Pad + Rain', desc: 'Research-backed 60 BPM slow chord swells over light rain' },
  { id: 'ocean_waves', label: 'Slow Ocean Tide (Breathing Wave)', desc: '10-second gentle tide swells synced to calm exhales' },
  { id: 'forest_night', label: 'Evening Breeze & Distant Crickets', desc: 'Soft wind through leaves with faint warm night crickets' },
  { id: 'brown_noise', label: 'Deep Warm Brown Noise', desc: 'Smooth low-frequency sound blanket to mask hostel/street noise' },
  { id: 'tanpura_drone', label: 'Evening Tanpura Fifth Drone', desc: 'Meditative Sa–Pa harmonic drone with gentle breathing swell' },
];

export function getSleepAudioStatus() {
  return { isPlaying, currentModeName };
}

function createNoiseBuffer(ctx, type = 'brown', seconds = 5) {
  const bufferSize = ctx.sampleRate * seconds;
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
  const output = buffer.getChannelData(0);
  if (type === 'brown') {
    let lastOut = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      output[i] = (lastOut + 0.02 * white) / 1.02;
      lastOut = output[i];
      output[i] *= 2.6;
    }
  } else {
    // Pink-ish noise for rain/wind shimmer
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < bufferSize; i++) {
      const white = Math.random() * 2 - 1;
      b0 = 0.99765 * b0 + white * 0.099046;
      b1 = 0.96300 * b1 + white * 0.2965164;
      b2 = 0.57000 * b2 + white * 1.0526913;
      output[i] = (b0 + b1 + b2 + white * 0.1848) * 0.14;
    }
  }
  return buffer;
}

function addLoopedNoise(ctx, dest, type, filterType, freq, gainVal) {
  const src = ctx.createBufferSource();
  src.buffer = createNoiseBuffer(ctx, type, 5);
  src.loop = true;

  const filter = ctx.createBiquadFilter();
  filter.type = filterType;
  filter.frequency.setValueAtTime(freq, ctx.currentTime);

  const g = ctx.createGain();
  g.gain.setValueAtTime(gainVal, ctx.currentTime);

  src.connect(filter);
  filter.connect(g);
  g.connect(dest);
  src.start();
  activeNodes.push(src);
  return { src, filter, gain: g };
}

export function startSleepMusic({
  mode = 'monsoon_rain',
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
  masterGain.gain.exponentialRampToValueAtTime(0.36, audioCtx.currentTime + 2.2);
  masterGain.connect(audioCtx.destination);

  currentModeName = AMBIENT_MODES.find((m) => m.id === mode)?.label || mode;

  if (mode === 'monsoon_rain') {
    // Soft rain shimmer + warm brown roof bed + occasional gentle distant thunder swell
    addLoopedNoise(ctxOr(), masterGain, 'pink', 'bandpass', 1100, 0.22);
    addLoopedNoise(ctxOr(), masterGain, 'brown', 'lowpass', 340, 0.34);

    // Subtle raindrop plinks
    fxInterval = setInterval(() => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      if (Math.random() < 0.65) {
        const now = audioCtx.currentTime;
        const drop = audioCtx.createOscillator();
        const dg = audioCtx.createGain();
        drop.type = 'sine';
        drop.frequency.setValueAtTime(750 + Math.random() * 650, now);
        drop.frequency.exponentialRampToValueAtTime(420, now + 0.09);
        dg.gain.setValueAtTime(0.0001, now);
        dg.gain.linearRampToValueAtTime(0.025, now + 0.015);
        dg.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        drop.connect(dg);
        dg.connect(masterGain);
        drop.start(now);
        drop.stop(now + 0.12);
      }
      // Occasional soft distant thunder roll
      if (Math.random() < 0.12) {
        const now = audioCtx.currentTime;
        const rumble = audioCtx.createBufferSource();
        rumble.buffer = createNoiseBuffer(audioCtx, 'brown', 4);
        const lp = audioCtx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(110, now);
        const rg = audioCtx.createGain();
        rg.gain.setValueAtTime(0.001, now);
        rg.gain.linearRampToValueAtTime(0.28, now + 1.2);
        rg.gain.exponentialRampToValueAtTime(0.001, now + 3.8);
        rumble.connect(lp);
        lp.connect(rg);
        rg.connect(masterGain);
        rumble.start(now);
        rumble.stop(now + 3.9);
      }
    }, 900);
  } else if (mode === 'ocean_waves') {
    // Pink/brown ocean noise modulated slowly by 0.1 Hz LFO (10s wave cycle)
    const bed = addLoopedNoise(ctxOr(), masterGain, 'brown', 'lowpass', 480, 0.25);
    const foam = addLoopedNoise(ctxOr(), masterGain, 'pink', 'bandpass', 680, 0.09);

    const lfo = audioCtx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.1, audioCtx.currentTime); // 10 seconds per wave
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.setValueAtTime(0.16, audioCtx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(bed.gain.gain);
    lfoGain.connect(foam.gain.gain);
    lfo.start();
    activeNodes.push(lfo);
  } else if (mode === 'forest_night') {
    // Gentle breeze + soft high harmonic cricket pulse
    addLoopedNoise(ctxOr(), masterGain, 'brown', 'lowpass', 300, 0.16);
    addLoopedNoise(ctxOr(), masterGain, 'pink', 'bandpass', 520, 0.07);

    fxInterval = setInterval(() => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      const now = audioCtx.currentTime;
      for (let i = 0; i < 3; i++) {
        const osc = audioCtx.createOscillator();
        const cg = audioCtx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(3450 + (i % 2) * 80, now + i * 0.09);
        cg.gain.setValueAtTime(0.0001, now + i * 0.09);
        cg.gain.linearRampToValueAtTime(0.014, now + i * 0.09 + 0.02);
        cg.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.09 + 0.07);
        osc.connect(cg);
        cg.connect(masterGain);
        osc.start(now + i * 0.09);
        osc.stop(now + i * 0.09 + 0.08);
      }
    }, 2400);
  } else if (mode === 'brown_noise') {
    addLoopedNoise(ctxOr(), masterGain, 'brown', 'lowpass', 260, 0.45);
  } else {
    // pad60 or tanpura_drone
    const warmFilter = audioCtx.createBiquadFilter();
    warmFilter.type = 'lowpass';
    warmFilter.frequency.setValueAtTime(620, audioCtx.currentTime);
    warmFilter.connect(masterGain);

    if (mode === 'pad60') {
      addLoopedNoise(ctxOr(), warmFilter, 'brown', 'lowpass', 320, 0.1);
    }

    const chords =
      mode === 'tanpura_drone'
        ? [
            [130.81, 196.0, 261.63],
            [130.81, 196.0, 293.66],
          ]
        : [
            [174.61, 220.0, 261.63],
            [130.81, 196.0, 261.63],
            [146.83, 220.0, 261.63],
            [164.81, 196.0, 246.94],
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
        osc.type = mode === 'tanpura_drone' ? 'triangle' : 'sine';
        osc.frequency.setValueAtTime(freq, now);

        noteGain.gain.setValueAtTime(0.0001, now);
        noteGain.gain.linearRampToValueAtTime(0.11, now + 1.5);
        noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 4.0);

        osc.connect(noteGain);
        noteGain.connect(warmFilter);
        osc.start(now);
        osc.stop(now + 4.05);
      });
    };

    playSwell();
    beatInterval = setInterval(playSwell, 4000);
  }

  // Layer personal voice affirmations gently every 18 seconds
  if (playAffirmations && affirmations.length > 0) {
    let affIdx = 0;
    const playNextAff = () => {
      if (!isPlaying || affirmations.length === 0) return;
      const item = affirmations[affIdx % affirmations.length];
      affIdx += 1;
      if (item?.dataUrl) {
        try {
          if (activeAudioEl) activeAudioEl.pause();
          activeAudioEl = new Audio(item.dataUrl);
          activeAudioEl.volume = 0.72;
          activeAudioEl.play().catch(() => {});
        } catch {
          // Ignore playback interruption
        }
      }
    };
    setTimeout(playNextAff, 2000);
    affirmationInterval = setInterval(playNextAff, 18000);
  }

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

function ctxOr() {
  return audioCtx;
}

export function stopSleepMusic() {
  isPlaying = false;
  currentModeName = '';
  clearInterval(beatInterval);
  clearInterval(fxInterval);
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
  for (const n of activeNodes) {
    try {
      n.stop();
    } catch {
      // Ignore
    }
  }
  activeNodes = [];
  if (audioCtx) {
    try {
      audioCtx.close();
    } catch {
      // Ignore
    }
    audioCtx = null;
  }
}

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
