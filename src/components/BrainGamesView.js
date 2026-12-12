/**
 * 8 Almanac-inspired quick dopamine & attention-span warm-up mini-games for exam freeze.
 * Designed strictly WITHOUT streaks, guilt, leaderboards, or endless scroll traps—
 * gives a crisp 45–60s prefrontal wake-up, then hands cleanly back to 1 tiny study step.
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
    title: '1. Color Trick Snap',
    badge: 'Focus · 10 rounds',
    intro: 'Tap the INK COLOR of the word (not what it spells!) to wake up scattered exam focus.',
  },
  {
    id: 'unscramble',
    title: '2. Word Unscramble',
    badge: 'Letters · 5 words',
    intro: 'Tap scrambled letter tiles in order to snap together a calm word—quick verbal puzzle spark.',
  },
  {
    id: 'oddone',
    title: '3. Odd Symbol Out',
    badge: 'Visual scan · 6 rounds',
    intro: 'Spot the one slightly different symbol hidden in the 4×4 grid to pull attention straight into sharpness.',
  },
  {
    id: 'pairs',
    title: '4. 6-Pair Memory Flip',
    badge: 'Calm recall · 12 cards',
    intro: 'Flip two tiles at a time to match all 6 cozy room pairs at your own pace.',
  },
  {
    id: 'fireflies',
    title: '5. Sequence Fireflies',
    badge: 'Working memory',
    intro: 'Watch the 3×3 lanterns glow in order, then tap the pattern back cleanly.',
  },
  {
    id: 'comet',
    title: '6. Orbit Timing Catch',
    badge: 'Flow state · 8 hits',
    intro: 'Tap Catch ✨ right as the glowing orb glides across the center target zone.',
  },
  {
    id: 'math',
    title: '7. Quick Sum Ignition',
    badge: 'Brain start · 8 sums',
    intro: 'Fast easy arithmetic flips your prefrontal "start switch" on so blank notes feel less scary.',
  },
  {
    id: 'bubbles',
    title: '8. Calm Pop Canvas',
    badge: 'Tactile zen',
    intro: 'Too fried to think? Pop the glowing tiles gently for soft marimba chimes and zero pressure.',
  },
];

export function renderBrainGamesView({ onOpenStudyTimer }) {
  const wrap = document.createElement('div');
  wrap.className = 'stack';
  wrap.id = 'games-stage';

  let activeGame = 'stroop';
  let activeTimer = null;
  let activeRaf = null;

  function clearTimers() {
    clearInterval(activeTimer);
    clearTimeout(activeTimer);
    cancelAnimationFrame(activeRaf);
    activeTimer = null;
    activeRaf = null;
  }

  function render() {
    clearTimers();
    const meta = GAMES_META.find((g) => g.id === activeGame) || GAMES_META[0];

    wrap.innerHTML = `
      <div class="card-sage stack">
        <div class="between">
          <h3 style="margin:0">8 Mini Focus &amp; Dopamine Games</h3>
          <span class="badge">Almanac-style · No streaks</span>
        </div>
        <p class="muted" style="margin:0">Pick any 45-second game to shake off exam paralysis or doomscroll fog, then jump straight into 1 small study step.</p>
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
              <button type="button" class="primary" id="st-again">Play another quick sprint</button>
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
        if (ink.name === word.name) ink = COLORS[(COLORS.indexOf(ink) + 1) % COLORS.length];
        currentTarget = ink.name;
        startMs = performance.now();

        arena.innerHTML = `
          <div class="between">
            <span class="muted">Round ${round + 1} / 10</span>
            <span class="badge">Score: ${score}</span>
          </div>
          <div class="stroop-word" style="color:${ink.hex}">${word.name}</div>
          <p class="muted" style="text-align:center;margin:0">Tap the <strong>COLOR OF THE INK</strong>, not the word:</p>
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

    if (id === 'unscramble') {
      const WORDS = ['CALM', 'BRAVE', 'QUIET', 'SPARK', 'FOCUS', 'BREATHE', 'STEADY', 'CHAI'];
      let wIdx = 0;
      const playWord = () => {
        if (wIdx >= 5) {
          playChime(659.25, 0.25);
          arena.innerHTML = `
            <div class="game-done-box stack">
              <strong>5 words unscrambled!</strong>
              <p class="muted" style="margin:0">Nice verbal spark—ready to read 1 heading from your notes?</p>
              <button type="button" class="primary" id="un-again">Play 5 fresh words</button>
            </div>
          `;
          arena.querySelector('#un-again').onclick = () => {
            wIdx = 0;
            playWord();
          };
          return;
        }
        const target = WORDS[Math.floor(Math.random() * WORDS.length)];
        const tiles = target
          .split('')
          .map((ch, idx) => ({ ch, idx, used: false }))
          .sort(() => Math.random() - 0.5);
        let built = '';

        const paint = () => {
          arena.innerHTML = `
            <div class="between">
              <span class="muted">Word ${wIdx + 1} / 5</span>
              <button type="button" class="ghost" style="min-height:38px" id="un-clear">Reset letters</button>
            </div>
            <div class="stroop-word" style="letter-spacing:0.25em;font-size:1.9rem">${built || '_ '.repeat(target.length).trim()}</div>
            <div class="chips">
              ${tiles
                .map(
                  (t, pos) =>
                    `<button type="button" data-tile="${pos}" ${t.used ? 'disabled' : ''} style="min-width:54px;font-size:1.15rem;font-weight:800">${t.ch}</button>`,
                )
                .join('')}
            </div>
          `;
          arena.querySelector('#un-clear').onclick = () => {
            built = '';
            tiles.forEach((t) => (t.used = false));
            paint();
          };
          arena.querySelectorAll('[data-tile]').forEach((b) => {
            b.onclick = () => {
              const pos = Number(b.dataset.tile);
              const t = tiles[pos];
              if (!t || t.used) return;
              t.used = true;
              built += t.ch;
              playChime(440 + built.length * 45, 0.08);
              if (built.length === target.length) {
                if (built === target) {
                  playChime(659.25, 0.16);
                  wIdx += 1;
                  activeTimer = setTimeout(playWord, 420);
                } else {
                  playChime(210, 0.16, 'triangle');
                  built = '';
                  tiles.forEach((x) => (x.used = false));
                }
              }
              paint();
            };
          });
        };
        paint();
      };
      arena.innerHTML = `<button type="button" class="primary" id="un-go">Got it — Start Word Unscramble!</button>`;
      arena.querySelector('#un-go').onclick = () => playWord();
      return;
    }

    if (id === 'oddone') {
      const PAIRS = [
        ['✦', '✧'],
        ['◐', '◑'],
        ['✿', '❀'],
        ['◈', '◇'],
        ['▲', '△'],
        ['☼', '☀'],
      ];
      let round = 0;
      const paintOdd = () => {
        if (round >= 6) {
          playChime(659.25, 0.25);
          arena.innerHTML = `
            <div class="game-done-box stack">
              <strong>6/6 visual scans nailed!</strong>
              <p class="muted" style="margin:0">Eyes &amp; attention locked in cleanly.</p>
              <button type="button" class="primary" id="od-again">Play another 6 rounds</button>
            </div>
          `;
          arena.querySelector('#od-again').onclick = () => {
            round = 0;
            paintOdd();
          };
          return;
        }
        const [common, odd] = PAIRS[round % PAIRS.length];
        const oddIdx = Math.floor(Math.random() * 16);
        arena.innerHTML = `
          <div class="between">
            <span class="muted">Spot the odd one · ${round + 1}/6</span>
            <span class="badge">${round} found</span>
          </div>
          <div class="bubble-pop-grid">
            ${Array.from({ length: 16 })
              .map(
                (_, i) =>
                  `<button type="button" class="firefly-cell" data-od="${i}" style="min-height:60px">${i === oddIdx ? odd : common}</button>`,
              )
              .join('')}
          </div>
        `;
        arena.querySelectorAll('[data-od]').forEach((b) => {
          b.onclick = () => {
            if (Number(b.dataset.od) === oddIdx) {
              playChime(587.33 + round * 30, 0.12);
              round += 1;
              paintOdd();
            } else {
              playChime(210, 0.12, 'triangle');
              b.style.opacity = '0.45';
            }
          };
        });
      };
      arena.innerHTML = `<button type="button" class="primary" id="od-go">Got it — Spot the Odd Symbol!</button>`;
      arena.querySelector('#od-go').onclick = () => paintOdd();
      return;
    }

    if (id === 'pairs') {
      const ICONS = ['🌙', '☕', '🪴', '✨', '🐚', '🔥'];
      let deck = [...ICONS, ...ICONS]
        .map((icon, idx) => ({ icon, idx, flipped: false, matched: false }))
        .sort(() => Math.random() - 0.5);
      let open = [];
      let moves = 0;
      let lock = false;

      const paintPairs = () => {
        const done = deck.every((c) => c.matched);
        if (done) {
          playChime(659.25, 0.25);
          arena.innerHTML = `
            <div class="game-done-box stack">
              <strong>All 6 pairs matched in ${moves} flips!</strong>
              <button type="button" class="primary" id="pr-again">Shuffle new board</button>
            </div>
          `;
          arena.querySelector('#pr-again').onclick = () => {
            deck = [...ICONS, ...ICONS]
              .map((icon, idx) => ({ icon, idx, flipped: false, matched: false }))
              .sort(() => Math.random() - 0.5);
            open = [];
            moves = 0;
            lock = false;
            paintPairs();
          };
          return;
        }
        arena.innerHTML = `
          <div class="between">
            <span class="muted">Tap two cards to pair</span>
            <span class="badge">${moves} flips</span>
          </div>
          <div class="bubble-pop-grid">
            ${deck
              .map(
                (c, i) =>
                  `<button type="button" class="firefly-cell ${c.matched ? 'is-lit' : ''}" data-card="${i}" style="min-height:66px;font-size:1.45rem">${c.flipped || c.matched ? c.icon : '?'}</button>`,
              )
              .join('')}
          </div>
        `;
        arena.querySelectorAll('[data-card]').forEach((btn) => {
          btn.onclick = () => {
            const i = Number(btn.dataset.card);
            const card = deck[i];
            if (lock || !card || card.flipped || card.matched) return;
            card.flipped = true;
            open.push(card);
            playChime(440 + open.length * 60, 0.08);
            paintPairs();

            if (open.length === 2) {
              moves += 1;
              const [a, b] = open;
              if (a.icon === b.icon) {
                a.matched = true;
                b.matched = true;
                open = [];
                playChime(659.25, 0.14);
                paintPairs();
              } else {
                lock = true;
                activeTimer = setTimeout(() => {
                  a.flipped = false;
                  b.flipped = false;
                  open = [];
                  lock = false;
                  paintPairs();
                }, 620);
              }
            }
          };
        });
      };
      arena.innerHTML = `<button type="button" class="primary" id="pr-go">Got it — Reveal Cards!</button>`;
      arena.querySelector('#pr-go').onclick = () => paintPairs();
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

    if (id === 'comet') {
      let hits = 0;
      let pos = 50;
      let dir = 1;
      const runComet = () => {
        arena.innerHTML = `
          <div class="between">
            <span class="muted">Tap Catch while the orb is inside gold zone</span>
            <span class="badge" id="cm-score">${hits} / 8 catches</span>
          </div>
          <div class="comet-track">
            <div class="comet-zone"></div>
            <div class="comet-orb" id="cm-orb">✨</div>
          </div>
          <button type="button" class="primary" id="cm-tap">Catch ✨</button>
        `;
        const orb = arena.querySelector('#cm-orb');
        const step = () => {
          pos += dir * 1.65;
          if (pos >= 94) { pos = 94; dir = -1; }
          if (pos <= 6) { pos = 6; dir = 1; }
          orb.style.left = `${pos}%`;
          activeRaf = requestAnimationFrame(step);
        };
        step();

        arena.querySelector('#cm-tap').onclick = () => {
          if (pos >= 36 && pos <= 64) {
            hits += 1;
            playChime(523.25 + hits * 35, 0.14);
            arena.querySelector('#cm-score').textContent = `${hits} / 8 catches`;
            if (hits >= 8) {
              cancelAnimationFrame(activeRaf);
              arena.innerHTML = `
                <div class="game-done-box stack">
                  <strong>8 / 8 calm catches!</strong>
                  <p class="muted" style="margin:0">Mindful hand-eye sync steady—ready to tackle 1 small page?</p>
                  <button type="button" class="primary" id="cm-again">Play again</button>
                </div>
              `;
              arena.querySelector('#cm-again').onclick = () => {
                hits = 0;
                runComet();
              };
            }
          } else {
            playChime(240, 0.1, 'triangle');
          }
        };
      };
      arena.innerHTML = `<button type="button" class="primary" id="cm-go">Got it — Start Orbit Catch!</button>`;
      arena.querySelector('#cm-go').onclick = () => runComet();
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

    // 1-Digit Speed Ignition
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
