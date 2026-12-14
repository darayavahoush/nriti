/**
 * Offline 60 BPM Sedative Sleep Music + 9 Mood-Specific Ambient Soundscapes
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
let currentModeId = '';

export const AMBIENT_MODES = [
  { id: 'monsoon_rain', label: 'Monsoon Verandah Rain & Soft Thunder', desc: 'Gentle rain pitter-patter with warm distant thunder rumble' },
  { id: 'chaiwood_garden', label: 'Botanical Conservatory Leaves & Birds', desc: 'Sunlit conservatory breeze, soft bird trills & warm tanpura hum' },
  { id: 'kdrama_cafe', label: 'Seoul Dusk Twilight Rain & Rhodes', desc: 'Cozy cafe window rain hush with slow electric piano chords' },
  { id: 'midnight_stars', label: 'Starry Night Wind & Celestial Bells', desc: 'Still midnight air with delicate shimmering star chimes' },
  { id: 'fantasy_enchanted', label: 'Fantasy Twilight Glade & Harp Swells', desc: 'Soft enchanted twilight breeze with gentle fairy harp chords' },
  { id: 'goth_velvet', label: 'Velvet Goth Sanctuary Drone & Night Rain', desc: 'Deep cathedral cello fifths over soft stained-glass rainfall' },
  { id: 'victorian_hearth', label: 'Victorian Parlour Hearth & Rainy Pane', desc: 'Warm fireplace ember crackles, steady rain & vintage parlour warmth' },
  { id: 'gta_synth', label: 'GTA Vice Palm Surf & Mellow Neon Pad', desc: 'Warm twilight coastal waves under a silky low-passed 80s synth pad' },
  { id: 'rdr_campfire', label: 'Frontier Campfire & Dusk Canyon Wind', desc: 'Crackling campfire embers, prairie breeze & warm frontier guitar plucks' },
  { id: 'ghibli_meadow', label: 'Studio Meadow Wind & Music-Box Breeze', desc: 'Sunlight clover meadow breeze with soothing pastoral celesta notes' },
  { id: 'cyber_rain', label: 'Neon Alley Ramen Rain & Sub Hum', desc: 'Steady late-night alley rain against warm ramen shop glass & low sub-hum' },
  { id: 'ocean_waves', label: 'Slow Ocean Tide (Sunset Coast)', desc: '10-second gentle tide swells synced to calm exhales' },
  { id: 'pad60', label: '60 BPM Warm Harmonic Pad + Rain', desc: 'Research-backed 60 BPM slow chord swells over light rain' },
  { id: 'forest_night', label: 'Evening Breeze & Distant Crickets', desc: 'Soft wind through leaves with faint warm night crickets' },
  { id: 'brown_noise', label: 'Deep Warm Brown Noise', desc: 'Smooth low-frequency sound blanket to mask hostel/street noise' },
  { id: 'tanpura_drone', label: 'Evening Tanpura Fifth Drone', desc: 'Meditative Sa–Pa harmonic drone with gentle breathing swell' },
];

export const THEME_AMBIENT_MAP = {
  monsoon: 'monsoon_rain',
  chaiwood: 'chaiwood_garden',
  kdrama: 'kdrama_cafe',
  midnight: 'midnight_stars',
  fantasy: 'fantasy_enchanted',
  goth: 'goth_velvet',
  victorian: 'victorian_hearth',
  gta: 'gta_synth',
  vicedusk: 'ocean_waves',
  rdr: 'rdr_campfire',
  ghibli: 'ghibli_meadow',
  cyberpunk: 'cyber_rain',
};

export function getMoodAmbientId(theme) {
  return THEME_AMBIENT_MAP[theme] || 'monsoon_rain';
}

export function getSleepAudioStatus() {
  return { isPlaying, playing: isPlaying, currentModeName, currentModeId };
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

function playTone(ctx, dest, freq, duration, type = 'sine', peakGain = 0.06, attack = 0.35, delay = 0) {
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(peakGain, now + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(g);
  g.connect(dest);
  osc.start(now);
  osc.stop(now + duration + 0.04);
}

export function startSleepMusic(opts = {}) {
  const options = typeof opts === 'string' ? { mode: opts } : opts || {};
  const {
    mode = 'monsoon_rain',
    minutes = 30,
    affirmations = [],
    playAffirmations = false,
    onStop,
  } = options;

  stopSleepMusic();

  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;

  audioCtx = new AC();
  if (audioCtx.state === 'suspended') audioCtx.resume().catch(() => {});
  masterGain = audioCtx.createGain();
  masterGain.gain.setValueAtTime(0.001, audioCtx.currentTime);
  masterGain.gain.exponentialRampToValueAtTime(0.36, audioCtx.currentTime + 1.8);
  masterGain.connect(audioCtx.destination);

  currentModeId = mode;
  currentModeName = AMBIENT_MODES.find((m) => m.id === mode)?.label || mode;

  if (mode === 'monsoon_rain') {
    addLoopedNoise(ctxOr(), masterGain, 'pink', 'bandpass', 1100, 0.22);
    addLoopedNoise(ctxOr(), masterGain, 'brown', 'lowpass', 340, 0.34);

    fxInterval = setInterval(() => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      if (Math.random() < 0.7) {
        const now = audioCtx.currentTime;
        const drop = audioCtx.createOscillator();
        const dg = audioCtx.createGain();
        drop.type = 'sine';
        drop.frequency.setValueAtTime(750 + Math.random() * 680, now);
        drop.frequency.exponentialRampToValueAtTime(410, now + 0.09);
        dg.gain.setValueAtTime(0.0001, now);
        dg.gain.linearRampToValueAtTime(0.026, now + 0.015);
        dg.gain.exponentialRampToValueAtTime(0.0001, now + 0.11);
        drop.connect(dg);
        dg.connect(masterGain);
        drop.start(now);
        drop.stop(now + 0.12);
      }
      if (Math.random() < 0.14) {
        const now = audioCtx.currentTime;
        const rumble = audioCtx.createBufferSource();
        rumble.buffer = createNoiseBuffer(audioCtx, 'brown', 4);
        const lp = audioCtx.createBiquadFilter();
        lp.type = 'lowpass';
        lp.frequency.setValueAtTime(115, now);
        const rg = audioCtx.createGain();
        rg.gain.setValueAtTime(0.001, now);
        rg.gain.linearRampToValueAtTime(0.3, now + 1.2);
        rg.gain.exponentialRampToValueAtTime(0.001, now + 3.8);
        rumble.connect(lp);
        lp.connect(rg);
        rg.connect(masterGain);
        rumble.start(now);
        rumble.stop(now + 3.9);
      }
    }, 850);
  } else if (mode === 'chaiwood_garden') {
    // Leaf rustle breeze + soft tanpura warmth + gentle morning bird calls
    addLoopedNoise(ctxOr(), masterGain, 'pink', 'bandpass', 620, 0.12);
    addLoopedNoise(ctxOr(), masterGain, 'brown', 'lowpass', 240, 0.18);

    const droneFilter = audioCtx.createBiquadFilter();
    droneFilter.type = 'lowpass';
    droneFilter.frequency.setValueAtTime(440, audioCtx.currentTime);
    droneFilter.connect(masterGain);

    const playGardenSwell = () => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      [146.83, 220.0, 293.66].forEach((f) => playTone(audioCtx, droneFilter, f, 4.4, 'triangle', 0.045, 1.6));
    };
    playGardenSwell();
    beatInterval = setInterval(playGardenSwell, 4400);

    fxInterval = setInterval(() => {
      if (!audioCtx || audioCtx.state === 'closed' || Math.random() > 0.55) return;
      const now = audioCtx.currentTime;
      const base = 1850 + Math.random() * 550;
      for (let i = 0; i < 2; i++) {
        const bird = audioCtx.createOscillator();
        const bg = audioCtx.createGain();
        bird.type = 'sine';
        bird.frequency.setValueAtTime(base, now + i * 0.14);
        bird.frequency.exponentialRampToValueAtTime(base * 1.26, now + i * 0.14 + 0.08);
        bg.gain.setValueAtTime(0.0001, now + i * 0.14);
        bg.gain.linearRampToValueAtTime(0.018, now + i * 0.14 + 0.025);
        bg.gain.exponentialRampToValueAtTime(0.0001, now + i * 0.14 + 0.12);
        bird.connect(bg);
        bg.connect(masterGain);
        bird.start(now + i * 0.14);
        bird.stop(now + i * 0.14 + 0.13);
      }
    }, 2600);
  } else if (mode === 'kdrama_cafe') {
    // Soft Seoul evening drizzle + slow Rhodes lofi twilight chords
    addLoopedNoise(ctxOr(), masterGain, 'pink', 'lowpass', 950, 0.1);
    const lofiFilter = audioCtx.createBiquadFilter();
    lofiFilter.type = 'lowpass';
    lofiFilter.frequency.setValueAtTime(680, audioCtx.currentTime);
    lofiFilter.connect(masterGain);

    const chords = [
      [220.0, 277.18, 329.63, 415.3], // Amaj7
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
    ];
    let step = 0;
    const playRhodes = () => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      const notes = chords[step % chords.length];
      step += 1;
      notes.forEach((f, idx) => playTone(audioCtx, lofiFilter, f, 3.8, 'sine', 0.065, 0.18, idx * 0.08));
    };
    playRhodes();
    beatInterval = setInterval(playRhodes, 4000);
  } else if (mode === 'midnight_stars') {
    // Still velvet night air + shimmering shooting-star glass bells
    addLoopedNoise(ctxOr(), masterGain, 'brown', 'lowpass', 210, 0.18);
    const starNotes = [523.25, 587.33, 659.25, 783.99, 987.77, 1046.5];
    fxInterval = setInterval(() => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      const n1 = starNotes[Math.floor(Math.random() * starNotes.length)];
      playTone(audioCtx, masterGain, n1, 2.6, 'sine', 0.036, 0.06);
      if (Math.random() < 0.45) {
        const n2 = starNotes[Math.floor(Math.random() * starNotes.length)];
        playTone(audioCtx, masterGain, n2, 2.2, 'sine', 0.025, 0.06, 0.28);
      }
    }, 1800);
  } else if (mode === 'fantasy_enchanted') {
    // Twilight enchanted breeze + warm harp arpeggios
    addLoopedNoise(ctxOr(), masterGain, 'pink', 'bandpass', 480, 0.08);
    const arpFilter = audioCtx.createBiquadFilter();
    arpFilter.type = 'lowpass';
    arpFilter.frequency.setValueAtTime(1100, audioCtx.currentTime);
    arpFilter.connect(masterGain);

    const arps = [
      [261.63, 329.63, 392.0, 493.88, 659.25],
      [220.0, 261.63, 329.63, 440.0, 523.25],
    ];
    let aIdx = 0;
    const playHarp = () => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      const notes = arps[aIdx % arps.length];
      aIdx += 1;
      notes.forEach((f, idx) => playTone(audioCtx, arpFilter, f, 2.8, 'triangle', 0.04, 0.04, idx * 0.24));
    };
    playHarp();
    beatInterval = setInterval(playHarp, 4800);
  } else if (mode === 'goth_velvet') {
    // Deep cathedral cello drone + distant night rain
    addLoopedNoise(ctxOr(), masterGain, 'pink', 'lowpass', 720, 0.14);
    addLoopedNoise(ctxOr(), masterGain, 'brown', 'lowpass', 180, 0.26);

    const gothFilter = audioCtx.createBiquadFilter();
    gothFilter.type = 'lowpass';
    gothFilter.frequency.setValueAtTime(320, audioCtx.currentTime);
    gothFilter.connect(masterGain);

    const gothChords = [
      [98.0, 146.83, 233.08], // Gm deep fifth + minor 3rd
      [87.31, 130.81, 207.65], // Fm
    ];
    let gStep = 0;
    const playCathedral = () => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      const chord = gothChords[gStep % gothChords.length];
      gStep += 1;
      chord.forEach((f) => playTone(audioCtx, gothFilter, f, 4.9, 'sawtooth', 0.032, 1.8));
    };
    playCathedral();
    beatInterval = setInterval(playCathedral, 5000);
  } else if (mode === 'victorian_hearth') {
    // Warm parlor hearth rumble + rain on window + crisp organic wood ember crackles
    addLoopedNoise(ctxOr(), masterGain, 'brown', 'lowpass', 280, 0.32);
    addLoopedNoise(ctxOr(), masterGain, 'pink', 'bandpass', 920, 0.09);

    fxInterval = setInterval(() => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      if (Math.random() < 0.72) {
        const now = audioCtx.currentTime;
        const pop = audioCtx.createBufferSource();
        pop.buffer = createNoiseBuffer(audioCtx, 'pink', 0.12);
        const bp = audioCtx.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(1600 + Math.random() * 2400, now);
        const pg = audioCtx.createGain();
        pg.gain.setValueAtTime(0.001, now);
        pg.gain.linearRampToValueAtTime(0.08 + Math.random() * 0.09, now + 0.004);
        pg.gain.exponentialRampToValueAtTime(0.0001, now + 0.045);
        pop.connect(bp);
        bp.connect(pg);
        pg.connect(masterGain);
        pop.start(now);
        pop.stop(now + 0.05);
      }
    }, 320);
  } else if (mode === 'gta_synth') {
    // Lush twilight palm breeze + calm 80s neon synthwave pad (very gentle lowpass)
    addLoopedNoise(ctxOr(), masterGain, 'brown', 'lowpass', 300, 0.14);
    const retroFilter = audioCtx.createBiquadFilter();
    retroFilter.type = 'lowpass';
    retroFilter.frequency.setValueAtTime(480, audioCtx.currentTime);
    retroFilter.connect(masterGain);

    const pads = [
      [110.0, 164.81, 220.0, 261.63, 329.63],
      [87.31, 130.81, 174.61, 220.0, 261.63],
    ];
    let pStep = 0;
    const playPad = () => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      const chord = pads[pStep % pads.length];
      pStep += 1;
      chord.forEach((f) => playTone(audioCtx, retroFilter, f, 4.8, 'sawtooth', 0.025, 1.4));
    };
    playPad();
    beatInterval = setInterval(playPad, 4800);
  } else if (mode === 'rdr_campfire') {
    // Crackling frontier campfire embers + canyon evening breeze + sparse acoustic guitar fifths
    addLoopedNoise(ctxOr(), masterGain, 'brown', 'lowpass', 240, 0.28);
    addLoopedNoise(ctxOr(), masterGain, 'pink', 'bandpass', 620, 0.08);
    const guitarNotes = [146.83, 220.0, 293.66, 369.99];
    beatInterval = setInterval(() => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      const pick = guitarNotes[Math.floor(Math.random() * guitarNotes.length)];
      playTone(audioCtx, masterGain, pick, 2.8, 'triangle', 0.04, 0.04);
    }, 3600);
    fxInterval = setInterval(() => {
      if (!audioCtx || audioCtx.state === 'closed' || Math.random() > 0.72) return;
      const now = audioCtx.currentTime;
      const snap = audioCtx.createBufferSource();
      snap.buffer = createNoiseBuffer(audioCtx, 'pink', 0.1);
      const bp = audioCtx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(1400 + Math.random() * 2200, now);
      const g = audioCtx.createGain();
      g.gain.setValueAtTime(0.001, now);
      g.gain.linearRampToValueAtTime(0.085, now + 0.004);
      g.gain.exponentialRampToValueAtTime(0.0001, now + 0.048);
      snap.connect(bp);
      bp.connect(g);
      g.connect(masterGain);
      snap.start(now);
      snap.stop(now + 0.05);
    }, 290);
  } else if (mode === 'ghibli_meadow') {
    // Soft meadow air + pastoral pentatonic music-box bell chimes
    addLoopedNoise(ctxOr(), masterGain, 'pink', 'lowpass', 720, 0.11);
    const scale = [523.25, 587.33, 659.25, 783.99, 880.0];
    let step = 0;
    const playBox = () => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      const n = scale[(step * 2) % scale.length];
      step += 1;
      playTone(audioCtx, masterGain, n, 2.2, 'sine', 0.038, 0.05);
      if (step % 2 === 0) {
        playTone(audioCtx, masterGain, n * 0.5, 3.0, 'triangle', 0.032, 0.12, 0.35);
      }
    };
    playBox();
    beatInterval = setInterval(playBox, 2600);
  } else if (mode === 'cyber_rain') {
    // Rainy alley window rain + deep warm sub-drone
    addLoopedNoise(ctxOr(), masterGain, 'pink', 'bandpass', 1280, 0.21);
    addLoopedNoise(ctxOr(), masterGain, 'brown', 'lowpass', 220, 0.35);
    const cyberFilter = audioCtx.createBiquadFilter();
    cyberFilter.type = 'lowpass';
    cyberFilter.frequency.setValueAtTime(360, audioCtx.currentTime);
    cyberFilter.connect(masterGain);
    const playHum = () => {
      if (!audioCtx || audioCtx.state === 'closed') return;
      [73.42, 110.0, 220.0].forEach((f) => playTone(audioCtx, cyberFilter, f, 4.6, 'sawtooth', 0.024, 1.5));
    };
    playHum();
    beatInterval = setInterval(playHum, 4600);
  } else if (mode === 'ocean_waves') {
    const bed = addLoopedNoise(ctxOr(), masterGain, 'brown', 'lowpass', 480, 0.25);
    const foam = addLoopedNoise(ctxOr(), masterGain, 'pink', 'bandpass', 680, 0.09);

    const lfo = audioCtx.createOscillator();
    lfo.type = 'sine';
    lfo.frequency.setValueAtTime(0.1, audioCtx.currentTime);
    const lfoGain = audioCtx.createGain();
    lfoGain.gain.setValueAtTime(0.16, audioCtx.currentTime);
    lfo.connect(lfoGain);
    lfoGain.connect(bed.gain.gain);
    lfoGain.connect(foam.gain.gain);
    lfo.start();
    activeNodes.push(lfo);
  } else if (mode === 'forest_night') {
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
      const notes = chords[chordIdx % chords.length];
      chordIdx += 1;
      notes.forEach((freq) => playTone(audioCtx, warmFilter, freq, 4.0, mode === 'tanpura_drone' ? 'triangle' : 'sine', 0.11, 1.5));
    };

    playSwell();
    beatInterval = setInterval(playSwell, 4000);
  }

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

export function startMoodAmbient(theme = 'monsoon') {
  return startSleepMusic({ mode: getMoodAmbientId(theme), minutes: 45 });
}

function ctxOr() {
  return audioCtx;
}

export function stopSleepMusic() {
  isPlaying = false;
  currentModeName = '';
  currentModeId = '';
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
