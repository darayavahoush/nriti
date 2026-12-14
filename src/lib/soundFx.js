/**
 * Mood-specific Chat & Tactile Sound Effects + Zingy Almanac Game Synth FX.
 * Pure Web Audio API (zero external audio downloads, works 100% offline).
 */

let fxCtx = null;

function ctx() {
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return null;
  if (!fxCtx || fxCtx.state === 'closed') {
    fxCtx = new AC();
  }
  if (fxCtx.state === 'suspended') {
    fxCtx.resume().catch(() => {});
  }
  return fxCtx;
}

function tone(c, freq, endFreq, duration, type = 'sine', gain = 0.06, delay = 0) {
  const now = c.currentTime + delay;
  const osc = c.createOscillator();
  const g = c.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (endFreq && endFreq !== freq) {
    osc.frequency.exponentialRampToValueAtTime(endFreq, now + duration);
  }
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(gain, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(g);
  g.connect(c.destination);
  osc.start(now);
  osc.stop(now + duration + 0.03);
}

/**
 * Plays a distinct tactile sound custom to each aesthetic mood
 * on 'send', 'receive', or 'tap'.
 */
export function playMoodChatSound(theme = 'monsoon', kind = 'send', enabled = true) {
  if (!enabled) return;
  try {
    const c = ctx();
    if (!c) return;

    if (theme === 'monsoon') {
      if (kind === 'send') {
        tone(c, 740, 420, 0.14, 'sine', 0.055);
        tone(c, 980, 720, 0.12, 'sine', 0.03, 0.04);
      } else if (kind === 'receive') {
        tone(c, 523.25, 523.25, 0.22, 'sine', 0.045);
        tone(c, 659.25, 659.25, 0.28, 'sine', 0.045, 0.08);
      } else {
        tone(c, 820, 620, 0.09, 'sine', 0.04);
      }
    } else if (theme === 'midnight') {
      if (kind === 'send') {
        tone(c, 987.77, 1318.5, 0.22, 'sine', 0.045);
      } else if (kind === 'receive') {
        tone(c, 587.33, 587.33, 0.35, 'sine', 0.04);
        tone(c, 880, 880, 0.4, 'sine', 0.035, 0.09);
      } else {
        tone(c, 1174.66, 1174.66, 0.16, 'sine', 0.035);
      }
    } else if (theme === 'fantasy') {
      if (kind === 'send') {
        tone(c, 523.25, 523.25, 0.2, 'triangle', 0.045);
        tone(c, 659.25, 659.25, 0.22, 'triangle', 0.04, 0.055);
      } else if (kind === 'receive') {
        tone(c, 523.25, 523.25, 0.25, 'triangle', 0.038);
        tone(c, 659.25, 659.25, 0.25, 'triangle', 0.038, 0.07);
        tone(c, 783.99, 783.99, 0.32, 'triangle', 0.04, 0.14);
      } else {
        tone(c, 783.99, 987.77, 0.14, 'triangle', 0.04);
      }
    } else if (theme === 'goth') {
      if (kind === 'send') {
        tone(c, 246.94, 196.0, 0.22, 'triangle', 0.065);
      } else if (kind === 'receive') {
        tone(c, 196.0, 196.0, 0.34, 'triangle', 0.055);
        tone(c, 293.66, 293.66, 0.38, 'sine', 0.045, 0.08);
      } else {
        tone(c, 220, 174.61, 0.12, 'triangle', 0.05);
      }
    } else if (theme === 'victorian') {
      if (kind === 'send') {
        tone(c, 420, 260, 0.08, 'triangle', 0.06);
        tone(c, 660, 520, 0.11, 'sine', 0.035, 0.04);
      } else if (kind === 'receive') {
        tone(c, 440, 440, 0.24, 'triangle', 0.045);
        tone(c, 554.37, 554.37, 0.3, 'triangle', 0.045, 0.09);
      } else {
        tone(c, 520, 380, 0.07, 'triangle', 0.045);
      }
    } else if (theme === 'gta') {
      if (kind === 'send') {
        tone(c, 440, 660, 0.11, 'sawtooth', 0.032);
        tone(c, 660, 880, 0.12, 'triangle', 0.04, 0.05);
      } else if (kind === 'receive') {
        tone(c, 329.63, 329.63, 0.22, 'triangle', 0.05);
        tone(c, 440, 440, 0.26, 'sawtooth', 0.025, 0.06);
        tone(c, 659.25, 659.25, 0.28, 'sine', 0.04, 0.12);
      } else {
        tone(c, 520, 740, 0.09, 'triangle', 0.04);
      }
    } else if (theme === 'kdrama') {
      if (kind === 'send') {
        tone(c, 587.33, 587.33, 0.16, 'sine', 0.05);
        tone(c, 880, 880, 0.18, 'sine', 0.035, 0.06);
      } else if (kind === 'receive') {
        tone(c, 440, 440, 0.24, 'sine', 0.048);
        tone(c, 554.37, 554.37, 0.26, 'sine', 0.045, 0.09);
        tone(c, 659.25, 659.25, 0.3, 'sine', 0.04, 0.17);
      } else {
        tone(c, 659.25, 659.25, 0.1, 'sine', 0.04);
      }
    } else if (theme === 'vicedusk') {
      if (kind === 'send') {
        tone(c, 493.88, 659.25, 0.14, 'triangle', 0.05);
      } else if (kind === 'receive') {
        tone(c, 392.0, 392.0, 0.22, 'triangle', 0.048);
        tone(c, 523.25, 523.25, 0.26, 'sine', 0.045, 0.08);
      } else {
        tone(c, 587.33, 587.33, 0.1, 'triangle', 0.04);
      }
    } else if (theme === 'rdr') {
      if (kind === 'send') {
        tone(c, 293.66, 220.0, 0.16, 'triangle', 0.06);
      } else if (kind === 'receive') {
        tone(c, 220.0, 220.0, 0.26, 'triangle', 0.05);
        tone(c, 329.63, 329.63, 0.34, 'sine', 0.045, 0.09);
      } else {
        tone(c, 261.63, 246.94, 0.11, 'triangle', 0.05);
      }
    } else if (theme === 'ghibli') {
      if (kind === 'send') {
        tone(c, 659.25, 783.99, 0.15, 'sine', 0.045);
      } else if (kind === 'receive') {
        tone(c, 523.25, 523.25, 0.22, 'sine', 0.042);
        tone(c, 659.25, 659.25, 0.24, 'sine', 0.04, 0.07);
        tone(c, 783.99, 783.99, 0.3, 'sine', 0.04, 0.14);
      } else {
        tone(c, 880.0, 880.0, 0.11, 'sine', 0.035);
      }
    } else if (theme === 'cyberpunk') {
      if (kind === 'send') {
        tone(c, 520, 780, 0.1, 'sine', 0.045);
        tone(c, 780, 1040, 0.1, 'triangle', 0.03, 0.045);
      } else if (kind === 'receive') {
        tone(c, 293.66, 293.66, 0.24, 'triangle', 0.05);
        tone(c, 440.0, 440.0, 0.28, 'sine', 0.04, 0.07);
      } else {
        tone(c, 640, 820, 0.08, 'triangle', 0.04);
      }
    } else {
      // chaiwood: warm woodblock + bamboo note
      if (kind === 'send') {
        tone(c, 360, 290, 0.08, 'triangle', 0.065);
        tone(c, 587.33, 587.33, 0.14, 'sine', 0.035, 0.05);
      } else if (kind === 'receive') {
        tone(c, 392.0, 392.0, 0.22, 'sine', 0.05);
        tone(c, 587.33, 587.33, 0.28, 'sine', 0.045, 0.09);
      } else {
        tone(c, 420, 350, 0.07, 'triangle', 0.05);
      }
    }
  } catch {
    // Ignore when blocked before gesture
  }
}

/**
 * Rich, juicy Almanac arcade synth feedback.
 */
export function playGameFx(kind = 'hit', combo = 1, enabled = true) {
  if (!enabled) return;
  try {
    const c = ctx();
    if (!c) return;
    const pitchBoost = Math.min(1.6, 1 + (combo - 1) * 0.08);

    if (kind === 'hit') {
      tone(c, 523.25 * pitchBoost, 659.25 * pitchBoost, 0.11, 'triangle', 0.07);
      tone(c, 783.99 * pitchBoost, 783.99 * pitchBoost, 0.14, 'sine', 0.05, 0.045);
    } else if (kind === 'combo') {
      tone(c, 523.25 * pitchBoost, 659.25 * pitchBoost, 0.1, 'triangle', 0.075);
      tone(c, 659.25 * pitchBoost, 783.99 * pitchBoost, 0.12, 'triangle', 0.07, 0.055);
      tone(c, 1046.5 * pitchBoost, 1046.5 * pitchBoost, 0.18, 'sine', 0.055, 0.11);
    } else if (kind === 'flip') {
      tone(c, 380, 560, 0.07, 'sine', 0.045);
    } else if (kind === 'pop') {
      tone(c, 460 * pitchBoost, 840 * pitchBoost, 0.09, 'sine', 0.065);
    } else if (kind === 'miss') {
      tone(c, 220, 155, 0.18, 'triangle', 0.07);
    } else if (kind === 'win') {
      [523.25, 659.25, 783.99, 1046.5].forEach((f, idx) => {
        tone(c, f, f * 1.02, 0.28, idx === 3 ? 'triangle' : 'sine', 0.065, idx * 0.08);
      });
    }
  } catch {
    // Ignore
  }
}

/**
 * Warm soothing somatic & therapy exercise bells ('inhale', 'exhale', 'step', 'wingLeft', 'wingRight', 'release', 'complete').
 */
export function playTherapyBell(kind = 'step', enabled = true) {
  if (!enabled) return;
  try {
    const c = ctx();
    if (!c) return;
    if (kind === 'inhale') {
      tone(c, 261.63, 329.63, 0.55, 'sine', 0.04);
    } else if (kind === 'exhale') {
      tone(c, 329.63, 220.0, 0.75, 'sine', 0.042);
    } else if (kind === 'wingLeft') {
      tone(c, 349.23, 349.23, 0.16, 'triangle', 0.055);
    } else if (kind === 'wingRight') {
      tone(c, 440.0, 440.0, 0.16, 'triangle', 0.055);
    } else if (kind === 'release') {
      tone(c, 392.0, 293.66, 0.45, 'sine', 0.05);
      tone(c, 587.33, 523.25, 0.48, 'sine', 0.035, 0.08);
    } else if (kind === 'complete') {
      [392.0, 493.88, 587.33, 783.99].forEach((f, idx) => {
        tone(c, f, f, 0.42, 'sine', 0.045, idx * 0.11);
      });
    } else {
      tone(c, 523.25, 659.25, 0.18, 'sine', 0.045);
    }
  } catch {
    // Ignore
  }
}
