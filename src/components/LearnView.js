import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState } from '../lib/state.js';
import {
  startSleepMusic,
  stopSleepMusic,
  getSleepAudioStatus,
  createVoiceRecorder,
} from '../lib/sleepAudio.js';

const PHQ9_QUESTIONS = [
  'Little interest or pleasure in doing things',
  'Feeling down, depressed, or hopeless',
  'Trouble falling or staying asleep, or sleeping too much',
  'Feeling tired or having little energy',
  'Poor appetite or overeating',
  'Feeling bad about yourself — or that you are a failure',
  'Trouble concentrating on things, such as reading or studying',
  'Moving or speaking slowly, or being fidgety/restless',
  'Thoughts that you would be better off dead, or of hurting yourself in some way',
];

const GAD7_QUESTIONS = [
  'Feeling nervous, anxious, or on edge',
  'Not being able to stop or control worrying',
  'Worrying too much about different things',
  'Trouble relaxing',
  'Being so restless that it is hard to sit still',
  'Becoming easily annoyed or irritable',
  'Feeling afraid, as if something awful might happen',
];

const UCLA3_QUESTIONS = [
  'How often do you feel that you lack companionship?',
  'How often do you feel left out?',
  'How often do you feel isolated from others?',
];

const SELF_IMAGE_QUESTIONS = [
  'I feel I do not have much to be proud of right now',
  'I find myself comparing my body or life harshly to people around me',
  'I feel like a failure when things go wrong in class or relationships',
  'I feel uncomfortable or overly critical when I see myself in a mirror or photo',
  'I struggle to believe I deserve kindness on days when I am unproductive',
  'I feel I must hide parts of who I am so people will accept me',
];

const JPMR_STEPS = [
  { group: 'Hands & Forearms', cue: 'Curl both fists gently—feel the tension without hurting.' },
  { group: 'Shoulders & Neck', cue: 'Lift both shoulders softly up toward your ears.' },
  { group: 'Jaw & Forehead', cue: 'Raise your eyebrows slightly and lightly clench your jaw.' },
  { group: 'Chest & Belly', cue: 'Take a full breath in and tighten your stomach gently.' },
  { group: 'Legs & Feet', cue: 'Press your heels gently into the floor and curl your toes.' },
];

const DAILY_AFFIRMATIONS = [
  'I do not have to earn rest by exhausting myself first.',
  'My worth does not drop because of one hard week or one bad score.',
  'I am allowed to ask for help, even if people around me act like everything is fine.',
  'I am learning to speak to myself the way I would speak to a close friend.',
  'My body is carrying me through a lot right now; it deserves gentleness.',
];

const INKBLOT_PLATES = [
  {
    id: 'blot-1',
    img: '/assets/inkblot-1.jpg',
    title: 'Plate I — Indigo & Charcoal',
    prompt: 'Look calmly at the shape. What does it remind you of first—a whole form, or smaller details?',
  },
  {
    id: 'blot-2',
    img: '/assets/inkblot-2.jpg',
    title: 'Plate II — Indigo & Madder Wash',
    prompt: 'Notice any movement, tension, or warmth you see here. What mood does this image hold for you today?',
  },
  {
    id: 'blot-3',
    img: '/assets/inkblot-3.jpg',
    title: 'Plate III — Charcoal & Sage Mist',
    prompt: 'If this inkblot were a scene from your week, what would be happening in it?',
  },
];

const PROGRAMMES = [
  {
    id: 'procrastination',
    title: 'Procrastination & starting (5 days)',
    plate: '/assets/plate-exams.jpg',
    plateAlt: 'An open notebook beside a window and a sapling in a tin pot',
    days: [
      'Day 1: Name the smallest 5-minute action—open the document and write 3 headings.',
      'Day 2: Notice what feeling makes you avoid the task (fear of doing badly, boredom, overwhelm).',
      'Day 3: Work for one 15-minute focus block, then stop on purpose.',
      'Day 4: Study beside another person in the library or a quiet room—no pressure to talk.',
      'Day 5: Review what worked gently; drop the rest.',
    ],
  },
  {
    id: 'exams',
    title: 'Exam stress & sleep (5 days)',
    plate: '/assets/plate-sleep.jpg',
    plateAlt: 'Neem branches under a thin crescent moon over rooftops',
    days: [
      'Day 1: Pick one wake-up window within 45 minutes and get 10 minutes of daylight.',
      'Day 2: Write tomorrow’s top 2 topics on paper before 9 PM so your brain can put them down.',
      'Day 3: Practice a 20-minute screen-free wind-down with 60 BPM sleep music.',
      'Day 4: Replace "If I fail, it is over" with one realistic backup plan.',
      'Day 5: Eat one proper meal and take a 15-minute walk without revision notes.',
    ],
  },
  {
    id: 'friends',
    title: 'Making friends on campus (6 days)',
    plate: '/assets/plate-loneliness.jpg',
    plateAlt: 'Two chairs and two cups of chai on a verandah',
    days: [
      'Day 1: Sit in a common area or mess table instead of eating alone in your room.',
      'Day 2: Ask one classmate a small practical question (notes, schedule, chai).',
      'Day 3: Notice one campus club, hobby group, or online community that meets weekly.',
      'Day 4: Attend one club meeting for 20 minutes—you only have to listen.',
      'Day 5: Send a short text to someone from home or school just to check in.',
      'Day 6: Reflect on one conversation that felt okay, without judging yourself.',
    ],
  },
];

export function renderLearnView({ state, onOpenHelp }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';
  let activeTab = state.learnTab || 'toolkit';
  let activeTest = 'phq9';
  let breathTimer = null;
  let focusTimer = null;
  let jpmrTimer = null;
  let mirrorStream = null;
  let activeRecorder = null;

  section.innerHTML = `
    <p class="editorial-kicker">Works completely without AI or a college</p>
    <h2 style="margin:0">${t(lang, 'learnTitle')}</h2>
    <div class="tabs" role="tablist" aria-label="Learn sections">
      <button type="button" role="tab" data-tab="toolkit" aria-selected="false">Calm &amp; Body</button>
      <button type="button" role="tab" data-tab="sleep" aria-selected="false">Sleep Music</button>
      <button type="button" role="tab" data-tab="tests" aria-selected="false">Checks &amp; Inkblots</button>
      <button type="button" role="tab" data-tab="logs" aria-selected="false">Mood &amp; Sleep</button>
      <button type="button" role="tab" data-tab="programmes" aria-selected="false">Guides</button>
      <button type="button" role="tab" data-tab="articles" aria-selected="false">MANAS Learning</button>
    </div>
    <div id="learn-panel" class="stack"></div>
  `;

  const panel = section.querySelector('#learn-panel');

  function clearMediaAndTimers() {
    clearInterval(breathTimer);
    clearInterval(focusTimer);
    clearInterval(jpmrTimer);
    if (mirrorStream) {
      mirrorStream.getTracks().forEach((tr) => tr.stop());
      mirrorStream = null;
    }
  }

  function renderToolkit() {
    clearMediaAndTimers();
    const abcSaved = state.abcEntries || [];
    let affIndex = Math.floor(Math.random() * DAILY_AFFIRMATIONS.length);

    panel.innerHTML = `
      <div class="card stack">
        <img class="plate-wide" src="/assets/plate-breathe.jpg" alt="A single lotus leaf on still water with concentric ripples" />
        <h3>1-minute Breathing &amp; Grounding</h3>
        <div id="orb" aria-live="polite">Ready</div>
        <button type="button" class="primary" id="t-breathe-go">Start one minute</button>
        <p class="muted" style="margin:0">5-4-3-2-1 Grounding: name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste.</p>
      </div>

      <div class="card-sage stack">
        <img class="plate-wide" src="/assets/plate-jpmr.jpg" alt="Calm resting hands on a woven cotton shawl beside a warm ceramic cup" />
        <h3>JPMR — Progressive Muscle Relaxation</h3>
        <p class="muted" style="margin:0">Jacobson’s technique: tense one muscle group gently while breathing in (5s), then release completely while breathing out (12s).</p>
        <div id="jpmr-box" class="card stack" style="gap:0.4rem">
          <strong id="jpmr-group">Ready to start (5 muscle groups)</strong>
          <p id="jpmr-cue" style="margin:0">Sit comfortably and uncross your ankles.</p>
          <span id="jpmr-phase" class="badge" style="width:fit-content">Waiting</span>
        </div>
        <div class="row">
          <button type="button" class="primary" id="jpmr-start">Start guided JPMR</button>
          <button type="button" class="ghost" id="jpmr-stop">Stop</button>
        </div>
      </div>

      <div class="card-honey stack">
        <h3>Mirror &amp; Daily Affirmation Practice</h3>
        <p class="muted" style="margin:0">Look at yourself softly—without scanning for flaws. Optional live mirror stays strictly on your screen (never recorded or uploaded).</p>
        <div class="mirror-box" id="mirror-box">
          <img id="mirror-img" src="/assets/plate-mirror.jpg" alt="Warm wooden vintage mirror on a sunlit desk" />
          <video id="mirror-video" autoplay playsinline muted hidden></video>
        </div>
        <div class="card" style="text-align:center">
          <p id="aff-quote" style="font-family:Fraunces,Georgia,serif;font-size:1.08rem;margin:0">“${DAILY_AFFIRMATIONS[affIndex]}”</p>
        </div>
        <div class="row" style="justify-content:center">
          <button type="button" id="mirror-cam-btn">Turn on mirror camera</button>
          <button type="button" class="ghost" id="aff-next-btn">Next affirmation</button>
        </div>
      </div>

      <div class="card stack">
        <img class="plate-wide" src="/assets/plate-journal.jpg" alt="An open cloth-bound vintage diary with pressed jasmine petals" />
        <h3>ABC Thought Reframe (CBT Worksheet)</h3>
        <p class="muted" style="margin:0">Walk through a difficult moment step-by-step. Saved locally—and can be added to your Therapist Session Report.</p>
        <div class="field">
          <label for="abc-a">A — What happened? (Activating event)</label>
          <input id="abc-a" placeholder="e.g. Got low marks on a quiz / friend didn't reply" />
        </div>
        <div class="field">
          <label for="abc-b">B — What automatic thought or belief came up?</label>
          <input id="abc-b" placeholder="e.g. I am stupid and nothing will work out" />
        </div>
        <div class="field">
          <label for="abc-c">C — How did it make you feel or act?</label>
          <input id="abc-c" placeholder="e.g. Anxious, stayed in bed, avoided studying" />
        </div>
        <div class="field">
          <label for="abc-d">D — A fairer, more realistic view (Disputation)</label>
          <input id="abc-d" placeholder="e.g. One quiz is feedback, not my whole future" />
        </div>
        <button type="button" class="primary" id="abc-save">Save ABC reflection</button>
        <div id="abc-list" class="stack">
          ${abcSaved
            .slice(0, 3)
            .map(
              (item) =>
                `<div class="banner-notice"><strong>${escapeHtml(item.a)}</strong><p style="margin:0.2rem 0 0">Belief: ${escapeHtml(item.b)} → Fairer view: ${escapeHtml(item.d || '—')}</p></div>`,
            )
            .join('')}
        </div>
      </div>

      <div class="card stack">
        <img class="plate-wide" src="/assets/plate-exams.jpg" alt="Open notebook beside a window and sapling" />
        <h3>5-minute Task Breaker &amp; Focus Timer</h3>
        <div class="field">
          <label for="t-task-in">What feels too big to start?</label>
          <input id="t-task-in" placeholder="e.g. Unit 3 notes, lab report" />
        </div>
        <button type="button" id="t-break-btn">Shrink to a 5-minute step</button>
        <p id="t-break-out" class="banner-notice" hidden></p>
        <div class="between">
          <strong id="t-timer-disp" aria-live="polite">05:00</strong>
          <div class="row">
            <button type="button" class="primary" id="t-timer-start">Start 5 min</button>
            <button type="button" class="ghost" id="t-timer-reset">Reset</button>
          </div>
        </div>
      </div>

      <div class="card stack">
        <h3>Private Journal (stored only on this device)</h3>
        <textarea id="t-journal-in" aria-label="Journal note" placeholder="Write freely—nothing here is sent anywhere."></textarea>
        <button type="button" class="primary" id="t-journal-save">Save entry</button>
        <div id="t-journal-list" class="stack"></div>
      </div>
    `;

    // Breathing orb
    panel.querySelector('#t-breathe-go').onclick = () => {
      clearInterval(breathTimer);
      let stepCount = 0;
      const orb = panel.querySelector('#orb');
      const tick = () => {
        if (stepCount >= 15) {
          clearInterval(breathTimer);
          orb.textContent = 'Done';
          orb.style.transform = '';
          return;
        }
        const inhale = stepCount++ % 2 === 0;
        orb.textContent = inhale ? 'Breathe in' : 'Breathe out';
        orb.style.transform = `scale(${inhale ? 1.18 : 0.85})`;
      };
      tick();
      breathTimer = setInterval(tick, 4000);
    };

    // JPMR Guided Sequence
    const groupEl = panel.querySelector('#jpmr-group');
    const cueEl = panel.querySelector('#jpmr-cue');
    const phaseEl = panel.querySelector('#jpmr-phase');

    panel.querySelector('#jpmr-start').onclick = () => {
      clearInterval(jpmrTimer);
      let idx = 0;
      let phase = 'tense'; // 'tense' (5s) -> 'release' (12s)
      let secs = 5;

      const updateUi = () => {
        if (idx >= JPMR_STEPS.length) {
          clearInterval(jpmrTimer);
          groupEl.textContent = 'JPMR complete';
          cueEl.textContent = 'Notice the warmth and heaviness in your muscles. Take one slow breath.';
          phaseEl.textContent = 'Settled';
          return;
        }
        const cur = JPMR_STEPS[idx];
        groupEl.textContent = `${idx + 1}/${JPMR_STEPS.length}: ${cur.group}`;
        if (phase === 'tense') {
          cueEl.textContent = `${cur.cue} Breathe in gently…`;
          phaseEl.textContent = `Tense gently · ${secs}s`;
        } else {
          cueEl.textContent = 'Let go completely. Let your muscles drop heavy and warm while breathing out.';
          phaseEl.textContent = `Release & breathe out · ${secs}s`;
        }
      };

      updateUi();
      jpmrTimer = setInterval(() => {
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
        updateUi();
      }, 1000);
    };

    panel.querySelector('#jpmr-stop').onclick = () => {
      clearInterval(jpmrTimer);
      groupEl.textContent = 'Paused';
      phaseEl.textContent = 'Waiting';
    };

    // Mirror activity
    const camBtn = panel.querySelector('#mirror-cam-btn');
    const vidEl = panel.querySelector('#mirror-video');
    const imgEl = panel.querySelector('#mirror-img');
    camBtn.onclick = async () => {
      if (mirrorStream) {
        mirrorStream.getTracks().forEach((tr) => tr.stop());
        mirrorStream = null;
        vidEl.hidden = true;
        imgEl.hidden = false;
        camBtn.textContent = 'Turn on mirror camera';
        return;
      }
      try {
        mirrorStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'user' }, audio: false });
        vidEl.srcObject = mirrorStream;
        vidEl.hidden = false;
        imgEl.hidden = true;
        camBtn.textContent = 'Turn off mirror camera';
      } catch {
        camBtn.textContent = 'Camera unavailable — use illustrated mirror';
      }
    };

    panel.querySelector('#aff-next-btn').onclick = () => {
      affIndex = (affIndex + 1) % DAILY_AFFIRMATIONS.length;
      panel.querySelector('#aff-quote').textContent = `“${DAILY_AFFIRMATIONS[affIndex]}”`;
    };

    // ABC Worksheet
    panel.querySelector('#abc-save').onclick = () => {
      const a = panel.querySelector('#abc-a').value.trim();
      const b = panel.querySelector('#abc-b').value.trim();
      const c = panel.querySelector('#abc-c').value.trim();
      const d = panel.querySelector('#abc-d').value.trim();
      if (!a && !b) return;
      const updated = [{ ts: Date.now(), a, b, c, d }, ...(state.abcEntries || [])];
      state.abcEntries = updated;
      setState({ abcEntries: updated });
      renderToolkit();
    };

    // Task breaker & Timer
    panel.querySelector('#t-break-btn').onclick = () => {
      const task = panel.querySelector('#t-task-in').value.trim() || 'your work';
      const out = panel.querySelector('#t-break-out');
      out.hidden = false;
      out.textContent = `Tiny step for "${task}": Open just one file or page, set the 5-minute timer below, and work on only two lines or one problem.`;
    };

    let remaining = 300;
    const disp = panel.querySelector('#t-timer-disp');
    const renderTime = () => {
      const m = String(Math.floor(remaining / 60)).padStart(2, '0');
      const s = String(remaining % 60).padStart(2, '0');
      disp.textContent = `${m}:${s}`;
    };
    panel.querySelector('#t-timer-start').onclick = () => {
      clearInterval(focusTimer);
      focusTimer = setInterval(() => {
        if (remaining <= 0) {
          clearInterval(focusTimer);
          disp.textContent = '5 min done — pause or take a sip of water';
          return;
        }
        remaining -= 1;
        renderTime();
      }, 1000);
    };
    panel.querySelector('#t-timer-reset').onclick = () => {
      clearInterval(focusTimer);
      remaining = 300;
      renderTime();
    };

    // Journal
    const renderJournal = () => {
      const list = panel.querySelector('#t-journal-list');
      const entries = state.journalEntries || [];
      if (entries.length === 0) {
        list.innerHTML = '<p class="muted">No journal entries yet.</p>';
        return;
      }
      list.innerHTML = entries
        .slice(0, 8)
        .map(
          (e) => `<div class="banner-notice"><small class="muted">${new Date(e.ts).toLocaleString()}</small><p style="margin:0.25rem 0 0">${escapeHtml(e.text)}</p></div>`,
        )
        .join('');
    };
    renderJournal();

    panel.querySelector('#t-journal-save').onclick = () => {
      const text = panel.querySelector('#t-journal-in').value.trim();
      if (!text) return;
      const updated = [{ ts: Date.now(), text }, ...(state.journalEntries || [])];
      state.journalEntries = updated;
      setState({ journalEntries: updated });
      panel.querySelector('#t-journal-in').value = '';
      renderJournal();
    };
  }

  function renderSleepMusic() {
    clearMediaAndTimers();
    const { isPlaying } = getSleepAudioStatus();
    const affirmations = state.affirmations || [];

    panel.innerHTML = `
      <div class="card stack">
        <img class="plate-wide" src="/assets/plate-sleep.jpg" alt="Neem branches under a thin crescent moon over rooftops" />
        <h3>60 BPM Sleep Music &amp; Personal Affirmations</h3>
        <p class="muted" style="margin:0">
          Built around sedative music research (60 BPM pulse, low-pass warm harmonics, and soft pink/brown noise to quiet late-night rumination—citing Cochrane reviews by Jespersen et al., Trahan et al., and Dickson &amp; Schubert).
        </p>

        <div class="grid-2">
          <div class="field">
            <label for="sl-mode">Soundscape</label>
            <select id="sl-mode">
              <option value="pad60">Warm 60 BPM Pad + Soft Rain</option>
              <option value="rain60">Monsoon Rain &amp; Brown Noise</option>
              <option value="drone">Evening Tanpura Fifth Drone</option>
            </select>
          </div>
          <div class="field">
            <label for="sl-timer">Fade-out timer</label>
            <select id="sl-timer">
              <option value="15">15 minutes</option>
              <option value="30" selected>30 minutes</option>
              <option value="45">45 minutes</option>
            </select>
          </div>
        </div>

        <label class="check-label">
          <input type="checkbox" id="sl-with-aff" ${affirmations.length > 0 ? 'checked' : ''} />
          <span>Layer my recorded voice affirmations gently over the music</span>
        </label>

        <div class="row">
          <button type="button" class="primary" id="sl-play">${isPlaying ? 'Restart sleep music' : 'Play 60 BPM sleep music'}</button>
          <button type="button" class="ghost" id="sl-stop">Stop</button>
        </div>
        <p id="sl-status" class="muted" role="status" style="margin:0">${isPlaying ? 'Playing softly at 60 BPM.' : 'Ready whenever you are.'}</p>
      </div>

      <div class="card-honey stack">
        <h3>Record Your Own Sleep Affirmations</h3>
        <p class="muted" style="margin:0">Hearing calm reassurance in your own voice helps your nervous system settle. Stored 100% locally on your phone—never uploaded.</p>
        <div class="field">
          <label for="aff-label">What are you affirming? (pick or write)</label>
          <input id="aff-label" placeholder="e.g. I am safe to rest tonight" value="I am safe to rest tonight." />
        </div>
        <div class="row">
          <button type="button" class="primary" id="aff-rec-btn">Record voice affirmation</button>
          <span id="aff-rec-status" class="muted" role="status"></span>
        </div>
        <div id="aff-list" class="stack">
          ${
            affirmations.length === 0
              ? '<p class="muted" style="margin:0">No voice affirmations recorded yet.</p>'
              : affirmations
                  .map(
                    (a, idx) => `
                  <div class="between" style="border-bottom:1px dashed var(--hairline-strong);padding-bottom:0.45rem">
                    <span>${escapeHtml(a.label)}</span>
                    <div class="row">
                      <audio controls src="${a.dataUrl}" style="height:38px;max-width:200px"></audio>
                      <button type="button" class="ghost" data-del-aff="${idx}" style="min-height:40px">Delete</button>
                    </div>
                  </div>`,
                  )
                  .join('')
          }
        </div>
      </div>
    `;

    panel.querySelector('#sl-play').onclick = () => {
      const mode = panel.querySelector('#sl-mode').value;
      const minutes = Number(panel.querySelector('#sl-timer').value);
      const playAffirmations = panel.querySelector('#sl-with-aff').checked;
      const ok = startSleepMusic({
        mode,
        minutes,
        affirmations: state.affirmations || [],
        playAffirmations,
        onStop: () => {
          const st = panel.querySelector('#sl-status');
          if (st) st.textContent = 'Sleep timer finished gently.';
        },
      });
      panel.querySelector('#sl-status').textContent = ok
        ? `Playing (${minutes} min gentle fade-out${playAffirmations && (state.affirmations || []).length > 0 ? ' + your affirmations' : ''}).`
        : 'Audio playback is unavailable in this browser.';
    };

    panel.querySelector('#sl-stop').onclick = () => {
      stopSleepMusic();
      panel.querySelector('#sl-status').textContent = 'Stopped.';
    };

    const recBtn = panel.querySelector('#aff-rec-btn');
    const recStatus = panel.querySelector('#aff-rec-status');
    recBtn.onclick = async () => {
      if (activeRecorder) {
        const dataUrl = await activeRecorder.stop();
        activeRecorder = null;
        recBtn.textContent = 'Record voice affirmation';
        if (dataUrl) {
          const label = panel.querySelector('#aff-label').value.trim() || 'My sleep affirmation';
          const updated = [{ id: Date.now(), label, dataUrl, createdAt: new Date().toISOString() }, ...(state.affirmations || [])];
          state.affirmations = updated;
          setState({ affirmations: updated });
          renderSleepMusic();
        }
        return;
      }
      try {
        activeRecorder = await createVoiceRecorder();
        recBtn.textContent = 'Stop & save recording';
        recStatus.textContent = 'Recording softly… speak your affirmation now.';
      } catch (err) {
        recStatus.textContent = err.message;
      }
    };

    panel.querySelectorAll('[data-del-aff]').forEach((btn) => {
      btn.onclick = () => {
        const idx = Number(btn.dataset.delAff);
        const updated = (state.affirmations || []).filter((_, i) => i !== idx);
        state.affirmations = updated;
        setState({ affirmations: updated });
        renderSleepMusic();
      };
    });
  }

  function renderTests() {
    clearMediaAndTimers();
    const tests = {
      phq9: {
        title: 'PHQ-9 (2-minute low mood screening)',
        questions: PHQ9_QUESTIONS,
        options: [
          { v: 0, l: 'Not at all' },
          { v: 1, l: 'Several days' },
          { v: 2, l: 'More than half the days' },
          { v: 3, l: 'Nearly every day' },
        ],
      },
      gad7: {
        title: 'GAD-7 (2-minute anxiety screening)',
        questions: GAD7_QUESTIONS,
        options: [
          { v: 0, l: 'Not at all' },
          { v: 1, l: 'Several days' },
          { v: 2, l: 'More than half the days' },
          { v: 3, l: 'Nearly every day' },
        ],
      },
      ucla3: {
        title: '3-item UCLA Loneliness check',
        questions: UCLA3_QUESTIONS,
        options: [
          { v: 1, l: 'Hardly ever' },
          { v: 2, l: 'Some of the time' },
          { v: 3, l: 'Often' },
        ],
      },
      selfImage: {
        title: 'Self-Image & Self-Criticism check',
        questions: SELF_IMAGE_QUESTIONS,
        options: [
          { v: 0, l: 'Rarely or never' },
          { v: 1, l: 'Sometimes' },
          { v: 2, l: 'Often' },
          { v: 3, l: 'Almost always' },
        ],
      },
    };
    const current = tests[activeTest];
    const savedInkblots = state.inkblotNotes || [];

    panel.innerHTML = `
      <div class="banner-notice">
        <strong>Self-checks &amp; reflection only — never a medical diagnosis.</strong>
        <p style="margin:0.25rem 0 0">You can include your recent scores in a Therapist Session Report whenever you meet a counsellor.</p>
      </div>
      <div class="row">
        <button type="button" data-test="phq9" class="${activeTest === 'phq9' ? 'primary' : ''}">PHQ-9 (Mood)</button>
        <button type="button" data-test="gad7" class="${activeTest === 'gad7' ? 'primary' : ''}">GAD-7 (Anxiety)</button>
        <button type="button" data-test="ucla3" class="${activeTest === 'ucla3' ? 'primary' : ''}">UCLA-3</button>
        <button type="button" data-test="selfImage" class="${activeTest === 'selfImage' ? 'primary' : ''}">Self-Image</button>
      </div>
      <form id="test-form" class="card stack">
        <h3>${current.title}</h3>
        <p class="muted">Over the last 2 weeks, how often have these felt true?</p>
        ${current.questions
          .map(
            (q, idx) => `
          <div class="field" style="border-bottom:1px dashed var(--hairline-strong);padding-bottom:0.75rem">
            <label for="q-${idx}">${idx + 1}. ${q}</label>
            <select id="q-${idx}" data-q="${idx}">
              ${current.options.map((o) => `<option value="${o.v}">${o.l}</option>`).join('')}
            </select>
          </div>`,
          )
          .join('')}
        <button type="submit" class="primary">See check-in result</button>
      </form>
      <div id="test-result" class="card-double stack" hidden></div>

      <div class="card-sage stack">
        <h3>Inkblot Reflection Studio (Inspired by Rorschach Plates)</h3>
        <p class="muted" style="margin:0">
          Notice what comes up when you look at symmetrical inkblots. Formal Rorschach interpretation is only performed by a trained clinical psychologist—use this simply as a gentle mirror for your thoughts.
        </p>
        <div id="inkblot-cards" class="stack">
          ${INKBLOT_PLATES.map(
            (p) => `
            <div class="card stack">
              <strong>${p.title}</strong>
              <figure class="inkblot-frame">
                <img src="${p.img}" alt="Symmetrical inkblot plate" />
              </figure>
              <p class="muted" style="margin:0">${p.prompt}</p>
              <input id="ink-${p.id}" placeholder="What do you see or feel when looking at this?" />
              <button type="button" data-save-ink="${p.id}">Save reflection</button>
            </div>`,
          ).join('')}
        </div>
        ${
          savedInkblots.length > 0
            ? `<div class="stack"><strong>Saved inkblot reflections</strong>${savedInkblots
                .slice(0, 4)
                .map((n) => `<div class="banner-notice"><strong>${n.plate}:</strong> ${escapeHtml(n.note)}</div>`)
                .join('')}</div>`
            : ''
        }
      </div>
    `;

    panel.querySelectorAll('[data-test]').forEach((b) => {
      b.onclick = () => {
        activeTest = b.dataset.test;
        renderTests();
      };
    });

    panel.querySelector('#test-form').onsubmit = async (e) => {
      e.preventDefault();
      const answers = current.questions.map((_, i) => Number(panel.querySelector(`#q-${i}`).value));
      const resBox = panel.querySelector('#test-result');
      try {
        const res = await api.scoreSelfTest({ testId: activeTest, answers, language: lang });
        const prevScores = (state.lastTestScores || []).filter((s) => s.testId !== activeTest);
        setState({
          lastTestScores: [{ testId: activeTest, total: res.total, max: res.max, band: res.band, ts: Date.now() }, ...prevScores],
        });
        resBox.hidden = false;
        resBox.innerHTML = `
          <h3>Result: ${res.total} / ${res.max} (${res.band.replace(/_/g, ' ')})</h3>
          <p>${res.plainExplanation}</p>
          <p class="muted" style="margin:0">Note: Saved on your device only. This is a screening check, not a diagnosis.</p>
        `;
        if (res.openUrgentModal) {
          onOpenHelp(res.urgentMessage);
        }
      } catch (err) {
        resBox.hidden = false;
        resBox.textContent = err.message;
      }
    };

    panel.querySelectorAll('[data-save-ink]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.saveInk;
        const note = panel.querySelector(`#ink-${id}`).value.trim();
        if (!note) return;
        const plateTitle = INKBLOT_PLATES.find((p) => p.id === id)?.title || id;
        const updated = [{ ts: Date.now(), plate: plateTitle, note }, ...(state.inkblotNotes || [])];
        state.inkblotNotes = updated;
        setState({ inkblotNotes: updated });
        renderTests();
      };
    });
  }

  function renderLogs() {
    clearMediaAndTimers();
    const logs = state.moodLogs || [];
    panel.innerHTML = `
      <div class="card stack">
        <h3>Mood &amp; sleep check-in (private, no streaks)</h3>
        <p class="muted">Notice gentle patterns on your own device—never scored, never shared, no streaks or guilt.</p>
        <div class="field">
          <label for="m-mood">How does today feel?</label>
          <select id="m-mood">
            <option value="steady">Steady / calm</option>
            <option value="tired">Tired / drained</option>
            <option value="anxious">Restless / anxious</option>
            <option value="low">Low / heavy</option>
          </select>
        </div>
        <div class="field">
          <label for="m-sleep">Hours of sleep last night</label>
          <input id="m-sleep" type="number" min="0" max="16" step="0.5" value="7" />
        </div>
        <button type="button" class="primary" id="m-save">Save log</button>
      </div>
      <div class="card stack">
        <h3>Recent private check-ins</h3>
        ${
          logs.length === 0
            ? '<p class="muted">No logs saved yet.</p>'
            : logs
                .slice(0, 10)
                .map(
                  (l) =>
                    `<div class="between" style="border-bottom:1px dashed var(--hairline-strong);padding-bottom:0.4rem"><span>${new Date(l.ts).toLocaleDateString()}</span><span>${l.mood} · ${l.sleep} hrs sleep</span></div>`,
                )
                .join('')
        }
      </div>
    `;

    panel.querySelector('#m-save').onclick = () => {
      const mood = panel.querySelector('#m-mood').value;
      const sleep = Number(panel.querySelector('#m-sleep').value || 0);
      const updated = [{ ts: Date.now(), mood, sleep }, ...(state.moodLogs || [])];
      state.moodLogs = updated;
      setState({ moodLogs: updated });
      renderLogs();
    };
  }

  function renderProgrammes() {
    clearMediaAndTimers();
    panel.innerHTML = '';
    for (const p of PROGRAMMES) {
      const doneCount = state.programmeProgress?.[p.id] || 0;
      const card = document.createElement('div');
      card.className = 'card stack';
      card.innerHTML = `
        <img class="plate-wide" src="${p.plate}" alt="${p.plateAlt}" />
        <h3>${p.title}</h3>
        <p class="muted">Completed steps: ${doneCount} of ${p.days.length} (self-paced, no streaks)</p>
        <ol style="margin:0;padding-left:1.2rem">
          ${p.days.map((d, i) => `<li style="margin-bottom:0.45rem;${i < doneCount ? 'text-decoration:line-through;opacity:0.7' : ''}">${d}</li>`).join('')}
        </ol>
        <div class="row">
          <button type="button" class="primary" data-prog="${p.id}">${doneCount < p.days.length ? 'Mark next day read' : 'Reset guide'}</button>
        </div>
      `;
      card.querySelector('[data-prog]').onclick = () => {
        const nextVal = doneCount < p.days.length ? doneCount + 1 : 0;
        const nextProg = { ...(state.programmeProgress || {}), [p.id]: nextVal };
        state.programmeProgress = nextProg;
        setState({ programmeProgress: nextProg });
        renderProgrammes();
      };
      panel.append(card);
    }
  }

  async function renderArticles() {
    clearMediaAndTimers();
    panel.innerHTML = '<p class="muted">Loading MANAS &amp; clinician-reviewed guides…</p>';
    const articles = await api.getArticles(lang);
    panel.innerHTML = `
      <div class="banner-notice banner-moss">
        <strong>MANAS &amp; NIMHANS-aligned Psychoeducation</strong>
        <p style="margin:0.25rem 0 0">Plain-language learning guides adapted from India’s Tele-MANAS &amp; NIMHANS MindNotes frameworks plus reviewed sexual health &amp; safety notes.</p>
      </div>
    `;
    for (const art of articles) {
      const card = document.createElement('article');
      card.className = 'card stack';
      card.innerHTML = `
        <div class="between">
          <h3 style="margin:0">${art.title}</h3>
          <span class="badge">${art.topic}</span>
        </div>
        <p class="muted" style="margin:0">${art.summary}</p>
        <div class="stack" style="gap:0.45rem">
          ${(art.body || []).map((p) => `<p style="margin:0">${p}</p>`).join('')}
        </div>
        <p class="muted" style="margin:0;font-size:0.84rem">
          ${art.sourceOrg ? `${art.sourceOrg} · ` : ''}${art.reviewerName} (${art.reviewedAt})
          ${art.sourceUrl ? ` · <a href="${art.sourceUrl}" target="_blank" rel="noopener noreferrer">Official site ↗</a>` : ''}
        </p>
      `;
      panel.append(card);
    }
  }

  function switchTab(tabId) {
    activeTab = tabId;
    section.querySelectorAll('[role="tab"]').forEach((btn) => {
      btn.setAttribute('aria-selected', String(btn.dataset.tab === tabId));
    });
    if (tabId === 'toolkit') renderToolkit();
    else if (tabId === 'sleep') renderSleepMusic();
    else if (tabId === 'tests') renderTests();
    else if (tabId === 'logs') renderLogs();
    else if (tabId === 'programmes') renderProgrammes();
    else if (tabId === 'articles') renderArticles();
  }

  section.querySelectorAll('[role="tab"]').forEach((btn) => {
    btn.onclick = () => switchTab(btn.dataset.tab);
  });

  switchTab(activeTab);
  return section;
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
