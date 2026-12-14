import { COGNITIVE_DISTORTIONS, THERAPY_TECHNIQUES } from '../lib/therapyCatalog.js';
import { setState } from '../lib/state.js';
import { playTherapyBell } from '../lib/soundFx.js';

const JPMR_STEPS = [
  { group: 'Hands & Forearms', partId: 'jp-hands', cue: 'Curl both fists gently—feel the tension without hurting.' },
  { group: 'Shoulders & Neck', partId: 'jp-shoulders', cue: 'Lift both shoulders softly up toward your ears.' },
  { group: 'Jaw & Forehead', partId: 'jp-head', cue: 'Raise your eyebrows slightly and lightly clench your jaw.' },
  { group: 'Chest & Belly', partId: 'jp-torso', cue: 'Take a full breath in and tighten your stomach gently.' },
  { group: 'Legs & Feet', partId: 'jp-legs', cue: 'Press your heels gently into the floor and curl your toes.' },
];

export function renderTherapyStudio({ state, onLogSaved }) {
  const wrap = document.createElement('div');
  wrap.className = 'stack';
  const sfxOn = state.soundFx !== false;

  let activePillar = 'All';
  let activeId = state.therapyTool || 'cyclic_sigh';
  let timerId = null;

  function stopTimers() {
    clearInterval(timerId);
    clearTimeout(timerId);
    timerId = null;
  }

  function saveTherapyLog(technique, summary) {
    const entry = { ts: Date.now(), technique, summary };
    const updated = [entry, ...(state.therapyLogs || [])];
    state.therapyLogs = updated;
    setState({ therapyLogs: updated }, { silent: true });
    onLogSaved?.(entry);
  }

  function mountShiftFeedback(anchorEl, technique) {
    if (!anchorEl || anchorEl.querySelector('.shift-checkin-box')) return;
    const box = document.createElement('div');
    box.className = 'shift-checkin-box';
    box.innerHTML = `
      <strong>Check in with your body right now: did anything shift even 5%?</strong>
      <div class="calm-choice-chips">
        <button type="button" class="calm-choice-chip" data-sh="Chest/jaw loosened a bit">Chest/jaw loosened a bit</button>
        <button type="button" class="calm-choice-chip" data-sh="Thoughts feel slightly quieter">Thoughts slightly quieter</button>
        <button type="button" class="calm-choice-chip" data-sh="Still heavy, glad I tried">Still heavy, glad I paused</button>
      </div>
      <p class="muted" id="sh-ack" style="margin:0"></p>
    `;
    box.querySelectorAll('[data-sh]').forEach((btn) => {
      btn.onclick = () => {
        playTherapyBell('step', sfxOn);
        box.querySelectorAll('[data-sh]').forEach((b) => b.classList.remove('is-picked'));
        btn.classList.add('is-picked');
        box.querySelector('#sh-ack').textContent = `Noted ("${btn.dataset.sh}") — step off screen whenever you’re ready.`;
        saveTherapyLog(`${technique} check-in`, btn.dataset.sh);
      };
    });
    anchorEl.append(box);
  }

  function renderStudio() {
    stopTimers();
    const pillars = ['All', 'Body calm', 'Cooling down', 'Overthinking', 'Heavy hurt'];
    const filtered = activePillar === 'All'
      ? THERAPY_TECHNIQUES
      : THERAPY_TECHNIQUES.filter((t) => t.pillar === activePillar);

    if (!filtered.some((t) => t.id === activeId)) {
      activeId = filtered[0]?.id || 'cyclic_sigh';
    }
    const current = THERAPY_TECHNIQUES.find((t) => t.id === activeId) || THERAPY_TECHNIQUES[0];
    const logs = state.therapyLogs || [];
    const custom =
      state.activeCustomAction && (!state.activeCustomAction.type || state.activeCustomAction.type === current.id)
        ? state.activeCustomAction
        : {};

    wrap.innerHTML = `
      <div class="card-sage stack">
        <div class="between">
          <h3 style="margin:0">Step-by-step calming exercises</h3>
          <span class="badge">${THERAPY_TECHNIQUES.length} guided tools</span>
        </div>
        <p class="muted" style="margin:0">Zero therapy jargon—pick how your body or mind feels right now and move through it interactively.</p>
        <div class="tabs" id="th-pillars" style="justify-content:flex-start;margin:0">
          ${pillars
            .map(
              (p) =>
                `<button type="button" data-pillar="${p}" aria-selected="${String(activePillar === p)}">${p}</button>`,
            )
            .join('')}
        </div>
        <div class="chips" id="th-list" style="justify-content:flex-start">
          ${filtered
            .map(
              (t) =>
                `<button type="button" data-tech="${t.id}" class="${t.id === activeId ? 'primary' : ''}">${t.title}</button>`,
            )
            .join('')}
        </div>
      </div>

      <div class="card-double stack" id="th-detail">
        <div class="between">
          <span class="badge badge-ochre">${current.pillar}</span>
          <small class="muted">${current.source}</small>
        </div>
        <h3 style="margin:0">${escapeHtml(custom.headline || current.title)}</h3>
        <div class="banner-notice banner-moss" style="font-size:0.95rem">
          <strong>${custom.step1 ? 'Tailored to your situation:' : 'Before we start (how this helps):'}</strong>
          <p style="margin:0.25rem 0 0">${escapeHtml(custom.step1 || current.intro || current.summary)}</p>
        </div>
        <p style="margin:0"><strong>Best when:</strong> ${escapeHtml(current.whenToUse)}</p>
        <div class="banner-notice" style="font-size:0.86rem">
          <strong>Safety note:</strong> ${escapeHtml(current.caution)}
        </div>
        <div id="th-interactive" class="stack"></div>
      </div>

      ${
        logs.length > 0
          ? `<div class="card stack">
              <h3>Your saved practice (${logs.length})</h3>
              ${logs
                .slice(0, 5)
                .map(
                  (l) =>
                    `<div class="banner-notice banner-moss"><strong>${escapeHtml(l.technique)}</strong> · <small class="muted">${new Date(l.ts).toLocaleString()}</small><p style="margin:0.2rem 0 0">${escapeHtml(l.summary)}</p></div>`,
                )
                .join('')}
            </div>`
          : ''
      }
    `;

    wrap.querySelectorAll('[data-pillar]').forEach((btn) => {
      btn.onclick = () => {
        activePillar = btn.dataset.pillar;
        playTherapyBell('step', sfxOn);
        renderStudio();
      };
    });

    wrap.querySelectorAll('[data-tech]').forEach((btn) => {
      btn.onclick = () => {
        activeId = btn.dataset.tech;
        playTherapyBell('step', sfxOn);
        setState({ therapyTool: activeId });
        renderStudio();
      };
    });

    mountInteractive(current.id, wrap.querySelector('#th-interactive'), custom);
  }

  function mountInteractive(id, container, custom = {}) {
    if (id === 'cyclic_sigh') {
      container.innerHTML = `
        <div class="breath-canopy">
          <div class="breath-halo" id="cs-halo">
            <div class="breath-core" id="cs-orb" aria-live="polite">Ready</div>
          </div>
          <span class="muted" id="cs-cyc" style="margin-top:0.55rem;color:#cfe7e4">Cycle 0 / 10</span>
        </div>
        <div class="row" style="justify-content:center">
          <button type="button" class="primary calm-tap-hero" id="cs-start">Begin 2-Minute Cyclic Sigh</button>
          <button type="button" class="ghost" id="cs-stop">Pause</button>
        </div>
        <p class="muted" style="text-align:center;margin:0">Inhale nose (2.5s) → Quick top-off inhale (1s) → Long slow mouth exhale (6s)</p>
      `;
      const halo = container.querySelector('#cs-halo');
      const orb = container.querySelector('#cs-orb');
      const cycEl = container.querySelector('#cs-cyc');
      container.querySelector('#cs-start').onclick = () => {
        stopTimers();
        let cycle = 0;
        let step = 0;
        const runStep = () => {
          if (cycle >= 10) {
            stopTimers();
            orb.textContent = 'Settled ✓';
            halo.style.transform = '';
            playTherapyBell('complete', sfxOn);
            saveTherapyLog('Cyclic Sighing', 'Completed 10 physiological sigh cycles.');
            mountShiftFeedback(container, 'Cyclic Sighing');
            return;
          }
          if (step === 0) {
            orb.textContent = 'Inhale nose';
            halo.style.transitionDuration = '2.4s';
            halo.style.transform = 'scale(1.16)';
            playTherapyBell('inhale', sfxOn);
            step = 1;
            timerId = setTimeout(runStep, 2500);
          } else if (step === 1) {
            orb.textContent = '+ Top-off sip!';
            halo.style.transitionDuration = '0.9s';
            halo.style.transform = 'scale(1.3)';
            playTherapyBell('step', sfxOn);
            step = 2;
            timerId = setTimeout(runStep, 1100);
          } else {
            orb.textContent = 'Long slow exhale';
            halo.style.transitionDuration = '5.8s';
            halo.style.transform = 'scale(0.82)';
            playTherapyBell('exhale', sfxOn);
            step = 0;
            cycle += 1;
            cycEl.textContent = `Cycle ${cycle} / 10`;
            timerId = setTimeout(runStep, 6000);
          }
        };
        runStep();
      };
      container.querySelector('#cs-stop').onclick = () => {
        stopTimers();
        orb.textContent = 'Paused';
        halo.style.transform = '';
      };
      return;
    }

    if (id === 'butterfly_tap') {
      let taps = 0;
      let side = 'left';
      container.innerHTML = `
        <p class="muted" style="text-align:center;margin:0">Cross your wrists gently over your collarbone, or tap the glowing wings left-right at a slow heartbeat pace.</p>
        <div class="grid-2">
          <button type="button" class="butterfly-wing is-next" id="bf-left" style="min-height:106px;font-size:1.15rem">🦋 Left Wing</button>
          <button type="button" class="butterfly-wing" id="bf-right" style="min-height:106px;font-size:1.15rem">🦋 Right Wing</button>
        </div>
        <div class="arcade-progress-track" aria-hidden="true"><div class="arcade-progress-fill" id="bf-bar" style="width:0%"></div></div>
        <div class="between">
          <span class="badge" id="bf-count">0 / 24 alternating taps</span>
          <button type="button" class="ghost" id="bf-auto">Auto-pace rhythm (60 BPM)</button>
        </div>
      `;
      const leftBtn = container.querySelector('#bf-left');
      const rightBtn = container.querySelector('#bf-right');
      const hitWing = (which) => {
        taps += 1;
        container.querySelector('#bf-count').textContent = `${taps} / 24 alternating taps`;
        container.querySelector('#bf-bar').style.width = `${Math.min(100, (taps / 24) * 100)}%`;
        playTherapyBell(which === 'left' ? 'wingLeft' : 'wingRight', sfxOn);
        side = which === 'left' ? 'right' : 'left';
        leftBtn.classList.toggle('is-next', side === 'left');
        rightBtn.classList.toggle('is-next', side === 'right');
        if (taps === 24) {
          playTherapyBell('complete', sfxOn);
          saveTherapyLog('Butterfly Wing Bilateral Tap', 'Completed 24 alternating bilateral taps.');
          mountShiftFeedback(container, 'Butterfly Wing Tap');
        }
      };
      leftBtn.onclick = () => hitWing('left');
      rightBtn.onclick = () => hitWing('right');
      container.querySelector('#bf-auto').onclick = () => {
        stopTimers();
        let autoSteps = 0;
        timerId = setInterval(() => {
          hitWing(side);
          autoSteps += 1;
          if (autoSteps >= 24) stopTimers();
        }, 900);
      };
      return;
    }

    if (id === 'grounding') {
      const SENSES = [
        { count: 5, sense: 'SEE', cue: 'Tap 1 circle for each real colour/shape you spot around the room' },
        { count: 4, sense: 'FEEL', cue: 'Tap 1 circle for each texture touching you (clothes, floor, desk, air)' },
        { count: 3, sense: 'HEAR', cue: 'Tap 1 circle for each faint close or distant sound right now' },
        { count: 2, sense: 'SMELL', cue: 'Tap 1 circle for each scent nearby (air, chai, rain, laundry)' },
        { count: 1, sense: 'BREATH', cue: 'Tap once after taking one slow grounding breath right here' },
      ];
      let doneGroups = 0;
      container.innerHTML = `
        <div class="stack" id="gr-list">
          ${SENSES.map(
            (s, gIdx) => `
            <div class="sense-card" data-sense-card="${gIdx}">
              <div class="between">
                <strong><span class="badge badge-ochre">${s.count} · ${s.sense}</span></strong>
                <small class="muted" id="gr-cnt-${gIdx}">0/${s.count}</small>
              </div>
              <p class="muted" style="margin:0;font-size:0.88rem">${s.cue}</p>
              <div class="sense-pips">
                ${Array.from({ length: s.count })
                  .map((_, pIdx) => `<button type="button" class="sense-pip" data-pip="${gIdx}-${pIdx}">${pIdx + 1}</button>`)
                  .join('')}
              </div>
            </div>`,
          ).join('')}
        </div>
        <p id="gr-status" class="muted" role="status" style="margin:0">Tap each circle one by one as your senses anchor into the room.</p>
      `;
      container.querySelectorAll('[data-pip]').forEach((pip) => {
        pip.onclick = () => {
          if (pip.classList.contains('is-lit')) return;
          pip.classList.add('is-lit');
          playTherapyBell('step', sfxOn);
          const [gIdx] = pip.dataset.pip.split('-');
          const cardEl = container.querySelector(`[data-sense-card="${gIdx}"]`);
          const total = SENSES[Number(gIdx)].count;
          const lit = cardEl.querySelectorAll('.sense-pip.is-lit').length;
          container.querySelector(`#gr-cnt-${gIdx}`).textContent = `${lit}/${total}`;
          if (lit === total && !cardEl.classList.contains('is-complete')) {
            cardEl.classList.add('is-complete');
            playTherapyBell('release', sfxOn);
            doneGroups += 1;
            if (doneGroups >= SENSES.length) {
              playTherapyBell('complete', sfxOn);
              container.querySelector('#gr-status').textContent = 'All 5 senses anchored! Saved to your practice log.';
              saveTherapyLog('5-4-3-2-1 Sensory Safari', 'Grounded cleanly across all 5 sensory anchors.');
              mountShiftFeedback(container, 'Sensory Safari');
            }
          }
        };
      });
      return;
    }

    if (id === 'somatic_shake') {
      container.innerHTML = `
        <div class="breath-canopy">
          <div class="breath-halo" id="sh-halo">
            <div class="breath-core" id="sh-orb" aria-live="polite">Ready</div>
          </div>
        </div>
        <div class="row" style="justify-content:center">
          <button type="button" class="primary calm-tap-hero" id="sh-go">Start 30s Adrenaline Shake-Out</button>
          <button type="button" class="ghost" id="sh-stop">Stop</button>
        </div>
        <p class="muted" style="text-align:center;margin:0">Shake wrists, fingers &amp; shoulders gently for 30s → freeze in sudden stillness → feel tingling warmth settle.</p>
      `;
      const halo = container.querySelector('#sh-halo');
      const orb = container.querySelector('#sh-orb');
      container.querySelector('#sh-go').onclick = () => {
        stopTimers();
        let secs = 30;
        orb.textContent = `Shake lightly · ${secs}s`;
        playTherapyBell('inhale', sfxOn);
        timerId = setInterval(() => {
          secs -= 1;
          if (secs <= 0) {
            stopTimers();
            orb.textContent = 'Stillness · breathe slow';
            halo.style.transform = 'scale(0.9)';
            playTherapyBell('complete', sfxOn);
            saveTherapyLog('Somatic Adrenaline Shake-Out', 'Completed 30-second shake & stillness settle.');
            mountShiftFeedback(container, 'Somatic Shake-Out');
          } else {
            orb.textContent = `Shake · ${secs}s`;
            halo.style.transitionDuration = '0.25s';
            halo.style.transform = secs % 2 === 0 ? 'translateX(-7px) scale(1.07)' : 'translateX(7px) scale(1.07)';
          }
        }, 1000);
      };
      container.querySelector('#sh-stop').onclick = () => {
        stopTimers();
        orb.textContent = 'Settled';
        halo.style.transform = '';
      };
      return;
    }

    if (id === 'jpmr') {
      container.innerHTML = `
        <div class="jpmr-bodymap" aria-hidden="true">
          <svg viewBox="0 0 120 180">
            <circle id="jp-head" class="jpmr-part" cx="60" cy="24" r="16" />
            <path id="jp-shoulders" class="jpmr-part" d="M26 54 Q60 40 94 54 L88 68 L32 68 Z" />
            <rect id="jp-torso" class="jpmr-part" x="38" y="68" width="44" height="52" rx="10" />
            <path id="jp-hands" class="jpmr-part" d="M22 56 L32 60 L24 114 L13 110 Z M98 56 L88 60 L96 114 L107 110 Z" />
            <path id="jp-legs" class="jpmr-part" d="M40 122 L56 122 L52 174 L38 174 Z M64 122 L80 122 L82 174 L68 174 Z" />
          </svg>
        </div>
        <div class="card stack" style="gap:0.4rem">
          <strong id="j-grp">Ready (5 illuminated muscle groups)</strong>
          <p id="j-cue" style="margin:0">Uncross ankles and let hands rest in your lap.</p>
          <span id="j-ph" class="badge" style="width:fit-content">Waiting</span>
        </div>
        <div class="row">
          <button type="button" class="primary calm-tap-hero" id="j-go">Start Guided Body Release</button>
          <button type="button" class="ghost" id="j-halt">Stop</button>
        </div>
      `;
      container.querySelector('#j-go').onclick = () => {
        stopTimers();
        let idx = 0;
        let phase = 'tense';
        let secs = 5;
        let lastAnnounce = '';
        const clearParts = () => {
          container.querySelectorAll('.jpmr-part').forEach((p) => p.classList.remove('is-tense', 'is-release'));
        };
        const paint = () => {
          clearParts();
          if (idx >= JPMR_STEPS.length) {
            stopTimers();
            container.querySelectorAll('.jpmr-part').forEach((p) => p.classList.add('is-release'));
            container.querySelector('#j-grp').textContent = 'Full body release complete ✓';
            container.querySelector('#j-cue').textContent = 'Feel the warmth & heaviness settling into your chair.';
            container.querySelector('#j-ph').textContent = 'Released';
            playTherapyBell('complete', sfxOn);
            saveTherapyLog('JPMR', 'Completed 5-group progressive muscle relaxation.');
            mountShiftFeedback(container, 'JPMR');
            return;
          }
          const cur = JPMR_STEPS[idx];
          const el = container.querySelector(`#${cur.partId}`);
          el?.classList.add(phase === 'tense' ? 'is-tense' : 'is-release');
          const phaseKey = `${idx}-${phase}`;
          if (phaseKey !== lastAnnounce) {
            lastAnnounce = phaseKey;
            playTherapyBell(phase === 'tense' ? 'inhale' : 'release', sfxOn);
          }
          container.querySelector('#j-grp').textContent = `${idx + 1}/5: ${cur.group}`;
          if (phase === 'tense') {
            container.querySelector('#j-cue').textContent = `${cur.cue} Hold gently…`;
            container.querySelector('#j-ph').textContent = `Hold tension · ${secs}s`;
          } else {
            container.querySelector('#j-cue').textContent = 'Drop tension 100% now while exhaling softly.';
            container.querySelector('#j-ph').textContent = `Melt & release · ${secs}s`;
          }
        };
        paint();
        timerId = setInterval(() => {
          secs -= 1;
          if (secs <= 0) {
            if (phase === 'tense') {
              phase = 'release';
              secs = 12;
            } else {
              idx += 1;
              phase = 'tense';
              secs = 5;
            }
          }
          paint();
        }, 1000);
      };
      container.querySelector('#j-halt').onclick = () => stopTimers();
      return;
    }

    if (id === 'tipp') {
      container.innerHTML = `
        <div class="stack">
          <label class="check-label"><input type="checkbox" data-tp="1" /><span><strong>T — Temperature:</strong> Splash cool water on your face or wrists for 15–30s (skip if cardiac/beta-blocker caution applies).</span></label>
          <label class="check-label"><input type="checkbox" data-tp="2" /><span><strong>I — Intense brief movement:</strong> Brisk walk or 30s stretch to burn excess adrenaline.</span></label>
          <label class="check-label"><input type="checkbox" data-tp="3" /><span><strong>P — Paced breathing:</strong> Inhale 4s, exhale slowly 6s.</span></label>
          <label class="check-label"><input type="checkbox" data-tp="4" /><span><strong>P — Paired muscle release:</strong> Drop shoulders &amp; unclench jaw on each exhale.</span></label>
          <button type="button" class="primary calm-tap-hero" id="tipp-save">Lock In TIPP Body Reset ✓</button>
        </div>
      `;
      container.querySelectorAll('[data-tp]').forEach((cb) => {
        cb.onchange = () => playTherapyBell('step', sfxOn);
      });
      container.querySelector('#tipp-save').onclick = () => {
        playTherapyBell('complete', sfxOn);
        saveTherapyLog('DBT TIPP', 'Completed physiological distress-tolerance reset.');
        mountShiftFeedback(container, 'DBT TIPP');
      };
      return;
    }

    if (id === 'stop') {
      container.innerHTML = `
        <div class="breath-canopy" style="min-height:11.5rem">
          <div class="breath-core" id="st-orb" style="width:9.5rem;height:9.5rem">Thumb off Send · 30s</div>
        </div>
        <button type="button" class="primary calm-tap-hero" id="st-timer-go">Start 30s Cool-Down Radar</button>
        <div class="nriti-input-group"><label for="st-s" class="nriti-input-label"><span>S — What urge just hit?</span><span class="edit-cue">✏️ Type here</span></label><input id="st-s" placeholder="Type here… (e.g. ${escapeHtml(custom.prefillA || 'Send an angry text / walk out')})" value="${escapeHtml(custom.pickedPrompt || '')}" /></div>
        <div class="nriti-input-group"><label for="st-p" class="nriti-input-label"><span>P — Proceed mindfully: One safer move for tomorrow-you</span><span class="edit-cue">✏️ Type here</span></label><input id="st-p" placeholder="Type here… (e.g. ${escapeHtml(custom.prefillNext || 'Wait 20 min & drink water first')})" /></div>
        <button type="button" class="primary" id="stop-save">Save STOP pause</button>
      `;
      container.querySelector('#st-timer-go').onclick = () => {
        stopTimers();
        let left = 30;
        const orb = container.querySelector('#st-orb');
        playTherapyBell('inhale', sfxOn);
        timerId = setInterval(() => {
          left -= 1;
          if (left <= 0) {
            stopTimers();
            orb.textContent = 'Adrenaline passed ✓';
            playTherapyBell('complete', sfxOn);
          } else {
            orb.textContent = `Hold steady · ${left}s`;
          }
        }, 1000);
      };
      container.querySelector('#stop-save').onclick = () => {
        const s = container.querySelector('#st-s').value.trim();
        const p = container.querySelector('#st-p').value.trim();
        if (!s && !p) return;
        playTherapyBell('complete', sfxOn);
        saveTherapyLog('DBT STOP', `Urge: ${s} → Mindful choice: ${p}`);
        mountShiftFeedback(container, 'DBT STOP');
      };
      return;
    }

    if (id === 'opposite_action') {
      container.innerHTML = `
        <div class="nriti-input-group"><label for="oa-emo" class="nriti-input-label"><span>1. Emotion &amp; urge</span><span class="edit-cue">✏️ Type here</span></label><input id="oa-emo" placeholder="Type here… (e.g. ${escapeHtml(custom.prefillB || 'Shame urging me to hide in my room')})" /></div>
        <div class="field">
          <label for="oa-fit">2. Does this emotion fit actual physical danger or mistreatment?</label>
          <select id="oa-fit">
            <option value="no">No — I am safe, the urge is unhelpful avoidance/shame</option>
            <option value="yes">Yes — there is real danger, abuse, or boundary violation</option>
          </select>
        </div>
        <div class="nriti-input-group"><label for="oa-act" class="nriti-input-label"><span>3. If safe: One physical opposite action right now</span><span class="edit-cue">✏️ Type here</span></label><input id="oa-act" placeholder="Type here… (e.g. ${escapeHtml(custom.prefillNext || 'Sit up, step out for tea, text one friend')})" value="${escapeHtml(custom.pickedPrompt || '')}" /></div>
        <button type="button" class="primary calm-tap-hero" id="oa-save">Commit to Opposite Action ✓</button>
        <p id="oa-warn" class="error-text" hidden style="margin:0">Do NOT use Opposite Action here—if there is real danger or abuse, open Get Help immediately.</p>
      `;
      container.querySelector('#oa-fit').onchange = (e) => {
        container.querySelector('#oa-warn').hidden = e.target.value !== 'yes';
      };
      container.querySelector('#oa-save').onclick = () => {
        if (container.querySelector('#oa-fit').value === 'yes') {
          container.querySelector('#oa-warn').hidden = false;
          return;
        }
        const emo = container.querySelector('#oa-emo').value.trim();
        const act = container.querySelector('#oa-act').value.trim();
        if (!emo && !act) return;
        playTherapyBell('complete', sfxOn);
        saveTherapyLog('DBT Opposite Action', `${emo} → Opposite step: ${act}`);
        mountShiftFeedback(container, 'DBT Opposite Action');
      };
      return;
    }

    if (id === 'radical_acceptance') {
      let holdPct = 0;
      let holdInt = null;
      container.innerHTML = `
        <div class="nriti-input-group"><label for="ra-fight" class="nriti-input-label"><span>1. Reality you’re tired of wrestling today</span><span class="edit-cue">✏️ Type here</span></label><input id="ra-fight" placeholder="Type here… (e.g. ${escapeHtml(custom.prefillA || "What happened can't be undone tonight")})" value="${escapeHtml(custom.pickedPrompt || '')}" /></div>
        <button type="button" class="stone-hold-btn" id="ra-stone">
          <span class="stone-fill" id="ra-fill"></span>
          <span id="ra-stone-txt">Hold for 3s to set down fighting yesterday…</span>
        </button>
        <div class="nriti-input-group"><label for="ra-next" class="nriti-input-label"><span>2. Now that it's on the ground—what protects your peace next?</span><span class="edit-cue">✏️ Type here</span></label><input id="ra-next" placeholder="Type here… (e.g. ${escapeHtml(custom.prefillNext || 'Rest tonight, mute their thread, or plan tomorrow')})" /></div>
        <button type="button" class="primary" id="ra-save">Save Acceptance &amp; Boundary ✓</button>
      `;
      const stoneBtn = container.querySelector('#ra-stone');
      const fillEl = container.querySelector('#ra-fill');
      const txtEl = container.querySelector('#ra-stone-txt');
      const stopHold = () => {
        clearInterval(holdInt);
        if (holdPct < 100) {
          holdPct = 0;
          fillEl.style.width = '0%';
          txtEl.textContent = 'Hold for 3s to set down fighting yesterday…';
        }
      };
      stoneBtn.addEventListener('pointerdown', () => {
        if (holdPct >= 100) return;
        clearInterval(holdInt);
        holdInt = setInterval(() => {
          holdPct = Math.min(100, holdPct + 4);
          fillEl.style.width = `${holdPct}%`;
          if (holdPct >= 100) {
            clearInterval(holdInt);
            txtEl.textContent = 'Set down cleanly ✓ — I don’t have to like it to protect my peace now.';
            playTherapyBell('release', sfxOn);
          }
        }, 110);
      });
      stoneBtn.addEventListener('pointerup', stopHold);
      stoneBtn.addEventListener('pointerleave', stopHold);
      container.querySelector('#ra-save').onclick = () => {
        const f = container.querySelector('#ra-fight').value.trim();
        const n = container.querySelector('#ra-next').value.trim();
        if (!f && !n) return;
        playTherapyBell('complete', sfxOn);
        saveTherapyLog('DBT Radical Acceptance', `Fact: ${f} → Peace boundary: ${n}`);
        mountShiftFeedback(container, 'Radical Acceptance');
      };
      return;
    }

    if (id === 'abc') {
      container.innerHTML = `
        <img class="plate-wide" src="/assets/plate-journal.jpg" alt="Open vintage diary with fountain pen" />
        <div class="nriti-input-group"><label for="ab-a" class="nriti-input-label"><span>A — Facts only (what happened?)</span><span class="edit-cue">✏️ Type here</span></label><input id="ab-a" placeholder="Type here… (e.g. ${escapeHtml(custom.prefillA || 'Scored lower than expected on midterm')})" /></div>
        <div class="nriti-input-group"><label for="ab-b" class="nriti-input-label"><span>B — Harsh thought / story</span><span class="edit-cue">✏️ Type here</span></label><input id="ab-b" placeholder="Type here… (e.g. ${escapeHtml(custom.prefillB || 'I am incompetent and will fail everything')})" value="${escapeHtml(custom.pickedPrompt || '')}" /></div>
        <div class="field">
          <label for="ab-dist">1-Tap Brain-Trap Spotter</label>
          <div class="chips" style="justify-content:flex-start" id="ab-trap-chips">
            ${COGNITIVE_DISTORTIONS.slice(0, 6)
              .map(
                (d) =>
                  `<button type="button" data-trap="${escapeHtml(d.name)}" style="min-height:48px;font-size:0.88rem">${escapeHtml(d.name)}</button>`,
              )
              .join('')}
          </div>
          <select id="ab-dist">
            <option value="">Or pick from all thinking traps…</option>
            ${COGNITIVE_DISTORTIONS.map((d) => `<option value="${d.name}">${d.name} (${d.example})</option>`).join('')}
          </select>
        </div>
        <div class="nriti-input-group"><label for="ab-d" class="nriti-input-label"><span>D — Fairer verdict (friend's voice)</span><span class="edit-cue">✏️ Type here</span></label><input id="ab-d" placeholder="Type here… (e.g. ${escapeHtml((custom.chipsSecondary && custom.chipsSecondary[0]) || 'One exam shows what needs work, not my whole worth')})" /></div>
        <div class="nriti-input-group"><label for="ab-e" class="nriti-input-label"><span>E — Tiny next step</span><span class="edit-cue">✏️ Type here</span></label><input id="ab-e" placeholder="Type here… (e.g. ${escapeHtml(custom.prefillNext || 'Review 1 heading for 10 min after tea')})" /></div>
        <button type="button" class="primary calm-tap-hero" id="ab-save">Save Thought Trial ✓</button>
      `;
      container.querySelectorAll('[data-trap]').forEach((btn) => {
        btn.onclick = () => {
          playTherapyBell('step', sfxOn);
          container.querySelector('#ab-dist').value = btn.dataset.trap;
          container.querySelectorAll('[data-trap]').forEach((b) => {
            b.className = b.dataset.trap === btn.dataset.trap ? 'primary' : '';
          });
        };
      });
      container.querySelector('#ab-save').onclick = () => {
        const a = container.querySelector('#ab-a').value.trim();
        const b = container.querySelector('#ab-b').value.trim();
        const dist = container.querySelector('#ab-dist').value;
        const d = container.querySelector('#ab-d').value.trim();
        const e = container.querySelector('#ab-e').value.trim();
        if (!a && !b) return;
        const updatedAbc = [{ ts: Date.now(), a, b, dist, c: '', d, e }, ...(state.abcEntries || [])];
        state.abcEntries = updatedAbc;
        setState({ abcEntries: updatedAbc }, { silent: true });
        playTherapyBell('complete', sfxOn);
        saveTherapyLog('CBT ABCDE', `A: ${a} | B: ${b}${dist ? ` (${dist})` : ''} | Reframe: ${d}`);
        mountShiftFeedback(container, 'CBT Thought Trial');
      };
      return;
    }

    if (id === 'worry_control') {
      const parkedItems = [];
      const controlItems = [];
      const quickOut = Array.isArray(custom.chipsPrimary) && custom.chipsPrimary.length ? custom.chipsPrimary : ['Others’ reactions', 'Worst-case grades'];
      const quickIn = Array.isArray(custom.chipsSecondary) && custom.chipsSecondary.length ? custom.chipsSecondary : ['10 mins on 1 small task', 'Drink water & sleep'];
      container.innerHTML = `
        <div class="worry-orbit-grid">
          <div class="worry-bucket is-active-control">
            <strong>In My Control Today</strong>
            <div class="calm-choice-chips">${quickIn.map((x) => `<button type="button" class="calm-choice-chip" data-wi="${escapeHtml(x)}">+ ${escapeHtml(x)}</button>`).join('')}</div>
            <div class="nriti-input-group">
              <label for="wc-in" class="nriti-input-label"><span>Add your own step</span><span class="edit-cue">✏️ Type here</span></label>
              <input id="wc-in" placeholder="Type tiny step… (e.g. ${escapeHtml(custom.prefillNext || '10 mins on one topic')})" />
            </div>
            <button type="button" class="primary" id="wc-add-in">Keep in today’s circle</button>
            <div id="wc-in-list" class="stack"></div>
          </div>
          <div class="worry-bucket">
            <strong>5 PM Tomorrow Vault (Out of Control)</strong>
            <div class="calm-choice-chips">${quickOut.map((x) => `<button type="button" class="calm-choice-chip" data-wo="${escapeHtml(x)}">+ ${escapeHtml(x)}</button>`).join('')}</div>
            <div class="nriti-input-group">
              <label for="wc-out" class="nriti-input-label"><span>Add your own worry to park</span><span class="edit-cue">✏️ Type here</span></label>
              <input id="wc-out" placeholder="Type heavy worry… (e.g. ${escapeHtml(custom.prefillA || 'What others think')})" />
            </div>
            <button type="button" id="wc-add-out">Park in tomorrow vault</button>
            <div id="wc-out-list" class="stack"></div>
          </div>
        </div>
        <button type="button" class="primary calm-tap-hero" id="wc-save">Lock Vault &amp; Save ✓</button>
      `;
      const addControl = (txt) => {
        if (!txt) return;
        controlItems.push(txt);
        playTherapyBell('step', sfxOn);
        const pill = document.createElement('div');
        pill.className = 'worry-parked-chip';
        pill.textContent = `✓ ${txt}`;
        container.querySelector('#wc-in-list').append(pill);
      };
      const addPark = (txt) => {
        if (!txt) return;
        parkedItems.push(txt);
        playTherapyBell('release', sfxOn);
        const pill = document.createElement('div');
        pill.className = 'worry-parked-chip';
        pill.style.opacity = '0.68';
        pill.textContent = `🔒 Parked till tomorrow: ${txt}`;
        container.querySelector('#wc-out-list').append(pill);
      };
      container.querySelectorAll('[data-wi]').forEach((b) => (b.onclick = () => addControl(b.dataset.wi)));
      container.querySelectorAll('[data-wo]').forEach((b) => (b.onclick = () => addPark(b.dataset.wo)));
      container.querySelector('#wc-add-in').onclick = () => {
        const el = container.querySelector('#wc-in');
        addControl(el.value.trim());
        el.value = '';
      };
      container.querySelector('#wc-add-out').onclick = () => {
        const el = container.querySelector('#wc-out');
        addPark(el.value.trim());
        el.value = '';
      };
      container.querySelector('#wc-save').onclick = () => {
        const extraIn = container.querySelector('#wc-in').value.trim();
        const extraOut = container.querySelector('#wc-out').value.trim();
        if (extraIn) addControl(extraIn);
        if (extraOut) addPark(extraOut);
        if (controlItems.length === 0 && parkedItems.length === 0) return;
        playTherapyBell('complete', sfxOn);
        saveTherapyLog('CBT Worry Vault', `Control: ${controlItems.join(', ')} | Parked: ${parkedItems.join(', ')}`);
        mountShiftFeedback(container, 'Worry Vault');
      };
      return;
    }

    if (id === 'defusion') {
      const initial = [
        custom.pickedPrompt || custom.prefillB || 'I am falling behind everyone',
        ...(Array.isArray(custom.chipsPrimary) ? custom.chipsPrimary : ['What if I fail everything?']),
      ].filter(Boolean).slice(0, 3);
      container.innerHTML = `
        <div class="nriti-input-group">
          <label for="df-in" class="nriti-input-label"><span>Add a thought to float away</span><span class="edit-cue">✏️ Type here</span></label>
          <div class="row">
            <input id="df-in" style="flex:1" placeholder="Type a sticky thought… (e.g. ${escapeHtml(custom.prefillB || 'I am falling behind everyone')})" value="${escapeHtml(custom.pickedPrompt || '')}" />
            <button type="button" class="primary" id="df-add">Float thought</button>
          </div>
        </div>
        <div class="stream-pond" id="df-pond">
          ${initial.map((th) => `<button type="button" class="stream-bubble">${escapeHtml(th)}</button>`).join('')}
        </div>
        <p class="muted" style="text-align:center;margin:0">Tap each floating thought bubble to watch it dissolve past you on the stream.</p>
      `;
      const wireBubble = (b) => {
        b.onclick = () => {
          if (b.classList.contains('is-released')) return;
          const original = b.textContent;
          b.classList.add('is-released');
          b.textContent = '✧ Passing cloud — just a thought';
          playTherapyBell('release', sfxOn);
          saveTherapyLog('ACT Thought Stream', `Released sticky thought: "${original}"`);
          const remaining = container.querySelectorAll('.stream-bubble:not(.is-released)').length;
          if (remaining === 0) {
            playTherapyBell('complete', sfxOn);
            mountShiftFeedback(container, 'Thought Stream Defusion');
          }
        };
      };
      container.querySelectorAll('.stream-bubble').forEach(wireBubble);
      container.querySelector('#df-add').onclick = () => {
        const el = container.querySelector('#df-in');
        const txt = el.value.trim();
        if (!txt) return;
        el.value = '';
        const nb = document.createElement('button');
        nb.type = 'button';
        nb.className = 'stream-bubble';
        nb.textContent = txt;
        wireBubble(nb);
        container.querySelector('#df-pond').append(nb);
        playTherapyBell('step', sfxOn);
      };
      return;
    }

    if (id === 'values_compass') {
      const DIRS = [
        { deg: 0, dom: 'Relationships', label: 'N · People & Care' },
        { deg: 90, dom: 'Learning', label: 'E · Learning & Craft' },
        { deg: 180, dom: 'Rest & Play', label: 'S · Rest & Breathing Room' },
        { deg: 270, dom: 'Health', label: 'W · Body & Sleep' },
      ];
      let chosen = DIRS[0];
      container.innerHTML = `
        <div class="compass-wrap">
          <svg class="compass-svg" viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="54" fill="var(--sage-card)" stroke="var(--ochre)" stroke-width="2.5" />
            <text x="60" y="18" text-anchor="middle" font-size="10" font-weight="bold" fill="var(--ink)">CARE</text>
            <text x="104" y="64" text-anchor="middle" font-size="10" font-weight="bold" fill="var(--ink)">STUDY</text>
            <text x="60" y="110" text-anchor="middle" font-size="10" font-weight="bold" fill="var(--ink)">REST</text>
            <text x="16" y="64" text-anchor="middle" font-size="10" font-weight="bold" fill="var(--ink)">BODY</text>
            <g class="compass-needle" id="vc-needle">
              <polygon points="60,22 66,60 60,54 54,60" fill="var(--ochre)" />
              <polygon points="60,98 66,60 60,66 54,60" fill="var(--moss)" opacity="0.65" />
            </g>
            <circle cx="60" cy="60" r="5" fill="var(--ink)" />
          </svg>
        </div>
        <div class="calm-choice-chips" style="justify-content:center">
          ${DIRS.map((d, idx) => `<button type="button" class="calm-choice-chip${idx === 0 ? ' is-picked' : ''}" data-vc-dir="${idx}">${d.label}</button>`).join('')}
        </div>
        <div class="nriti-input-group"><label for="vc-act" class="nriti-input-label"><span>One tiny 10-minute move pointing that direction today</span><span class="edit-cue">✏️ Type here</span></label><input id="vc-act" placeholder="Type here… (e.g. ${escapeHtml(custom.prefillNext || 'Drink warm water / read 2 pages / text one friend')})" value="${escapeHtml(custom.pickedPrompt || '')}" /></div>
        <button type="button" class="primary calm-tap-hero" id="vc-save">Set Compass &amp; Commit ✓</button>
      `;
      container.querySelectorAll('[data-vc-dir]').forEach((btn) => {
        btn.onclick = () => {
          chosen = DIRS[Number(btn.dataset.vcDir)];
          container.querySelectorAll('[data-vc-dir]').forEach((b) => b.classList.remove('is-picked'));
          btn.classList.add('is-picked');
          container.querySelector('#vc-needle').style.transform = `rotate(${chosen.deg}deg)`;
          playTherapyBell('step', sfxOn);
        };
      });
      container.querySelector('#vc-save').onclick = () => {
        const act = container.querySelector('#vc-act').value.trim();
        if (!act) return;
        playTherapyBell('complete', sfxOn);
        saveTherapyLog('ACT Values Compass', `${chosen.dom}: ${act}`);
        mountShiftFeedback(container, 'Values Compass');
      };
      return;
    }

    if (id === 'rain') {
      container.innerHTML = `
        <div class="nriti-input-group"><label for="rn-r" class="nriti-input-label"><span>R — Recognize what feeling is here</span><span class="edit-cue">✏️ Type here</span></label><input id="rn-r" placeholder="Type here… (e.g. ${escapeHtml(custom.prefillA || 'Tight chest, heavy loneliness')})" /></div>
        <div class="nriti-input-group"><label for="rn-i" class="nriti-input-label"><span>I — Investigate gently: What does this part need right now?</span><span class="edit-cue">✏️ Type here</span></label><input id="rn-i" placeholder="Type here… (e.g. ${escapeHtml(custom.prefillB || 'Patience, warmth, not being blamed')})" /></div>
        <div class="nriti-input-group"><label for="rn-n" class="nriti-input-label"><span>N — Nurture: One kind gesture or line</span><span class="edit-cue">✏️ Type here</span></label><input id="rn-n" placeholder="Type here… (e.g. ${escapeHtml(custom.prefillNext || 'Warm water and 10 minutes off screen')})" /></div>
        <button type="button" class="primary calm-tap-hero" id="rn-save">Save RAIN Care ✓</button>
      `;
      container.querySelector('#rn-save').onclick = () => {
        const r = container.querySelector('#rn-r').value.trim();
        const n = container.querySelector('#rn-n').value.trim();
        if (!r && !n) return;
        playTherapyBell('complete', sfxOn);
        saveTherapyLog('RAIN Mindfulness', `Recognized: ${r} → Nurtured: ${n}`);
        mountShiftFeedback(container, 'RAIN Mindfulness');
      };
      return;
    }

    // self_compassion
    const friendNote = (custom.chipsSecondary && custom.chipsSecondary[0]) || custom.prefillNext || '';
    container.innerHTML = `
      <div class="breath-canopy" style="min-height:11.5rem">
        <div class="breath-halo" id="sc-halo">
          <div class="breath-core" id="sc-orb">Place hand on chest</div>
        </div>
      </div>
      <button type="button" class="primary calm-tap-hero" id="sc-pulse">Begin 12s Hand-on-Heart Pause</button>
      <div class="card-honey stack" style="gap:0.55rem">
        <p style="margin:0"><strong>1. Name it:</strong> “This hurts right now${custom.prefillA ? ` (${escapeHtml(custom.prefillA)})` : ''}.”</p>
        <p style="margin:0"><strong>2. You aren’t alone:</strong> “${escapeHtml((custom.chipsPrimary && custom.chipsPrimary[0]) || 'Struggling does not mean I am broken—anyone under this weight hurts.')}”</p>
      </div>
      <div class="nriti-input-group"><label for="sc-note" class="nriti-input-label"><span>3. Write or keep one kind line for yourself</span><span class="edit-cue">✏️ Type here</span></label><input id="sc-note" placeholder="Type here… (e.g. ${escapeHtml(friendNote || 'I am doing my best with what I have today')})" /></div>
      <button type="button" class="primary" id="sc-save">Lock In Self-Kindness ✓</button>
    `;
    container.querySelector('#sc-pulse').onclick = () => {
      stopTimers();
      let left = 12;
      const halo = container.querySelector('#sc-halo');
      const orb = container.querySelector('#sc-orb');
      playTherapyBell('inhale', sfxOn);
      halo.style.transform = 'scale(1.14)';
      orb.textContent = `Breathe slowly · ${left}s`;
      timerId = setInterval(() => {
        left -= 1;
        if (left <= 0) {
          stopTimers();
          halo.style.transform = 'scale(1)';
          orb.textContent = 'Warmth locked in ✓';
          playTherapyBell('release', sfxOn);
        } else {
          halo.style.transform = left % 4 < 2 ? 'scale(1.16)' : 'scale(0.96)';
          orb.textContent = `Hand on heart · ${left}s`;
        }
      }, 1000);
    };
    container.querySelector('#sc-save').onclick = () => {
      const note = container.querySelector('#sc-note').value.trim() || 'Practiced Self-Compassion Pause.';
      playTherapyBell('complete', sfxOn);
      saveTherapyLog('Self-Compassion Break', note);
      mountShiftFeedback(container, 'Self-Compassion');
    };
  }

  renderStudio();
  return wrap;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
