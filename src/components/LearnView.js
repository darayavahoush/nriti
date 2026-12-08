import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState } from '../lib/state.js';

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
      'Day 3: Practice a 20-minute screen-free wind-down before bed.',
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
      'Day 3: Notice one campus club, sport, or hobby group that meets weekly.',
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

  section.innerHTML = `
    <div class="between">
      <h2 style="margin:0">${t(lang, 'learnTitle')}</h2>
      <span class="badge">${t(lang, 'helpOfflineBadge')}</span>
    </div>
    <p class="muted" style="text-align:center">Everything here works without opening AI chat.</p>
    <div class="tabs" role="tablist" aria-label="Learn sections">
      <button type="button" role="tab" data-tab="toolkit" aria-selected="true">Toolkit</button>
      <button type="button" role="tab" data-tab="tests" aria-selected="false">Self-tests</button>
      <button type="button" role="tab" data-tab="logs" aria-selected="false">Mood &amp; sleep</button>
      <button type="button" role="tab" data-tab="programmes" aria-selected="false">Programmes</button>
      <button type="button" role="tab" data-tab="articles" aria-selected="false">Articles</button>
    </div>
    <div id="learn-panel" class="stack"></div>
  `;

  const panel = section.querySelector('#learn-panel');

  function clearTimers() {
    clearInterval(breathTimer);
    clearInterval(focusTimer);
  }

  function renderToolkit() {
    clearTimers();
    panel.innerHTML = `
      <figure class="plate-frame">
        <img src="/assets/plate-breathe.jpg" alt="A single lotus leaf on still water with concentric ripples" />
      </figure>
      <div class="card stack">
        <h3>Breathe with the circle</h3>
        <div id="orb" aria-live="polite">Ready</div>
        <button type="button" class="primary" id="t-breathe-go">Start one minute</button>
        <p class="muted" style="margin:0">5-4-3-2-1 Grounding: name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste.</p>
      </div>

      <div class="card stack">
        <h3>5-minute task breaker &amp; focus timer</h3>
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
            <button type="button" id="t-timer-reset">Reset</button>
          </div>
        </div>
      </div>

      <div class="card stack">
        <h3>Thought reframing</h3>
        <div class="field">
          <label for="t-reframe-in">Harsh thought</label>
          <input id="t-reframe-in" placeholder="e.g. Everyone is better than me / If I fail, it is over" />
        </div>
        <div class="field">
          <label for="t-reframe-alt">A fairer, calmer thought</label>
          <input id="t-reframe-alt" placeholder="e.g. I am seeing their highlight reel, not their struggles" />
        </div>
        <button type="button" id="t-reframe-save">Save to private journal</button>
      </div>

      <div class="card stack">
        <h3>Private journal (stored only on this device)</h3>
        <textarea id="t-journal-in" aria-label="Journal note" placeholder="Write freely—nothing here is sent to your college."></textarea>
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

    // Task breaker
    panel.querySelector('#t-break-btn').onclick = () => {
      const task = panel.querySelector('#t-task-in').value.trim() || 'your work';
      const out = panel.querySelector('#t-break-out');
      out.hidden = false;
      out.textContent = `Tiny step for "${task}": Open just one file or page, set the 5-minute timer below, and work on only two lines or one problem.`;
    };

    // 5-min focus timer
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

    // Journal rendering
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

    panel.querySelector('#t-reframe-save').onclick = () => {
      const harsh = panel.querySelector('#t-reframe-in').value.trim();
      const alt = panel.querySelector('#t-reframe-alt').value.trim();
      if (!harsh && !alt) return;
      const entry = { ts: Date.now(), text: `Thought: ${harsh} -> Fairer view: ${alt}` };
      const updated = [entry, ...(state.journalEntries || [])];
      state.journalEntries = updated;
      setState({ journalEntries: updated });
      panel.querySelector('#t-reframe-in').value = '';
      panel.querySelector('#t-reframe-alt').value = '';
      renderJournal();
    };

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

  function renderTests() {
    clearTimers();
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
    };
    const current = tests[activeTest];

    panel.innerHTML = `
      <div class="banner-notice">
        <strong>Screening only — never a diagnosis.</strong>
        <p style="margin:0.25rem 0 0">Clinical psychologist sign-off on translations and usage permissions is required before college pilot rollout.</p>
      </div>
      <div class="row">
        <button type="button" data-test="phq9" class="${activeTest === 'phq9' ? 'primary' : ''}">PHQ-9 (Mood)</button>
        <button type="button" data-test="gad7" class="${activeTest === 'gad7' ? 'primary' : ''}">GAD-7 (Anxiety)</button>
        <button type="button" data-test="ucla3" class="${activeTest === 'ucla3' ? 'primary' : ''}">UCLA-3 (Loneliness)</button>
      </div>
      <form id="test-form" class="card stack">
        <h3>${current.title}</h3>
        <p class="muted">Over the last 2 weeks, how often have you been bothered by the following?</p>
        ${current.questions
          .map(
            (q, idx) => `
          <div class="field" style="border-bottom:1px solid var(--ink);padding-bottom:0.75rem">
            <label for="q-${idx}">${idx + 1}. ${q}</label>
            <select id="q-${idx}" data-q="${idx}">
              ${current.options.map((o) => `<option value="${o.v}">${o.l}</option>`).join('')}
            </select>
          </div>`,
          )
          .join('')}
        <button type="submit" class="primary">See screening result</button>
      </form>
      <div id="test-result" class="card-double stack" hidden></div>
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
        resBox.hidden = false;
        resBox.innerHTML = `
          <h3>Result: ${res.total} / ${res.max} (${res.band.replace('_', ' ')})</h3>
          <p>${res.plainExplanation}</p>
          <p class="muted" style="margin:0">Note: This is a screening check, not a medical diagnosis.</p>
        `;
        if (res.openUrgentModal) {
          onOpenHelp(res.urgentMessage);
        }
      } catch (err) {
        resBox.hidden = false;
        resBox.textContent = err.message;
      }
    };
  }

  function renderLogs() {
    clearTimers();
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
                    `<div class="between" style="border-bottom:1px solid var(--ink);padding-bottom:0.4rem"><span>${new Date(l.ts).toLocaleDateString()}</span><span>${l.mood} · ${l.sleep} hrs sleep</span></div>`,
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
    clearTimers();
    panel.innerHTML = '';
    for (const p of PROGRAMMES) {
      const doneCount = state.programmeProgress?.[p.id] || 0;
      const card = document.createElement('div');
      card.className = 'card stack';
      card.innerHTML = `
        <figure class="plate-frame" style="width:min(100%,11rem)">
          <img src="${p.plate}" alt="${p.plateAlt}" />
        </figure>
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
    clearTimers();
    panel.innerHTML = '<p class="muted">Loading reviewed guides…</p>';
    const articles = await api.getArticles(lang);
    panel.innerHTML = '';
    for (const art of articles) {
      const card = document.createElement('article');
      card.className = 'card stack';
      card.innerHTML = `
        <div class="between">
          <h3 style="margin:0">${art.title}</h3>
          <span class="badge">${art.topic}</span>
        </div>
        <p class="muted" style="margin:0">${art.summary}</p>
        <div class="stack" style="gap:0.4rem">
          ${(art.body || []).map((p) => `<p style="margin:0">${p}</p>`).join('')}
        </div>
        <p class="muted" style="margin:0;font-size:0.85rem">Reviewed by ${art.reviewerName} · ${art.reviewerRole} · ${art.reviewedAt}</p>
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
