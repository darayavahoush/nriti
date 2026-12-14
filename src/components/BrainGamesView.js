/**
 * 8 Almanac-inspired kinetic dopamine & attention-span warm-up mini-games.
 * Built for rich tactile animations, 3D flips, spring feedback & zero guilt/streaks:
 * delivers a crisp 45–60s prefrontal spark, then hands smoothly to 1 small study step.
 */
import { getState } from '../lib/state.js';
import { playGameFx } from '../lib/soundFx.js';

const GAMES_META = [
  {
    id: 'stroop',
    title: '1. Color Trick Snap',
    badge: 'Focus · 10 snaps',
    intro: 'Tap the INK COLOR of the word (not what it spells!) to snap scattered focus awake.',
  },
  {
    id: 'unscramble',
    title: '2. Word Unscramble',
    badge: 'Letters · 5 words',
    intro: 'Tap letter blocks into order—tap any placed slot to pop it back out.',
  },
  {
    id: 'oddone',
    title: '3. Odd Symbol Out',
    badge: 'Scan · 6 boards',
    intro: 'Spot the single mismatched symbol hiding inside the 4×4 grid.',
  },
  {
    id: 'pairs',
    title: '4. 6-Pair Memory Flip',
    badge: '3D Flip · 12 cards',
    intro: 'Flip cards in 3D to pair all 6 cozy room icons.',
  },
  {
    id: 'fireflies',
    title: '5. Sequence Fireflies',
    badge: 'Working memory',
    intro: 'Watch the lanterns pulse in order, then echo the glowing rhythm back.',
  },
  {
    id: 'comet',
    title: '6. Orbit Timing Catch',
    badge: 'Flow state · 8 hits',
    intro: 'Tap Catch ✨ right as the plasma orb glides through the gold zone.',
  },
  {
    id: 'math',
    title: '7. Quick Sum Ignition',
    badge: 'Speed · 8 sums',
    intro: 'Rapid easy sums flip your brain’s "start switch" on so blank pages feel lighter.',
  },
  {
    id: 'bubbles',
    title: '8. Calm Pop Canvas',
    badge: 'Tactile zen',
    intro: 'Pop the floating iridescent orbs cleanly at your own pace for warm marimba chimes.',
  },
];

function sfxEnabled() {
  return getState().soundFx !== false;
}

function spawnBurst(anchorEl, text) {
  if (!anchorEl) return;
  const r = anchorEl.getBoundingClientRect();
  const el = document.createElement('span');
  el.className = 'float-burst';
  el.textContent = text;
  el.style.left = `${r.left + r.width / 2}px`;
  el.style.top = `${Math.max(18, r.top - 6)}px`;
  document.body.append(el);
  setTimeout(() => el.remove(), 750);
}

function renderHud({ label, rightText, pct, combo }) {
  return `
    <div class="arcade-hud">
      <span class="muted" style="font-weight:700">${label}</span>
      <div class="row" style="gap:0.45rem;align-items:center">
        ${combo >= 2 ? `<span class="combo-pill">⚡ x${combo} Flow</span>` : ''}
        <span class="badge" style="background:rgba(255,255,255,0.16);color:#fff;border-color:rgba(255,255,255,0.28)">${rightText}</span>
      </div>
    </div>
    <div class="arcade-progress-track" aria-hidden="true">
      <div class="arcade-progress-fill" style="width:${Math.min(100, Math.max(4, pct))}%"></div>
    </div>
  `;
}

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
        <p class="muted" style="margin:0">Pick any quick 45-second warm-up to crack exam freeze, then jump straight into 1 small study step.</p>
        <div class="chips" style="justify-content:flex-start" id="game-tabs">
          ${GAMES_META.map(
            (g) => `<button type="button" data-game="${g.id}" class="${g.id === activeGame ? 'primary' : ''}">${g.title}</button>`,
          ).join('')}
        </div>
      </div>

      <div class="game-arcade-stage stack" id="game-card">
        <div class="between">
          <h3 style="margin:0;color:#fff">${meta.title}</h3>
          <span class="combo-pill" style="animation:none">${meta.badge}</span>
        </div>
        <div style="background:rgba(255,255,255,0.1);border-left:3px solid var(--ochre);padding:0.75rem 0.95rem;border-radius:10px;font-size:0.92rem">
          <strong>How to play:</strong> ${meta.intro}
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
        playGameFx('flip', 1, sfxEnabled());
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
    const sfx = sfxEnabled();

    if (id === 'stroop') {
      const COLORS = [
        { name: 'CORAL', hex: '#ff4769' },
        { name: 'TEAL', hex: '#14b8a6' },
        { name: 'GOLD', hex: '#f59e0b' },
        { name: 'VIOLET', hex: '#9333ea' },
      ];
      let round = 0;
      let score = 0;
      let combo = 0;
      let locked = false;
      let currentTarget = null;
      let startMs = 0;
      let totalMs = 0;

      const drawStroop = () => {
        if (round >= 10) {
          playGameFx('win', 4, sfx);
          const avg = Math.round(totalMs / 10);
          arena.innerHTML = `
            <div class="game-done-box stack" style="color:var(--ink)">
              <strong>✨ 10/10 Sprint Complete — ${score}/10 clean snaps!</strong>
              <p class="muted" style="margin:0;color:var(--ink-muted)">Average reaction: ${avg}ms. Focus circuits are awake now.</p>
              <button type="button" class="primary" id="st-again">Play another quick sprint</button>
            </div>
          `;
          arena.querySelector('#st-again').onclick = () => {
            round = 0;
            score = 0;
            combo = 0;
            totalMs = 0;
            drawStroop();
          };
          return;
        }
        locked = false;
        const word = COLORS[Math.floor(Math.random() * COLORS.length)];
        let ink = COLORS[Math.floor(Math.random() * COLORS.length)];
        if (ink.name === word.name) ink = COLORS[(COLORS.indexOf(ink) + 1) % COLORS.length];
        currentTarget = ink.name;
        startMs = performance.now();

        arena.innerHTML = `
          ${renderHud({ label: `Snap ${round + 1} of 10`, rightText: `${score} pts`, pct: (round / 10) * 100, combo })}
          <div class="stroop-word stroop-pop" style="color:${ink.hex};letter-spacing:0.08em">${word.name}</div>
          <p class="muted" style="text-align:center;margin:0">Tap the <strong>COLOR OF THE INK</strong>:</p>
          <div class="game-btn-grid">
            ${COLORS.map(
              (c) => `<button type="button" class="arcade-tile-btn" data-cname="${c.name}" style="border-color:${c.hex};color:${c.hex}">${c.name}</button>`,
            ).join('')}
          </div>
        `;
        arena.querySelectorAll('[data-cname]').forEach((b) => {
          b.onclick = () => {
            if (locked) return;
            locked = true;
            totalMs += performance.now() - startMs;
            if (b.dataset.cname === currentTarget) {
              score += 1;
              combo += 1;
              b.classList.add('is-hit');
              spawnBurst(b, combo >= 3 ? `+1 ⚡x${combo}` : '+1 ✨');
              playGameFx(combo >= 2 ? 'combo' : 'hit', combo, sfx);
            } else {
              combo = 0;
              b.classList.add('is-miss');
              playGameFx('miss', 1, sfx);
            }
            round += 1;
            activeTimer = setTimeout(drawStroop, 260);
          };
        });
      };

      arena.innerHTML = `<button type="button" class="primary calm-tap-hero" id="st-go">⚡ Start 10-Round Sprint</button>`;
      arena.querySelector('#st-go').onclick = () => drawStroop();
      return;
    }

    if (id === 'unscramble') {
      const WORDS = ['CALM', 'BREEZE', 'CHAI', 'ANCHOR', 'FOCUS', 'LOTUS', 'STEADY', 'BREATH', 'SPARK', 'QUIET'];
      let wIdx = 0;
      let combo = 0;
      const playWord = () => {
        if (wIdx >= 5) {
          playGameFx('win', 4, sfx);
          arena.innerHTML = `
            <div class="game-done-box stack" style="color:var(--ink)">
              <strong>✨ All 5 words snapped together!</strong>
              <p class="muted" style="margin:0;color:var(--ink-muted)">Word inertia broken—pick one line of real reading next.</p>
              <button type="button" class="primary" id="un-again">Unscramble 5 fresh words</button>
            </div>
          `;
          arena.querySelector('#un-again').onclick = () => {
            wIdx = 0;
            combo = 0;
            playWord();
          };
          return;
        }
        const target = WORDS[Math.floor(Math.random() * WORDS.length)];
        const tiles = target
          .split('')
          .map((ch, idx) => ({ ch, idx, used: false }))
          .sort(() => Math.random() - 0.5);
        const picked = [];

        const paint = (stateClass = '') => {
          const built = picked.map((t) => t.ch).join('');
          arena.innerHTML = `
            ${renderHud({ label: `Word ${wIdx + 1} of 5`, rightText: `${target.length} letters`, pct: (wIdx / 5) * 100, combo })}
            <div class="chips" style="min-height:60px" aria-label="Placed letters">
              ${Array.from({ length: target.length })
                .map((_, slotIdx) => {
                  const item = picked[slotIdx];
                  return `<button type="button" class="arcade-tile-btn ${stateClass}" data-slot="${slotIdx}" style="min-width:52px;min-height:54px;padding:0 0.7rem" ${item ? '' : 'disabled'}>${item ? item.ch : '_'}</button>`;
                })
                .join('')}
            </div>
            <div class="chips">
              ${tiles
                .map(
                  (t, pos) =>
                    `<button type="button" class="arcade-tile-btn" data-tile="${pos}" ${t.used ? 'disabled style="opacity:0.22;min-width:54px"' : 'style="min-width:54px"'}>${t.ch}</button>`,
                )
                .join('')}
            </div>
            <div style="text-align:center">
              <button type="button" class="ghost" style="color:#fff;border-color:rgba(255,255,255,0.3)" id="un-clear">Reset letters</button>
            </div>
          `;
          arena.querySelector('#un-clear').onclick = () => {
            picked.length = 0;
            tiles.forEach((t) => (t.used = false));
            paint();
          };
          arena.querySelectorAll('[data-slot]').forEach((sb) => {
            sb.onclick = () => {
              const slotIdx = Number(sb.dataset.slot);
              const removed = picked.splice(slotIdx, 1)[0];
              if (removed) {
                removed.used = false;
                playGameFx('flip', 1, sfx);
                paint();
              }
            };
          });
          arena.querySelectorAll('[data-tile]').forEach((b) => {
            b.onclick = () => {
              const pos = Number(b.dataset.tile);
              const t = tiles[pos];
              if (!t || t.used) return;
              t.used = true;
              picked.push(t);
              const cur = picked.map((x) => x.ch).join('');
              playGameFx('pop', picked.length, sfx);
              if (cur.length === target.length) {
                if (cur === target) {
                  combo += 1;
                  playGameFx('combo', combo, sfx);
                  spawnBurst(arena.querySelector('.arcade-progress-track'), `${target}! ✨`);
                  paint('is-hit');
                  wIdx += 1;
                  activeTimer = setTimeout(playWord, 440);
                } else {
                  combo = 0;
                  playGameFx('miss', 1, sfx);
                  paint('is-miss');
                  activeTimer = setTimeout(() => {
                    picked.length = 0;
                    tiles.forEach((x) => (x.used = false));
                    paint();
                  }, 320);
                }
              } else {
                paint();
              }
            };
          });
        };
        paint();
      };
      arena.innerHTML = `<button type="button" class="primary calm-tap-hero" id="un-go">🔤 Start Word Unscramble</button>`;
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
      let combo = 0;
      const paintOdd = () => {
        if (round >= 6) {
          playGameFx('win', 4, sfx);
          arena.innerHTML = `
            <div class="game-done-box stack" style="color:var(--ink)">
              <strong>👀 6/6 visual scans nailed!</strong>
              <p class="muted" style="margin:0;color:var(--ink-muted)">Eyes and focus locked cleanly onto the page.</p>
              <button type="button" class="primary" id="od-again">Play another 6 boards</button>
            </div>
          `;
          arena.querySelector('#od-again').onclick = () => {
            round = 0;
            combo = 0;
            paintOdd();
          };
          return;
        }
        const [common, odd] = PAIRS[round % PAIRS.length];
        const oddIdx = Math.floor(Math.random() * 16);
        arena.innerHTML = `
          ${renderHud({ label: `Scan ${round + 1} of 6`, rightText: `${round} found`, pct: (round / 6) * 100, combo })}
          <div class="bubble-pop-grid">
            ${Array.from({ length: 16 })
              .map((_, i) => `<button type="button" class="arcade-tile-btn" data-odd="${i}" style="font-size:1.4rem;min-height:60px">${i === oddIdx ? odd : common}</button>`)
              .join('')}
          </div>
        `;
        arena.querySelectorAll('[data-odd]').forEach((b) => {
          b.onclick = () => {
            if (Number(b.dataset.odd) === oddIdx) {
              combo += 1;
              b.classList.add('is-hit');
              spawnBurst(b, 'Found! ✨');
              playGameFx(combo >= 2 ? 'combo' : 'hit', combo, sfx);
              round += 1;
              activeTimer = setTimeout(paintOdd, 280);
            } else {
              combo = 0;
              b.classList.add('is-miss');
              playGameFx('miss', 1, sfx);
              setTimeout(() => b.classList.remove('is-miss'), 340);
            }
          };
        });
      };
      arena.innerHTML = `<button type="button" class="primary calm-tap-hero" id="od-go">👁️ Start Visual Scan</button>`;
      arena.querySelector('#od-go').onclick = () => paintOdd();
      return;
    }

    if (id === 'pairs') {
      const ICONS = ['🍵', '🪴', '🕯️', '🌙', '🌊', '🪁'];
      let deck = [...ICONS, ...ICONS]
        .map((icon, idx) => ({ icon, id: idx, matched: false }))
        .sort(() => Math.random() - 0.5);
      let openIndices = [];
      let moves = 0;
      let combo = 0;
      let lockBoard = false;

      const drawPairs = () => {
        const matchedCount = deck.filter((c) => c.matched).length / 2;
        if (matchedCount === 6) {
          playGameFx('win', 4, sfx);
          arena.innerHTML = `
            <div class="game-done-box stack" style="color:var(--ink)">
              <strong>🃏 All 6 pairs matched in ${moves} flips!</strong>
              <p class="muted" style="margin:0;color:var(--ink-muted)">Memory warmed up without stress.</p>
              <button type="button" class="primary" id="pr-again">Shuffle new 3D board</button>
            </div>
          `;
          arena.querySelector('#pr-again').onclick = () => mountGame('pairs', arena);
          return;
        }
        arena.innerHTML = `
          ${renderHud({ label: `Matched ${matchedCount} / 6 pairs`, rightText: `${moves} flips`, pct: (matchedCount / 6) * 100, combo })}
          <div class="pair-grid-12">
            ${deck
              .map((c, idx) => {
                const isOpen = openIndices.includes(idx);
                return `
                  <button type="button" class="flip-card${isOpen ? ' is-open' : ''}${c.matched ? ' is-matched' : ''}" data-card="${idx}" aria-label="Card ${idx + 1}">
                    <span class="flip-inner">
                      <span class="flip-front">✦</span>
                      <span class="flip-back">${c.icon}</span>
                    </span>
                  </button>
                `;
              })
              .join('')}
          </div>
        `;
        arena.querySelectorAll('[data-card]').forEach((btn) => {
          btn.onclick = () => {
            if (lockBoard) return;
            const idx = Number(btn.dataset.card);
            if (deck[idx].matched || openIndices.includes(idx)) return;
            openIndices.push(idx);
            btn.classList.add('is-open');
            playGameFx('flip', 1, sfx);

            if (openIndices.length === 2) {
              moves += 1;
              const [a, b] = openIndices;
              if (deck[a].icon === deck[b].icon) {
                deck[a].matched = true;
                deck[b].matched = true;
                openIndices = [];
                combo += 1;
                playGameFx('combo', combo, sfx);
                spawnBurst(btn, `${deck[a].icon} Pair!`);
                activeTimer = setTimeout(drawPairs, 280);
              } else {
                combo = 0;
                lockBoard = true;
                playGameFx('miss', 1, sfx);
                activeTimer = setTimeout(() => {
                  openIndices = [];
                  lockBoard = false;
                  drawPairs();
                }, 680);
              }
            }
          };
        });
      };

      arena.innerHTML = `<button type="button" class="primary calm-tap-hero" id="pr-go">🃏 Deal 3D Memory Cards</button>`;
      arena.querySelector('#pr-go').onclick = () => drawPairs();
      return;
    }

    if (id === 'fireflies') {
      let level = 3;
      let seq = [];
      let userIdx = 0;
      let locked = true;

      const drawGrid = (statusText) => {
        arena.innerHTML = `
          ${renderHud({ label: `Lantern length: ${level}`, rightText: statusText, pct: ((level - 2) / 5) * 100, combo: level - 2 })}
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
            playGameFx('pop', userIdx + 1, sfx);
            setTimeout(() => cell.classList.remove('is-lit'), 220);

            if (pick === seq[userIdx]) {
              userIdx += 1;
              if (userIdx >= seq.length) {
                locked = true;
                spawnBurst(cell, `Clean! Level ${Math.min(7, level + 1)} ✨`);
                playGameFx('combo', level, sfx);
                level = Math.min(7, level + 1);
                activeTimer = setTimeout(playRound, 720);
              }
            } else {
              locked = true;
              playGameFx('miss', 1, sfx);
              cell.classList.add('is-miss');
              activeTimer = setTimeout(playRound, 820);
            }
          };
        });
      };

      const playRound = () => {
        seq = Array.from({ length: level }, () => Math.floor(Math.random() * 9));
        userIdx = 0;
        locked = true;
        drawGrid('Watch lanterns…');
        const cells = arena.querySelectorAll('[data-ff]');
        seq.forEach((idx, step) => {
          setTimeout(() => {
            cells[idx]?.classList.add('is-lit');
            playGameFx('hit', step + 1, sfx);
            setTimeout(() => cells[idx]?.classList.remove('is-lit'), 320);
            if (step === seq.length - 1) {
              setTimeout(() => {
                locked = false;
                const badge = arena.querySelector('.arcade-hud .badge');
                if (badge) badge.textContent = 'Your turn — tap order!';
              }, 400);
            }
          }, 380 + step * 480);
        });
      };

      arena.innerHTML = `<button type="button" class="primary calm-tap-hero" id="ff-go">✨ Light Sequence Fireflies</button>`;
      arena.querySelector('#ff-go').onclick = () => playRound();
      return;
    }

    if (id === 'comet') {
      let hits = 0;
      let combo = 0;
      let pos = 50;
      let dir = 1;
      const runComet = () => {
        arena.innerHTML = `
          ${renderHud({ label: 'Catch orb inside the gold zone', rightText: `${hits} / 8 catches`, pct: (hits / 8) * 100, combo })}
          <div class="comet-track" id="cm-track">
            <div class="comet-zone"></div>
            <div class="comet-orb" id="cm-orb">✨</div>
          </div>
          <button type="button" class="primary calm-tap-hero" id="cm-tap">Catch ✨ Now!</button>
        `;
        const orb = arena.querySelector('#cm-orb');
        const track = arena.querySelector('#cm-track');
        const step = () => {
          const speed = 1.5 + hits * 0.14;
          pos += dir * speed;
          if (pos >= 94) { pos = 94; dir = -1; }
          if (pos <= 6) { pos = 6; dir = 1; }
          orb.style.left = `${pos}%`;
          activeRaf = requestAnimationFrame(step);
        };
        step();

        arena.querySelector('#cm-tap').onclick = () => {
          const tapBtn = arena.querySelector('#cm-tap');
          if (pos >= 35 && pos <= 65) {
            hits += 1;
            combo += 1;
            playGameFx('combo', combo, sfx);
            spawnBurst(track, `Catch! ${hits}/8 ⚡`);
            track.style.boxShadow = '0 0 28px #35d49f';
            setTimeout(() => (track.style.boxShadow = ''), 240);
            const hudBadge = arena.querySelector('.arcade-hud .badge');
            const fill = arena.querySelector('.arcade-progress-fill');
            if (hudBadge) hudBadge.textContent = `${hits} / 8 catches`;
            if (fill) fill.style.width = `${(hits / 8) * 100}%`;

            if (hits >= 8) {
              cancelAnimationFrame(activeRaf);
              playGameFx('win', 5, sfx);
              arena.innerHTML = `
                <div class="game-done-box stack" style="color:var(--ink)">
                  <strong>☄️ 8/8 Orbit Catches Locked!</strong>
                  <p class="muted" style="margin:0;color:var(--ink-muted)">Mind-wandering interrupted—bring that flow straight to 1 small task.</p>
                  <button type="button" class="primary" id="cm-again">Catch another 8</button>
                </div>
              `;
              arena.querySelector('#cm-again').onclick = () => {
                hits = 0;
                combo = 0;
                runComet();
              };
            }
          } else {
            combo = 0;
            playGameFx('miss', 1, sfx);
            tapBtn.classList.add('is-miss');
            setTimeout(() => tapBtn.classList.remove('is-miss'), 300);
          }
        };
      };
      arena.innerHTML = `<button type="button" class="primary calm-tap-hero" id="cm-go">☄️ Launch Orbit Catch</button>`;
      arena.querySelector('#cm-go').onclick = () => runComet();
      return;
    }

    if (id === 'bubbles') {
      let pops = 0;
      const paintBubbles = () => {
        arena.innerHTML = `
          ${renderHud({ label: 'Floating marimba bubbles', rightText: `${pops} popped`, pct: ((pops % 16) / 16) * 100, combo: Math.min(8, pops) })}
          <div class="bubble-pop-grid">
            ${Array.from({ length: 16 })
              .map((_, i) => `<button type="button" class="pop-orb is-floating" data-pop="${i}" aria-label="Calm bubble ${i + 1}">○</button>`)
              .join('')}
          </div>
          <div style="text-align:center"><button type="button" class="ghost" style="color:#fff;border-color:rgba(255,255,255,0.3)" id="bb-reset">Fresh floating tray</button></div>
        `;
        arena.querySelectorAll('[data-pop]').forEach((orb, idx) => {
          orb.onclick = () => {
            if (orb.classList.contains('is-popped')) return;
            orb.classList.add('is-popped');
            orb.textContent = '✦';
            pops += 1;
            playGameFx('pop', (idx % 6) + 1, sfx);
            spawnBurst(orb, '✦');
            const badge = arena.querySelector('.arcade-hud .badge');
            const fill = arena.querySelector('.arcade-progress-fill');
            if (badge) badge.textContent = `${pops} popped`;
            if (fill) fill.style.width = `${(((pops % 16) || 16) / 16) * 100}%`;
          };
        });
        arena.querySelector('#bb-reset').onclick = () => paintBubbles();
      };
      paintBubbles();
      return;
    }

    // 7. Quick Sum Ignition
    let qIdx = 0;
    let right = 0;
    let combo = 0;
    let lockSum = false;
    const nextSum = () => {
      if (qIdx >= 8) {
        playGameFx('win', 4, sfx);
        arena.innerHTML = `
          <div class="game-done-box stack" style="color:var(--ink)">
            <strong>⚡ Ignition done: ${right}/8 solved!</strong>
            <p class="muted" style="margin:0;color:var(--ink-muted)">Study inertia cracked—open literally 1 heading or 1 real question right now.</p>
            <button type="button" class="primary" id="m-again">Another quick 8</button>
          </div>
        `;
        arena.querySelector('#m-again').onclick = () => {
          qIdx = 0;
          right = 0;
          combo = 0;
          nextSum();
        };
        return;
      }
      lockSum = false;
      const a = 3 + Math.floor(Math.random() * 14);
      const b = 2 + Math.floor(Math.random() * 9);
      const add = Math.random() > 0.35;
      const ans = add ? a + b : a - b;
      const choices = Array.from(new Set([ans, ans + 1, ans - 2, ans + 3])).slice(0, 4).sort(() => Math.random() - 0.5);
      arena.innerHTML = `
        ${renderHud({ label: `Sum ${qIdx + 1} of 8`, rightText: `${right} solved`, pct: (qIdx / 8) * 100, combo })}
        <div class="stroop-word stroop-pop" style="color:#16182c">${a} ${add ? '+' : '−'} ${b} = ?</div>
        <div class="game-btn-grid">
          ${choices.map((c) => `<button type="button" class="arcade-tile-btn" data-ans="${c}">${c}</button>`).join('')}
        </div>
      `;
      arena.querySelectorAll('[data-ans]').forEach((btn) => {
        btn.onclick = () => {
          if (lockSum) return;
          lockSum = true;
          if (Number(btn.dataset.ans) === ans) {
            right += 1;
            combo += 1;
            btn.classList.add('is-hit');
            spawnBurst(btn, combo >= 2 ? `+1 ⚡x${combo}` : '+1 ✓');
            playGameFx(combo >= 2 ? 'combo' : 'hit', combo, sfx);
          } else {
            combo = 0;
            btn.classList.add('is-miss');
            playGameFx('miss', 1, sfx);
          }
          qIdx += 1;
          activeTimer = setTimeout(nextSum, 240);
        };
      });
    };

    arena.innerHTML = `<button type="button" class="primary calm-tap-hero" id="m-go">⚡ Start 8 Quick Sums</button>`;
    arena.querySelector('#m-go').onclick = () => nextSum();
  }

  render();
  return wrap;
}
