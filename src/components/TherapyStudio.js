import { COGNITIVE_DISTORTIONS, THERAPY_TECHNIQUES } from '../lib/therapyCatalog.js';
import { setState } from '../lib/state.js';

const JPMR_STEPS = [
  { group: 'Hands & Forearms', cue: 'Curl both fists gently—feel the tension without hurting.' },
  { group: 'Shoulders & Neck', cue: 'Lift both shoulders softly up toward your ears.' },
  { group: 'Jaw & Forehead', cue: 'Raise your eyebrows slightly and lightly clench your jaw.' },
  { group: 'Chest & Belly', cue: 'Take a full breath in and tighten your stomach gently.' },
  { group: 'Legs & Feet', cue: 'Press your heels gently into the floor and curl your toes.' },
];

export function renderTherapyStudio({ state, onLogSaved }) {
  const wrap = document.createElement('div');
  wrap.className = 'stack';

  let activePillar = 'All';
  let activeId = state.therapyTool || 'cyclic_sigh';
  let timerId = null;

  function stopTimers() {
    clearInterval(timerId);
    timerId = null;
  }

  function saveTherapyLog(technique, summary) {
    const entry = { ts: Date.now(), technique, summary };
    const updated = [entry, ...(state.therapyLogs || [])];
    state.therapyLogs = updated;
    setState({ therapyLogs: updated });
    onLogSaved?.(entry);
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

    wrap.innerHTML = `
      <div class="card-sage stack">
        <div class="between">
          <h3 style="margin:0">Step-by-step calming exercises</h3>
          <span class="badge">${THERAPY_TECHNIQUES.length} guided tools</span>
        </div>
        <p class="muted" style="margin:0">You don’t need to know any therapy jargon—pick how you feel right now and follow the guided steps. Saved entries can go into your Therapist Session Report.</p>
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
        <h3 style="margin:0">${current.title}</h3>
        <p style="margin:0"><strong>When it helps:</strong> ${current.whenToUse}</p>
        <p class="muted" style="margin:0">${current.summary}</p>
        <div class="banner-notice" style="font-size:0.9rem">
          <strong>Safety note:</strong> ${current.caution}
        </div>
        <div id="th-interactive" class="stack"></div>
      </div>

      ${
        logs.length > 0
          ? `<div class="card stack">
              <h3>Your saved therapy practice (${logs.length})</h3>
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
        renderStudio();
      };
    });

    wrap.querySelectorAll('[data-tech]').forEach((btn) => {
      btn.onclick = () => {
        activeId = btn.dataset.tech;
        setState({ therapyTool: activeId });
        renderStudio();
      };
    });

    mountInteractive(current.id, wrap.querySelector('#th-interactive'));
  }

  function mountInteractive(id, container) {
    if (id === 'cyclic_sigh') {
      container.innerHTML = `
        <div class="inline-orb" id="cs-orb" aria-live="polite" style="width:9.5rem;height:9.5rem">Ready</div>
        <div class="row" style="justify-content:center">
          <button type="button" class="primary" id="cs-start">Start 2-minute Cyclic Sigh</button>
          <button type="button" class="ghost" id="cs-stop">Stop</button>
        </div>
        <p class="muted" style="text-align:center;margin:0">Inhale nose (2.5s) → Top-off inhale nose (1s) → Long slow mouth exhale (6s)</p>
      `;
      const orb = container.querySelector('#cs-orb');
      container.querySelector('#cs-start').onclick = () => {
        stopTimers();
        let cycle = 0;
        let step = 0; // 0: inhale1 (2.5s), 1: topoff (1s), 2: exhale (6s)
        const runStep = () => {
          if (cycle >= 12) {
            stopTimers();
            orb.textContent = 'Settled';
            orb.style.transform = '';
            saveTherapyLog('Cyclic Sighing', 'Completed 12 physiological sigh cycles.');
            return;
          }
          if (step === 0) {
            orb.textContent = 'Inhale deeply (nose)';
            orb.style.transform = 'scale(1.12)';
            step = 1;
            timerId = setTimeout(runStep, 2500);
          } else if (step === 1) {
            orb.textContent = 'Quick top-off inhale!';
            orb.style.transform = 'scale(1.24)';
            step = 2;
            timerId = setTimeout(runStep, 1100);
          } else {
            orb.textContent = 'Long slow exhale (mouth)';
            orb.style.transform = 'scale(0.84)';
            step = 0;
            cycle += 1;
            timerId = setTimeout(runStep, 6000);
          }
        };
        runStep();
      };
      container.querySelector('#cs-stop').onclick = () => {
        clearTimeout(timerId);
        orb.textContent = 'Paused';
        orb.style.transform = '';
      };
      return;
    }

    if (id === 'jpmr') {
      container.innerHTML = `
        <img class="plate-wide" src="/assets/plate-jpmr.jpg" alt="Calm hands resting on cotton shawl" />
        <div class="card stack" style="gap:0.4rem">
          <strong id="j-grp">Ready (5 muscle groups)</strong>
          <p id="j-cue" style="margin:0">Sit comfortably and uncross your ankles.</p>
          <span id="j-ph" class="badge" style="width:fit-content">Waiting</span>
        </div>
        <div class="row">
          <button type="button" class="primary" id="j-go">Start JPMR</button>
          <button type="button" class="ghost" id="j-halt">Stop</button>
        </div>
      `;
      container.querySelector('#j-go').onclick = () => {
        stopTimers();
        let idx = 0;
        let phase = 'tense';
        let secs = 5;
        const paint = () => {
          if (idx >= JPMR_STEPS.length) {
            stopTimers();
            container.querySelector('#j-grp').textContent = 'JPMR complete';
            container.querySelector('#j-cue').textContent = 'Notice the warmth and heaviness in your body.';
            container.querySelector('#j-ph').textContent = 'Done';
            saveTherapyLog('JPMR', 'Completed 5-group progressive muscle relaxation.');
            return;
          }
          const cur = JPMR_STEPS[idx];
          container.querySelector('#j-grp').textContent = `${idx + 1}/5: ${cur.group}`;
          if (phase === 'tense') {
            container.querySelector('#j-cue').textContent = `${cur.cue} Breathe in gently…`;
            container.querySelector('#j-ph').textContent = `Tense · ${secs}s`;
          } else {
            container.querySelector('#j-cue').textContent = 'Drop tension completely while breathing out slowly.';
            container.querySelector('#j-ph').textContent = `Release · ${secs}s`;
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
          <label class="check-label"><input type="checkbox" id="t-1" /><span><strong>T — Temperature:</strong> Splash cool water on your face or hold a cool cloth over eyes/cheeks for 15–30s (skip if cardiac/beta-blocker caution applies).</span></label>
          <label class="check-label"><input type="checkbox" id="t-2" /><span><strong>I — Intense brief movement:</strong> Walk briskly or do 30–60s of movement to burn off adrenaline.</span></label>
          <label class="check-label"><input type="checkbox" id="t-3" /><span><strong>P — Paced breathing:</strong> Inhale 4s, exhale slowly 6s.</span></label>
          <label class="check-label"><input type="checkbox" id="t-4" /><span><strong>P — Paired muscle release:</strong> Drop shoulders and unclench jaw on each exhale.</span></label>
          <button type="button" class="primary" id="tipp-save">Log TIPP reset</button>
        </div>
      `;
      container.querySelector('#tipp-save').onclick = () => {
        saveTherapyLog('DBT TIPP', 'Completed physiological distress-tolerance reset.');
        renderStudio();
      };
      return;
    }

    if (id === 'stop') {
      container.innerHTML = `
        <div class="field"><label for="st-s">S — Stop &amp; freeze for 5 seconds. What urge just hit?</label><input id="st-s" placeholder="e.g. Wanting to send an angry reply / skip class" /></div>
        <div class="field"><label for="st-o">O — Observe: What are the objective facts vs your body’s reaction?</label><input id="st-o" placeholder="e.g. Heart racing, they haven't replied in 2 hours" /></div>
        <div class="field"><label for="st-p">P — Proceed mindfully: What choice helps tomorrow-you?</label><input id="st-p" placeholder="e.g. Put phone down for 20 min, drink water first" /></div>
        <button type="button" class="primary" id="stop-save">Save STOP pause</button>
      `;
      container.querySelector('#stop-save').onclick = () => {
        const s = container.querySelector('#st-s').value.trim();
        const p = container.querySelector('#st-p').value.trim();
        if (!s && !p) return;
        saveTherapyLog('DBT STOP', `Urge: ${s} → Mindful choice: ${p}`);
        renderStudio();
      };
      return;
    }

    if (id === 'opposite_action') {
      container.innerHTML = `
        <div class="field"><label for="oa-emo">1. Emotion &amp; urge</label><input id="oa-emo" placeholder="e.g. Shame urging me to hide in my room" /></div>
        <div class="field">
          <label for="oa-fit">2. Does this emotion fit actual physical danger or mistreatment?</label>
          <select id="oa-fit">
            <option value="no">No — I am safe, the urge is unhelpful avoidance/shame</option>
            <option value="yes">Yes — there is real danger, abuse, or boundary violation</option>
          </select>
        </div>
        <div class="field"><label for="oa-act">3. If safe: What is the physical opposite action?</label><input id="oa-act" placeholder="e.g. Sit up, step out for tea, text one friend" /></div>
        <button type="button" class="primary" id="oa-save">Save Opposite Action plan</button>
        <p id="oa-warn" class="error-text" hidden style="margin:0">Do NOT use Opposite Action here—if there is real danger or abuse, open Get Help or protect your safety.</p>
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
        saveTherapyLog('DBT Opposite Action', `${emo} → Opposite step: ${act}`);
        renderStudio();
      };
      return;
    }

    if (id === 'radical_acceptance') {
      container.innerHTML = `
        <div class="field"><label for="ra-fight">1. Reality I am fighting right now</label><input id="ra-fight" placeholder="e.g. My grade / breakup / family expectation already happened" /></div>
        <div class="field"><label for="ra-stmt">2. Non-approving acceptance statement</label><input id="ra-stmt" value="I don’t have to like this for it to be the starting reality today." /></div>
        <div class="field"><label for="ra-next">3. One boundary or next action within my control</label><input id="ra-next" placeholder="e.g. Talk to advisor / rest tonight and plan tomorrow" /></div>
        <button type="button" class="primary" id="ra-save">Save Acceptance reflection</button>
      `;
      container.querySelector('#ra-save').onclick = () => {
        const f = container.querySelector('#ra-fight').value.trim();
        const n = container.querySelector('#ra-next').value.trim();
        if (!f && !n) return;
        saveTherapyLog('DBT Radical Acceptance', `Fact: ${f} → Next step: ${n}`);
        renderStudio();
      };
      return;
    }

    if (id === 'abc') {
      container.innerHTML = `
        <img class="plate-wide" src="/assets/plate-journal.jpg" alt="Open vintage diary with fountain pen" />
        <div class="field"><label for="ab-a">A — What happened? (Facts only)</label><input id="ab-a" placeholder="e.g. Scored lower than expected on midterm" /></div>
        <div class="field"><label for="ab-b">B — Automatic belief / thought</label><input id="ab-b" placeholder="e.g. I am incompetent and will fail everything" /></div>
        <div class="field">
          <label for="ab-dist">Spot any thinking trap (CBT Distortion)</label>
          <select id="ab-dist">
            <option value="">Optional — pick a thinking trap…</option>
            ${COGNITIVE_DISTORTIONS.map((d) => `<option value="${d.name}">${d.name} (${d.example})</option>`).join('')}
          </select>
        </div>
        <div class="field"><label for="ab-c">C — Feeling &amp; action consequence</label><input id="ab-c" placeholder="e.g. Panicked, froze, stopped studying" /></div>
        <div class="field"><label for="ab-d">D — Balanced reframe (what would you tell a friend?)</label><input id="ab-d" placeholder="e.g. One exam shows which topic needs focus, not my worth" /></div>
        <div class="field"><label for="ab-e">E — Next calm step</label><input id="ab-e" placeholder="e.g. Review 1 chapter for 15 min tomorrow" /></div>
        <button type="button" class="primary" id="ab-save">Save ABCDE Worksheet</button>
      `;
      container.querySelector('#ab-save').onclick = () => {
        const a = container.querySelector('#ab-a').value.trim();
        const b = container.querySelector('#ab-b').value.trim();
        const dist = container.querySelector('#ab-dist').value;
        const c = container.querySelector('#ab-c').value.trim();
        const d = container.querySelector('#ab-d').value.trim();
        const e = container.querySelector('#ab-e').value.trim();
        if (!a && !b) return;
        const updatedAbc = [{ ts: Date.now(), a, b, dist, c, d, e }, ...(state.abcEntries || [])];
        state.abcEntries = updatedAbc;
        setState({ abcEntries: updatedAbc });
        saveTherapyLog('CBT ABCDE', `A: ${a} | B: ${b}${dist ? ` (${dist})` : ''} | Reframe: ${d}`);
        renderStudio();
      };
      return;
    }

    if (id === 'worry_control') {
      container.innerHTML = `
        <div class="field"><label for="wc-in">In my control today (even 10%)</label><input id="wc-in" placeholder="e.g. Studying 1 topic, sleeping by 12, texting a friend" /></div>
        <div class="field"><label for="wc-out">Outside my control right now (park for 5 PM worry slot)</label><input id="wc-out" placeholder="e.g. How hard the paper is, what others think" /></div>
        <button type="button" class="primary" id="wc-save">Save Circle of Control</button>
      `;
      container.querySelector('#wc-save').onclick = () => {
        const inside = container.querySelector('#wc-in').value.trim();
        const outside = container.querySelector('#wc-out').value.trim();
        if (!inside && !outside) return;
        saveTherapyLog('CBT Circle of Control', `In control: ${inside} | Parked: ${outside}`);
        renderStudio();
      };
      return;
    }

    if (id === 'defusion') {
      container.innerHTML = `
        <div class="field"><label for="df-in">Sticky painful thought</label><input id="df-in" placeholder="e.g. I am falling behind everyone" /></div>
        <button type="button" class="primary" id="df-run">Defuse this thought</button>
        <div id="df-out" class="card-sage stack" hidden></div>
      `;
      container.querySelector('#df-run').onclick = () => {
        const thought = container.querySelector('#df-in').value.trim() || 'I am not good enough';
        const out = container.querySelector('#df-out');
        out.hidden = false;
        out.innerHTML = `
          <p style="margin:0"><strong>1. Name it as a thought, not a fact:</strong><br/>“I notice I am having the thought that <em>${escapeHtml(thought)}</em>.”</p>
          <p style="margin:0"><strong>2. Thank the mind:</strong><br/>“Thanks, mind—that’s a loud protective story today, not an order I have to obey.”</p>
          <p style="margin:0"><strong>3. Floating leaf:</strong><br/>Picture placing “${escapeHtml(thought)}” on a leaf in a slow stream and watching it drift past without chasing it.</p>
        `;
        saveTherapyLog('ACT Defusion', `Defused: "${thought}"`);
      };
      return;
    }

    if (id === 'values_compass') {
      container.innerHTML = `
        <div class="field">
          <label for="vc-dom">Choose one compass direction</label>
          <select id="vc-dom">
            <option value="Relationships">Connection &amp; Relationships (how I treat people I care about)</option>
            <option value="Learning">Studies &amp; Craft (curiosity over perfection)</option>
            <option value="Rest & Play">Rest &amp; Play (allowing joy without earning it)</option>
            <option value="Health">Body &amp; Health (sleep, food, movement)</option>
          </select>
        </div>
        <div class="field"><label for="vc-act">One tiny 10-minute action today (even if anxiety rides along)</label><input id="vc-act" placeholder="e.g. Eat a warm meal / read 2 pages / call sister" /></div>
        <button type="button" class="primary" id="vc-save">Commit to one tiny step</button>
      `;
      container.querySelector('#vc-save').onclick = () => {
        const dom = container.querySelector('#vc-dom').value;
        const act = container.querySelector('#vc-act').value.trim();
        if (!act) return;
        saveTherapyLog('ACT Values Compass', `${dom}: ${act}`);
        renderStudio();
      };
      return;
    }

    if (id === 'rain') {
      container.innerHTML = `
        <div class="field"><label for="rn-r">R — Recognize: What feeling or sensation is here right now?</label><input id="rn-r" placeholder="e.g. Tight chest, heavy loneliness" /></div>
        <div class="field"><label for="rn-i">I — Investigate gently: What does this hurting part need most?</label><input id="rn-i" placeholder="e.g. Reassurance that I am not abandoned" /></div>
        <div class="field"><label for="rn-n">N — Nurture: One kind phrase or physical gesture (hand on heart, warm tea)</label><input id="rn-n" placeholder="e.g. It makes sense I feel raw right now; I am here for myself" /></div>
        <button type="button" class="primary" id="rn-save">Save RAIN check-in</button>
      `;
      container.querySelector('#rn-save').onclick = () => {
        const r = container.querySelector('#rn-r').value.trim();
        const n = container.querySelector('#rn-n').value.trim();
        if (!r && !n) return;
        saveTherapyLog('RAIN Mindfulness', `Recognized: ${r} → Nurtured: ${n}`);
        renderStudio();
      };
      return;
    }

    // self_compassion
    container.innerHTML = `
      <div class="card-honey stack" style="gap:0.55rem">
        <p style="margin:0"><strong>1. Mindfulness:</strong> “This is a moment of pain. It really hurts right now.”</p>
        <p style="margin:0"><strong>2. Common Humanity:</strong> “Struggling does not mean I am broken—thousands of students feel this quietly too.”</p>
        <p style="margin:0"><strong>3. Kindness:</strong> Place a hand gently over your chest or shoulder and say: “May I give myself the patience I need tonight.”</p>
      </div>
      <div class="field"><label for="sc-note">Write one kind line for yourself (optional)</label><input id="sc-note" placeholder="e.g. I am doing my best with what I have today" /></div>
      <button type="button" class="primary" id="sc-save">Save Self-Compassion pause</button>
    `;
    container.querySelector('#sc-save').onclick = () => {
      const note = container.querySelector('#sc-note').value.trim() || 'Practiced Neff Self-Compassion Break.';
      saveTherapyLog('Self-Compassion Break', note);
      renderStudio();
    };
  }

  renderStudio();
  return wrap;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
