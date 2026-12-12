/**
 * Almanac-inspired quick dopamine & attention-span warm-up mini-games for exam freeze.
 * Designed strictly WITHOUT streaks, guilt, leaderboards, or endless scroll traps—
 * gives a crisp 60-second prefrontal wake-up, then hands cleanly back to 1 tiny study step.
 */

let gameAudioCtx = null;

function playChime(freq = 523.25, duration = 0.12, type = 'sine') {
  try {
    const AudioCtor = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtor) return;
    if (!gameAudioCtx) gameAudioCtx = new AudioCtor();
    if (gameAudioCtx.state === 'suspended') gameAudioCtx.resume().catch(() => {});
    const osc = gameAudioCtx.createOscillator();
    const gain = gameAudioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, gameAudioCtx.currentTime);
    gain.gain.setValueAtTime(0.08, gameAudioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, gameAudioCtx.currentTime + duration);
    osc.connect(gain);
    gain.connect(gameAudioCtx.destination);
    osc.start();
    osc.stop(gameAudioCtx.currentTime + duration);
  } catch {
    // Ignore audio errors when muted/unsupported
  }
}

const GAMES_META = [
  {
    id: 'stroop',
    title: 'Color Trick Snap',
    badge: 'Focus spark · 10 rounds',
    intro: 'Exam brain fog happens when attention scatters. Tap the INK COLOR of the word (not what it spells!) to wake up focus cleanly.',
  },
  {
    id: 'fireflies',
    title: 'Sequence Fireflies',
    badge: 'Memory warm-up',
    intro: 'Watch the 3×3 lanterns light up in order, then tap them back cleanly. Short spatial recall gives instant momentum before reading notes.',
  },
  {
    id: 'bubbles',
    title: 'Calm Pop Canvas',
    badge: '60s tactile reset',
    intro: 'Too fried to think? Pop the glowing tiles at your own rhythm for gentle marimba chimes and zero pressure.',
  },
  {
    id: 'math',
    title: '1-Digit Speed Ignition',
    badge: 'Brain warm-up · 8 sums',
    intro: 'Quick easy arithmetic fires up the prefrontal "start button" in 45 seconds so staring at a blank textbook stops feeling impossible.',
  },
];

export function renderBrainGamesView({ onOpenStudyTimer }) {
  const wrap = document.createElement('div');
  wrap.className = 'stack';
  wrap.id = 'games-stage';

  let activeGame = 'stroop';
  let activeTimer = null;

  function clearTimers() {
    clearInterval(activeTimer);
    clearTimeout(activeTimer);
    activeTimer = null;
  }

  function render() {
    clearTimers();
    const meta = GAMES_META.find((g) => g.id === activeGame) || GAMES_META[0];

    wrap.innerHTML = `
      <div class="card-sage stack">
        <div class="between">
          <h3 style="margin:0">Focus &amp; Dopamine Spark Games</h3>
          <span class="badge">No streaks · 60-sec warm-up</span>
        </div>
        <p class="muted" style="margin:0">Stuck in exam freeze or ADHD paralysis? Play one quick bite-sized round for a gentle dopamine lift, then jump straight into 1 page of study.</p>
        <div class="chips" style="justify-content:flex-start" id="game-tabs">
          ${GAMES_META.map(
            (g) => `<button type="button" data-game="${g.id}" class="${g.id === activeGame ? 'primary' : ''}">${g.title}</button>`,
          ).join('')}
        </div>
      </div>

      <div class="card-double stack" id="game-card">
        <div class="between">
          <h3 style="margin:0">${meta.title}</h3>
          <span class="badge badge-ochre">${meta.badge}</span>
        </div>
        <div class="banner-notice banner-moss" style="font-size:0.92rem">
          <strong>Before you start:</strong> ${meta.intro}
        </div>
        <div id="game-arena" class="stack"></div>
      </div>

      <div class="card-honey between">
        <span>Brain warmed up &amp; less frozen?</span>
        <button type="button" class="primary" id="games-to-timer">Jump to 5-min study timer →</button>
      </div>
    `;

    wrap.querySelectorAll('[data-game]').forEach((btn) => {
      btn.onclick = () => {
        activeGame = btn.dataset.game;
        render();
      };
    });

    wrap.querySelector('#games-to-timer').onclick = () => {
      clearTimers();
      onOpenStudyTimer?.();
    };

    mountGame(activeGame, wrap.querySelector('#game-arena'));
  }

  function mountGame(id, arena) {
    if (id === 'stroop') {
      const COLORS = [
        { name: 'CORAL', hex: '#e04f5f' },
        { name: 'TEAL', hex: '#1e8c84' },
        { name: 'GOLD', hex: '#d48d1e' },
        { name: 'VIOLET', hex: '#7b4bb7' },
      ];
      let round = 0;
      let score = 0;
      let currentTarget = null;
      let startMs = 0;
      let totalMs = 0;

      const drawStroop = () => {
        if (round >= 10) {
          playChime(659.25, 0.25);
          const avg = Math.round(totalMs / 10);
          arena.innerHTML = `
            <div class="game-done-box stack">
              <strong>Round complete: ${score}/10 clean snaps!</strong>
              <p class="muted" style="margin:0">Average focus speed: ${avg}ms. Your attention circuits are awake now.</p>
              <div class="row" style="justify-content:center">
                <button type="button" class="primary" id="st-again">Play another quick sprint</button>
              </div>
            </div>
          `;
          arena.querySelector('#st-again').onclick = () => {
            round = 0;
            score = 0;
            totalMs = 0;
            drawStroop();
          };
          return;
        }
        const word = COLORS[Math.floor(Math.random() * COLORS.length)];
        let ink = COLORS[Math.floor(Math.random() * COLORS.length)];
        if (ink.name === word.name) {
          ink = COLORS[(COLORS.indexOf(ink) + 1) % COLORS.length];
        }
        currentTarget = ink.name;
        startMs = performance.now();

        arena.innerHTML = `
          <div class="between">
            <span class="muted">Round ${round + 1} / 10</span>
            <span class="badge">Score: ${score}</span>
          </div>
          <div class="stroop-word" style="color:${ink.hex}">${word.name}</div>
          <p class="muted" style="text-align:center;margin:0">Tap the <strong>COLOR OF THE INK</strong>, not the letters:</p>
          <div class="game-btn-grid">
            ${COLORS.map(
              (c) => `<button type="button" class="game-color-btn" data-cname="${c.name}" style="border-color:${c.hex};color:${c.hex}">${c.name}</button>`,
            ).join('')}
          </div>
        `;
        arena.querySelectorAll('[data-cname]').forEach((b) => {
          b.onclick = () => {
            totalMs += performance.now() - startMs;
            if (b.dataset.cname === currentTarget) {
              score += 1;
              playChime(587.33 + round * 24, 0.1);
            } else {
              playChime(220, 0.14, 'triangle');
            }
            round += 1;
            drawStroop();
          };
        });
      };

      arena.innerHTML = `<button type="button" class="primary" id="st-start">Got it — Start 10-round Snap!</button>`;
      arena.querySelector('#st-start').onclick = () => drawStroop();
      return;
    }

    if (id === 'fireflies') {
      const NOTES = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
      let level = 3;
      let seq = [];
      let userIdx = 0;
      let locked = true;

      const drawGrid = (statusText = 'Watch carefully…') => {
        arena.innerHTML = `
          <div class="between">
            <strong id="ff-status">${statusText}</strong>
            <span class="badge">Pattern length: ${level}</span>
          </div>
          <div class="firefly-grid">
            ${Array.from({ length: 9 })
              .map((_, i) => `<button type="button" class="firefly-cell" data-ff="${i}" aria-label="Lantern ${i + 1}">✦</button>`)
              .join('')}
          </div>
        `;
        arena.querySelectorAll('[data-ff]').forEach((cell) => {
          cell.onclick = () => {
            if (locked) return;
            const pick = Number(cell.dataset.ff);
            cell.classList.add('is-lit');
            playChime(NOTES[pick], 0.12);
            setTimeout(() => cell.classList.remove('is-lit'), 220);

            if (pick === seq[userIdx]) {
              userIdx += 1;
              if (userIdx >= seq.length) {
                locked = true;
                arena.querySelector('#ff-status').textContent = 'Clean recall! Level up…';
                level = Math.min(7, level + 1);
                activeTimer = setTimeout(playRound, 750);
              }
            } else {
              locked = true;
              playChime(210, 0.18, 'sawtooth');
              arena.querySelector('#ff-status').textContent = 'Close! Watch the same length again…';
              activeTimer = setTimeout(playRound, 900);
            }
          };
        });
      };

      const playRound = () => {
        seq = Array.from({ length: level }, () => Math.floor(Math.random() * 9));
        userIdx = 0;
        locked = true;
        drawGrid('Watch the lanterns…');
        const cells = arena.querySelectorAll('[data-ff]');
        seq.forEach((idx, step) => {
          setTimeout(() => {
            cells[idx]?.classList.add('is-lit');
            playChime(NOTES[idx], 0.16);
            setTimeout(() => cells[idx]?.classList.remove('is-lit'), 340);
            if (step === seq.length - 1) {
              setTimeout(() => {
                locked = false;
                const st = arena.querySelector('#ff-status');
                if (st) st.textContent = 'Your turn — tap in order!';
              }, 420);
            }
          }, 420 + step * 520);
        });
      };

      arena.innerHTML = `<button type="button" class="primary" id="ff-go">Got it — Light First Pattern</button>`;
      arena.querySelector('#ff-go').onclick = () => playRound();
      return;
    }

    if (id === 'bubbles') {
      const SCALE = [392, 440, 493.88, 523.25, 587.33, 659.25, 783.99, 880];
      let pops = 0;
      const paintBubbles = () => {
        arena.innerHTML = `
          <div class="between">
            <span class="muted">Pop gently at your own pace</span>
            <span class="badge" id="bb-count">${pops} popped</span>
          </div>
          <div class="bubble-pop-grid">
            ${Array.from({ length: 16 })
              .map((_, i) => `<button type="button" class="pop-orb" data-pop="${i}" aria-label="Calm bubble ${i + 1}">○</button>`)
              .join('')}
          </div>
          <div><button type="button" class="ghost" id="bb-reset">Refill board</button></div>
        `;
        arena.querySelectorAll('[data-pop]').forEach((orb, idx) => {
          orb.onclick = () => {
            if (orb.classList.contains('is-popped')) return;
            orb.classList.add('is-popped');
            orb.textContent = '✦';
            pops += 1;
            arena.querySelector('#bb-count').textContent = `${pops} popped`;
            playChime(SCALE[idx % SCALE.length], 0.14);
          };
        });
        arena.querySelector('#bb-reset').onclick = () => paintBubbles();
      };
      paintBubbles();
      return;
    }

    // 1-Digit Micro-Math Ignition
    let qIdx = 0;
    let right = 0;
    const nextSum = () => {
      if (qIdx >= 8) {
        playChime(659.25, 0.25);
        arena.innerHTML = `
          <div class="game-done-box stack">
            <strong>Ignition done: ${right}/8 solved!</strong>
            <p class="muted" style="margin:0">Study inertia broken—go read just 1 heading or solve 1 real question right now.</p>
            <button type="button" class="primary" id="m-again">Another quick 8</button>
          </div>
        `;
        arena.querySelector('#m-again').onclick = () => {
          qIdx = 0;
          right = 0;
          nextSum();
        };
        return;
      }
      const a = 3 + Math.floor(Math.random() * 14);
      const b = 2 + Math.floor(Math.random() * 9);
      const add = Math.random() > 0.35;
      const ans = add ? a + b : a - b;
      const choices = Array.from(new Set([ans, ans + 1, ans - 2, ans + 3])).slice(0, 4).sort(() => Math.random() - 0.5);
      arena.innerHTML = `
        <div class="between">
          <span class="muted">Sum ${qIdx + 1} / 8</span>
          <span class="badge">${right} correct</span>
        </div>
        <div class="stroop-word">${a} ${add ? '+' : '−'} ${b} = ?</div>
        <div class="game-btn-grid">
          ${choices.map((c) => `<button type="button" class="game-color-btn" data-ans="${c}">${c}</button>`).join('')}
        </div>
      `;
      arena.querySelectorAll('[data-ans]').forEach((btn) => {
        btn.onclick = () => {
          if (Number(btn.dataset.ans) === ans) {
            right += 1;
            playChime(587.33 + qIdx * 30, 0.1);
          } else {
            playChime(210, 0.14, 'triangle');
          }
          qIdx += 1;
          nextSum();
        };
      });
    };

    arena.innerHTML = `<button type="button" class="primary" id="m-go">Got it — Wake Up Study Brain</button>`;
    arena.querySelector('#m-go').onclick = () => nextSum();
  }

  render();
  return wrap;
}
