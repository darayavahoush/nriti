import { config } from './config.js';
import { searchReviewedArticles } from './data/articles.js';
import {
  CLINICIAN_APPROVED_URGENT_REPLIES,
  assessRisk,
  detectLanguageHint,
  validateAssistantReply,
} from './safety.js';

const SYSTEM_PROMPT = `You are Nriti, a calm, non-clinical AI student wellbeing listener for Indian college students (18+).
Always be transparent that you are an AI (not a therapist, doctor, or human friend), never create emotional dependency, and never diagnose or prescribe.
Core rules:
1. BRIEF & CRISP: Keep EVERY reply 1–2 short, grounded sentences (20–45 words total). No walls of text or textbook therapy lectures.
2. COHERENT LISTENING: Reflect concrete specifics from what the student actually wrote—especially messy multi-part worries or completed exercises—without repeating canned openings.
3. LANGUAGE MATCH: If asked to reply in Hinglish, write natural casual Indian college Hinglish (Roman script). If Hindi, write warm natural Hindi (Devanagari). Otherwise plain, calm English.
4. SAFETY & BOUNDARY: For sexual health, period, medication, consent, or harassment questions: ground answers strictly in reviewed Nriti notes or refer cleanly to a doctor/counsellor. Always support real-life steps and stepping away from screens.`;

const CLINICAL_OR_TABOO_TOPICS = new Set(['consent', 'harassment', 'sexual-health']);

function isMedicalOrTabooQuestion(text) {
  return /\b(sex|sexual\s+health|sti|stis|std|stds|hiv|period|periods|pregnan|condom|contracept|pills?|i-pill|abortion|discharge|symptom|diagnos|medicine|tablet|dose|mg|antidepressant|consent|harass|masturbat)\b/i.test(
    text,
  );
}

function hasConcreteTrigger(lower) {
  return /\b(body[\s-]?sham\w*|called\s+me|cruel\s+comments|made\s+me\s+feel\s+(awful|ugly|worthless)|feel\s+like\s+(garbage|shit|trash)\s+(abt|about)\s+(how\s+i\s+look|myself)|everyone\s+(is\s+thriving|has\s+it\s+together|on\s+linkedin)|rotting\s+in\s+bed|bed\s+rot|incapable|incompetent|can'?t\s+do\s+anything|good\s+for\s+nothing|angry\s+(text|message|reply)|about\s+to\s+snap|lash\s+out|say\s+something\s+i\s+regret|typing\s+a\s+.*(para|paragraph|text|essay)|left\s+(me\s+)?on\s+(seen|read)|heart\s+(is\s+)?racing|pounding|shaking|panicking|shoulders?.*tense|body.*tense|jaw\s+clenched|mind\s+won'?t\s+stop|thoughts\s+won'?t\s+stop|overthinking|sticky\s+thought|stuck\s+in\s+my\s+head|breakup|dumped|rejected\s+me|can'?t\s+(start|open\s+my\s+laptop)|cant\s+(start|open\s+my\s+laptop)|brain\s+is\s+(completely\s+)?fried|failing\s+\d*\s*subjects?|backlog|piling\s+up|skipping\s+class|too\s+embarrassed|no\s+one\s+here|feel\s+really\s+alone|ragging|harass(ed|ing|ment)|threaten(ed|ing)|stalk(ed|ing)|blackmail|feel(ing)?\s+trapped)\b/.test(
    lower,
  );
}

/**
 * Checks whether the student explicitly asked for an exercise / tool right now,
 * vs sharing a feeling where a real therapist should listen & explore WHY first.
 */
function isExplicitToolRequest(text) {
  const lower = String(text || '').toLowerCase();
  return /\b(let'?s\s+do|give\s+me|open|start|try|need|want)\s+(a\s+)?(breathing|breathe|jpmr|tipp|stop|defusion|rain|abc|cbt|self[\s-]?compassion|sleep\s+music|timer|self[\s-]?test|inkblot|mirror|exercise|tool|therapy)\b|\b(cyclic\s+sigh|physiological\s+sigh|double\s+inhale|hyperventilat|can'?t\s+breathe|panic\s+attack|what\s+should\s+i\s+do|what\s+can\s+i\s+do|tell\s+me\s+what\s+to\s+do|help\s+me\s+calm)\b/i.test(
    lower,
  );
}

/**
 * Detects the best-fitting therapy protocol for a situation.
 * Used immediately when the user explicitly requests a tool, OR after Nriti has explored
 * the situation with them first (userTurns >= 2).
 */
function getCompletedActionsFromHistory(history = []) {
  const done = new Set();
  for (const m of history) {
    if (m?.sender !== 'user' || typeof m.text !== 'string') continue;
    const l = m.text.toLowerCase();
    if (/^i paused before reacting/.test(l)) done.add('stop');
    if (/^i sorted my thoughts/.test(l)) done.add('worry_control');
    if (/^i wrote my thought check/.test(l)) done.add('abc');
    if (/^my kind sentence to myself/.test(l)) done.add('self_compassion');
    if (/^my gentle step right now/.test(l)) done.add('rain');
    if (/^i just did .* on paper|wrote it on paper|drew (the )?(8 )?circles/.test(l)) done.add('paper');
  }
  return done;
}

function buildConclusionActivities(situation) {
  const catalog = {
    relationship: [
      { id: 'radical_acceptance', tab: 'toolkit', tool: 'radical_acceptance', focusTarget: 'th-detail', label: 'Letting go without liking it (Radical Acceptance)', why: 'Stop burning energy arguing with what already happened so you can protect your peace.' },
      { id: 'paper_closure', tab: 'paper', paperPromptId: 'brain_dump', focusTarget: 'paper-prompt-card', label: 'Uncensored Tear-Up Paper Brain Dump', why: 'Write the unsent truth on paper, close the chapter physically, and put the phone down.' },
      { id: 'values_compass', tab: 'toolkit', tool: 'values_compass', focusTarget: 'th-detail', label: 'Rebuild Your Next 24 Hours (Values Compass)', why: 'Pick one tiny friend, hobby, or rest habit that feeds the life you actually want.' },
    ],
    body_shaming: [
      { id: 'whole_circles', tab: 'paper', paperPromptId: 'whole_circles', focusTarget: 'whole-circles-stage', label: 'Draw Your 8 Whole-Self Circles', why: 'Shrink cruel comments into 1 tiny circle surrounded by 7 true strengths of yours.' },
      { id: 'mirror', tab: 'toolkit', focusTarget: 'mirror-card', label: 'Mirror & Own-Voice Kindness Check', why: 'Look gently at yourself for 30 seconds and swap their voice for a grounded one.' },
      { id: 'help', route: 'help', label: 'Talk to an affordable therapist (₹100+)', why: 'Take this weight off campus gossip to someone safely on your side.' },
    ],
    worthlessness: [
      { id: 'whole_circles', tab: 'paper', paperPromptId: 'whole_circles', focusTarget: 'whole-circles-stage', label: 'Whole-Picture Circles Exercise', why: 'See visually that one mistake is never the whole circle of who you are.' },
      { id: 'abc', tab: 'toolkit', tool: 'abc', focusTarget: 'th-detail', label: 'Put the Harsh Thought on Trial (ABC)', why: 'Challenge the "I am not enough" story with actual facts on paper.' },
      { id: 'sleep_music', tab: 'sleep', focusTarget: 'sleep-card', label: 'Rest Mode (60 BPM Sound + Own Voice)', why: 'Drop mental fatigue with steady 60 BPM soundscapes.' },
    ],
    overthinking: [
      { id: 'worry_control', tab: 'paper', paperPromptId: 'control_circles', focusTarget: 'paper-prompt-card', label: 'Circle of Control Brain Dump (Paper)', why: 'Separate tonight’s noise from one small controllable step.' },
      { id: 'defusion', tab: 'toolkit', tool: 'defusion', focusTarget: 'th-detail', label: 'Pop Sticky Thoughts (Cognitive Defusion)', why: 'Put the looping "what-if" inside a floating bubble and watch it drift.' },
      { id: 'games', tab: 'games', focusTarget: 'games-stage', label: 'Play a 45s Focus Reset Game', why: 'Interrupt mental spinning with quick tactile visual engagement.' },
    ],
    academics: [
      { id: 'games', tab: 'games', focusTarget: 'games-stage', label: '45s Dopamine Warm-Up (8 Focus Games)', why: 'Break exam freeze first before trying to stare at textbooks.' },
      { id: 'timer', tab: 'toolkit', focusTarget: 'task-breaker-card', label: 'Embarrassingly Small 5-Min Study Timer', why: 'Open literally one heading or two questions for 5 minutes only.' },
      { id: 'jpmr', tab: 'toolkit', tool: 'jpmr', focusTarget: 'th-detail', label: 'Drop Exam Shoulder Tension (JPMR)', why: 'Release clenched jaw and tight shoulders so your brain slows down.' },
    ],
    anxiety: [
      { id: 'cyclic_sigh', tab: 'toolkit', tool: 'cyclic_sigh', focusTarget: 'th-detail', label: '60s Cyclic Sighing Reset', why: 'Physiological double-inhale slows your heart rate faster than overthinking.' },
      { id: 'grounding', tab: 'toolkit', tool: 'grounding', focusTarget: 'th-detail', label: '5-4-3-2-1 Room Sensory Safari', why: 'Pull attention out of your chest back into solid objects in your room.' },
      { id: 'help', route: 'help', label: 'Browse Free & Low-Cost Therapists', why: 'Connect with a real human counsellor without waiting on college staff.' },
    ],
  };
  return catalog[situation] || [
    { id: 'grounding', tab: 'toolkit', tool: 'grounding', focusTarget: 'th-detail', label: '5-4-3-2-1 Sensory Grounding', why: 'Anchor yourself gently back into your room right now.' },
    { id: 'paper_dump', tab: 'paper', paperPromptId: 'brain_dump', focusTarget: 'paper-prompt-card', label: 'Empty Your Head on Real Paper', why: 'Put what keeps circling onto physical paper so your phone can close.' },
    { id: 'help', route: 'help', label: 'Real Therapists & Listening Lines', why: 'Speak with an independent counsellor anytime you want human backing.' },
  ];
}

function isGoingInCircles(text, history = [], explicit = false, recentActionMatch = null, completedActions = new Set()) {
  if (explicit) return false;
  const userMsgs = history.filter((m) => m.sender === 'user');
  if (userMsgs.length < 3) return false;
  const lastTwoAssistant = history.filter((m) => m.sender === 'assistant').slice(-2);
  if (lastTwoAssistant.some((m) => /circling the same|pick 1 activity below|talking in circles|close talk-mode/i.test(m.text))) {
    return false;
  }
  const lower = String(text || '').toLowerCase();
  if (/^(i sorted|i wrote|i paused|my kind|my gentle|i just did)/i.test(lower)) return false;

  const alreadyCompletedMatch = recentActionMatch && completedActions.has(recentActionMatch.type);
  const currentSit = matchSituationStr(lower);
  const priorSameSitCount = currentSit
    ? userMsgs.filter((m) => matchSituationStr(String(m.text || '').toLowerCase()) === currentSit).length
    : 0;
  const exactRepeat = userMsgs.some((m) => String(m.text || '').trim().toLowerCase() === lower.trim());
  const loopingCue = /\b(still|again|stuck|circl|same\s+thing|move\s+on|can'?t\s+stop|idk|dont\s+know|don'?t\s+know|what\s+now|tired\s+of)\b/.test(lower);

  if (exactRepeat && userMsgs.length >= 3) return true;
  if (recentActionMatch && !alreadyCompletedMatch && priorSameSitCount < 2) return false;
  return userMsgs.length >= 5 || priorSameSitCount >= 2 || (userMsgs.length >= 4 && loopingCue);
}

export function detectSuggestedAction(text, history = []) {
  const allRecent = [
    ...history.slice(-4).filter((m) => m.sender === 'user').map((m) => m.text),
    text,
  ].join(' ');
  const lower = String(text || '').toLowerCase();
  if (
    /^i just did .* on paper|wrote it on paper|drew (the )?(8 )?circles/.test(lower) ||
    /^i sorted my thoughts —|^i wrote my thought check —|^i paused before reacting —|^my kind sentence to myself:|^my gentle step right now:/.test(lower)
  ) {
    return null;
  }
  const contextLower = allRecent.toLowerCase();
  const userTurns = history.filter((m) => m.sender === 'user').length;
  const explicit = isExplicitToolRequest(text);
  const completedActions = getCompletedActionsFromHistory(history);

  // Explicit tool requests or emergency-panic physiological signals trigger immediately
  if (/\b(cyclic\s+sigh|physiological\s+sigh|double\s+inhale|hyperventilat|can'?t\s+breathe|panic\s+attack)\b/.test(lower)) {
    return { type: 'cyclic_sigh', autoStart: true, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(jpmr|jacobson|progressive\s+muscle|muscle\s+relax)\b/.test(lower)) {
    return { type: 'jpmr', autoStart: true, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(sleep\s+music|affirmation|affirmations|can'?t\s+sleep|cannot\s+sleep|insomnia|4\s*am|4am|neend\s+nahi)\b/.test(lower)) {
    return { type: 'sleep_music', autoStart: false, route: 'learn', tab: 'sleep' };
  }
  if (/\b(inkblot|rorschach|roche)\b/.test(lower)) {
    return { type: 'inkblot', autoStart: false, route: 'learn', tab: 'tests' };
  }
  if (/\b(self[\s-]?test|phq[\s-]?9?|gad[\s-]?7?|check[\s-]?in\s+test|screening|(mental\s+health|stress|mood|self[\s-]?image)\s+quiz)\b/.test(lower)) {
    return { type: 'tests', autoStart: false, route: 'learn', tab: 'tests' };
  }
  if (/\b(mirror|self[\s-]?image)\b/.test(lower)) {
    return { type: 'mirror', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(breath|breathing|breathe|saans|pranayam|calm\s+me|calm\s+down|help\s+me\s+calm)\b/.test(lower)) {
    return { type: 'breathe', autoStart: true, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(tipp|cold\s+water|ice\s+water)\b/.test(lower)) {
    return { type: 'tipp', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(dbt\s+stop|stop\s+skill)\b/.test(lower)) {
    return { type: 'stop', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(opposite\s+action)\b/.test(lower)) {
    return { type: 'opposite_action', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(radical\s+acceptance)\b/.test(lower)) {
    return { type: 'radical_acceptance', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(defusion|cognitive\s+defusion|leaves\s+on\s+a\s+stream)\b/.test(lower)) {
    return { type: 'defusion', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(values\s+compass|committed\s+action)\b/.test(lower)) {
    return { type: 'values_compass', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(rain\s+(technique|mindfulness|practice)|tara\s+brach)\b/.test(lower)) {
    return { type: 'rain', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(self[\s-]?compassion|kristin\s+neff)\b/.test(lower)) {
    return { type: 'self_compassion', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(worry\s+time|circle\s+of\s+control)\b/.test(lower)) {
    return { type: 'worry_control', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(abc\s*(model|technique|therapy|de)?|thought\s+record|cbt|reframe|cognitive\s+distortion)\b/.test(lower)) {
    return { type: 'abc', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(butterfly\s+(hug|tap)|bilateral)\b/.test(lower)) {
    return { type: 'butterfly_tap', autoStart: true, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(shake\s*out|somatic\s+shake|adrenaline\s+shake)\b/.test(lower)) {
    return { type: 'somatic_shake', autoStart: true, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(ground|grounding|5-4-3-2-1)\b/.test(lower)) {
    return { type: 'grounding', autoStart: true, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(timer|focus|5\s*min)\b/.test(lower)) {
    return { type: 'timer', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(journal|write\s+it\s+down|diary)\b/.test(lower)) {
    return { type: 'journal', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(counsellor|counselor|therapist|doctor|helpline|who\s+can\s+i\s+talk|referral|affordable|report\s+for\s+(my\s+)?(therapist|counsellor))\b/.test(lower)) {
    return { type: 'help', autoStart: false, route: 'help' };
  }

  // Situational matching: if they only share a vague mood on turn 0 ("im scared"),
  // ask what's up once first. As soon as they tell us what's going on (userTurns >= 1)
  // OR mention a concrete trigger right away, immediately attach the guided activity!
  const readyForSuggestion = explicit || userTurns >= 1 || hasConcreteTrigger(lower);
  if (!readyForSuggestion) return null;

  const matchSituationToAction = (str) => {
    if (/\b(angry\s+(text|message|reply)|impulsive|about\s+to\s+snap|lash\s+out|say\s+something\s+i\s+regret|gussa\s+aa\s+raha|typing\s+a\s+.*(para|paragraph|text|essay)|left\s+(me\s+)?on\s+(seen|read).*?(text|reply|para|2\s*am|3\s*am|what\s+to\s+do))\b/.test(str)) {
      return { type: 'stop', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(body[\s-]?sham\w*|called\s+me\s+(fat|ugly|skinny|dark|short)|cruel\s+comments|made\s+me\s+feel\s+(awful|ugly)|feel\s+like\s+(garbage|shit|trash)\s+(abt|about)\s+(how\s+i\s+look|myself)|fat|ugly|appearance|hate\s+my\s+(body|face)|beating\s+myself\s+up|worthless|useless|incapable|incompetent|good\s+for\s+nothing|can'?t\s+do\s+anything|not\s+good\s+enough|hate\s+myself|ashamed)\b/.test(str)) {
      return { type: 'self_compassion', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(sticky\s+thought|stuck\s+in\s+my\s+head|thought\s+won'?t\s+leave|mind\s+keeps\s+saying)\b/.test(str)) {
      return { type: 'defusion', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(too\s+embarrassed\s+to\s+go|hiding\s+in\s+my\s+room|avoiding\s+everyone|skipping\s+class\s+out\s+of\s+(fear|shame))\b/.test(str)) {
      return { type: 'opposite_action', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(can'?t\s+accept|cannot\s+accept|not\s+fair|shouldn'?t\s+have\s+happened|already\s+happened|breakup|dumped|rejected\s+me|toxic\s+(friend|friendship|relationship|person)|move\s+on\s+from|let\s+go\s+of)\b/.test(str)) {
      return { type: 'radical_acceptance', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(heart\s+(is\s+)?racing|pounding|shaking|panicky|panicking|freaking\s+out)\b/.test(str)) {
      return { type: 'cyclic_sigh', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(what[\s-]if|can'?t\s+stop\s+worrying|thoughts\s+won'?t\s+stop|mind\s+won'?t\s+stop|overthinking|future\s+scares\s+me|if\s+i\s+fail)\b/.test(str)) {
      return { type: 'worry_control', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(feel\s+lost|everything\s+feels\s+pointless|feel\s+numb|no\s+direction)\b/.test(str)) {
      return { type: 'values_compass', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(heavy\s+chest|heartbroken|grief|hurts\s+inside|crying)\b/.test(str)) {
      return { type: 'rain', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(shoulders?.*(tight|tense)|body\s+(is\s+|feels\s+)?(tense|stiff)|super\s+tense|jaw\s+clenched)\b/.test(str)) {
      return { type: 'jpmr', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(can'?t\s+(start|open\s+my\s+laptop)|cant\s+(start|open\s+my\s+laptop)|cannot\s+start|brain\s+is\s+(completely\s+)?fried|procrastinat|backlog|piling\s+up|failing\s+\d*\s*subjects?|rotting\s+in\s+bed|bed\s+rot)\b/.test(str)) {
      return { type: 'timer', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(idk\s+anyone|no\s+one|lonely|alone|isolated|ragging|harass(ed|ing|ment)|threaten(ed|ing)|stalk(ed|ing)|blackmail|feel(ing)?\s+trapped)\b/.test(str)) {
      return { type: 'help', autoStart: false, route: 'help' };
    }
    if (/\b(scared|anxious|anxiety|worried|nervous|overwhelmed|chest\s+feels\s+tight)\b/.test(str)) {
      return { type: 'breathe', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    return null;
  };

  const directMatch = matchSituationToAction(lower);
  const sit = inferSituation(text, history);

  // If the conversation is starting to circle after exploration, surface a conclusion + curated menu
  if (isGoingInCircles(text, history, explicit, directMatch, completedActions)) {
    return {
      type: 'summary_menu',
      autoStart: false,
      route: 'learn',
      tab: 'toolkit',
      situation: sit,
      items: buildConclusionActivities(sit),
    };
  }

  const exactRepeatOfPrior = history.some(
    (m) => m.sender === 'user' && String(m.text || '').trim().toLowerCase() === lower.trim(),
  );
  if (directMatch && !completedActions.has(directMatch.type) && !exactRepeatOfPrior) {
    return directMatch;
  }

  // Only look back into prior context for early follow-ups and NEVER re-trigger completed tools
  if (userTurns <= 2) {
    const contextMatch = matchSituationToAction(contextLower);
    if (contextMatch && !completedActions.has(contextMatch.type)) {
      return contextMatch;
    }
  }
  // If user is stuck asking "idk what to do" after 3+ turns without a direct match, guide to an uncompleted next-step tool
  if (userTurns >= 2 && /\b(idk|don'?t\s+know|what\s+(to|should\s+i)\s+(even\s+)?do|kya\s+karu)\b/.test(lower)) {
    const fallbackBySit = {
      academics: { type: 'timer', autoStart: true, route: 'learn', tab: 'toolkit' },
      anxiety: { type: 'grounding', autoStart: true, route: 'learn', tab: 'toolkit' },
      body_shaming: { type: 'self_compassion', autoStart: true, route: 'learn', tab: 'toolkit' },
      worthlessness: { type: 'abc', autoStart: false, route: 'learn', tab: 'toolkit' },
      relationship: { type: 'radical_acceptance', autoStart: false, route: 'learn', tab: 'toolkit' },
      overthinking: { type: 'worry_control', autoStart: false, route: 'learn', tab: 'toolkit' },
      anger: { type: 'stop', autoStart: true, route: 'learn', tab: 'toolkit' },
      sleep: { type: 'sleep_music', autoStart: false, route: 'learn', tab: 'sleep' },
    };
    const fb = fallbackBySit[sit] || { type: 'grounding', autoStart: true, route: 'learn', tab: 'toolkit' };
    if (!completedActions.has(fb.type)) return fb;
  }
  return null;
}

function getMythMood(situation, suggestedAction, text = '') {
  const act = suggestedAction?.type || '';
  if (act === 'self_compassion' || act === 'mirror' || situation === 'body_shaming' || situation === 'worthlessness') {
    return {
      id: 'lotus',
      img: '/assets/myth-lotus.jpg',
      caption: "Hamsa & Lotus — What people throw at you isn't what you are made of.",
    };
  }
  if (act === 'stop' || act === 'opposite_action' || act === 'timer' || situation === 'academics') {
    return {
      id: 'pause',
      img: '/assets/myth-pause.jpg',
      caption: 'Stillness Before the Leap — Catch your breath before reacting.',
    };
  }
  if (act === 'sleep_music' || act === 'jpmr' || act === 'defusion' || act === 'values_compass' || situation === 'sleep') {
    return {
      id: 'moon',
      img: '/assets/myth-moon.jpg',
      caption: 'Chandra on Still Water — Let tonight’s noise sink down.',
    };
  }
  if (act === 'rain' || act === 'radical_acceptance' || situation === 'relationship' || situation === 'loneliness' || situation === 'low_mood') {
    return {
      id: 'banyan',
      img: '/assets/myth-banyan.jpg',
      caption: 'Sheltered Banyan — You don’t have to bloom tonight; just rest in the shade.',
    };
  }
  if (act === 'cyclic_sigh' || act === 'breathe' || act === 'tipp' || act === 'worry_control' || situation === 'anxiety' || /scared|panic|anxious/i.test(text)) {
    return {
      id: 'storm',
      img: '/assets/myth-storm.jpg',
      caption: 'Shiva Holding the Flood — Slow down the rush through one steady breath.',
    };
  }
  return null;
}

function buildCustomExerciseData(type, situation, text = '', history = []) {
  const snippet = String(text || '').replace(/["\n]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 68);
  const allUser = [...history.filter((m) => m.sender === 'user').map((m) => m.text), text].join(' ').toLowerCase();

  const subjectHint =
    /\broommate\b/.test(allUser)
      ? 'your roommate tension'
      : /\b(friend|friendship|bestie)\b/.test(allUser)
        ? 'that friendship strain'
        : /\b(partner|boyfriend|girlfriend|ex|breakup)\b/.test(allUser)
          ? 'this relationship hurt'
          : /\b(viva|quiz|exam|test|lab|internship|placement|syllabus)\b/.test(allUser)
            ? 'this academic pressure'
            : /\b(body|fat|ugly|looks|appearance)\b/.test(allUser)
              ? 'how people judged how you look'
              : 'what just weighed on you';

  if (type === 'self_compassion') {
    return {
      headline: `Quiet the self-attack around ${subjectHint}`,
      step1: `Put one hand over your chest—dealing with "${snippet || subjectHint}" leaves a real sting. Say quietly: "This genuinely hurts right now."`,
      chipsPrimary: [
        'Anyone carrying this pressure would hurt',
        'One hard moment doesn’t define my capability',
        'Struggling right now doesn’t mean I’m broken',
      ],
      chipsSecondary: [
        'I’d be patient with a friend here—same for me.',
        `What happened with ${subjectHint} isn’t the whole truth of me.`,
        'I deserve gentleness tonight before tackling tomorrow.',
      ],
      prefillA: snippet,
      prefillB: /incapable|worthless|failure/i.test(allUser) ? 'I feel incapable right now' : '',
      prefillNext: 'Rest 10 mins & drink water first',
    };
  }
  if (type === 'worry_control') {
    return {
      headline: `Sort what you can hold tonight around ${subjectHint}`,
      chipsPrimary: [
        /roommate|friend|ex|family/.test(allUser) ? 'How they react tonight or tomorrow' : 'How the final result turns out',
        /exam|viva|quiz|internship/.test(allUser) ? 'What batchmates have finished already' : 'Replaying what already happened',
        'Worst-case "what ifs" for next month',
      ],
      chipsSecondary: [
        /exam|viva|quiz/.test(allUser) ? 'Look at 1 tiny concept for 5 mins tomorrow' : 'Wait till morning calm before talking',
        'Drink water & shut screens in 10 mins',
        'Do 1 slow breathing cycle right here',
      ],
      prefillA: snippet,
      prefillNext: 'One tiny 10-min step in my hands',
    };
  }
  if (type === 'stop') {
    return {
      headline: `30s pause before reacting over ${subjectHint}`,
      step1: `Adrenaline makes impulses around "${snippet || subjectHint}" feel urgent. Keep your thumb resting here for 30 seconds first.`,
      chipsSecondary: [
        'Wait 20 mins before texting anything',
        'Write raw thoughts in private Notes first',
        'Drink cold water & sleep before answering',
      ],
      prefillA: snippet,
      prefillNext: 'Wait 20 mins before acting',
    };
  }
  if (type === 'abc') {
    return {
      headline: `Put the thought about ${subjectHint} on trial`,
      step1: 'Separate the plain objective fact from the painful story your brain added on top.',
      prefillA: snippet,
      prefillB: /incapable|failure|worthless/i.test(allUser) ? 'This proves I can’t handle things' : 'Everything is going to fall apart',
      chipsSecondary: ['One rough day is data, not a verdict on my whole life'],
      prefillNext: 'Pick 1 tiny 10-min step after resting',
    };
  }
  if (type === 'radical_acceptance') {
    return {
      headline: `Protect your peace around ${subjectHint}`,
      step1: `You don’t have to like what happened with ${subjectHint}—acknowledging it happened stops wasting energy fighting yesterday.`,
      prefillA: snippet,
      prefillNext: 'Protect quiet space tonight instead of replaying it',
    };
  }
  if (type === 'defusion') {
    return {
      headline: `Unstick the looping story around ${subjectHint}`,
      step1: 'Put that repeating sentence inside a floating bubble so you observe it instead of wrestling it.',
      prefillB: snippet,
    };
  }
  if (type === 'values_compass') {
    return {
      headline: `One small anchor step past ${subjectHint}`,
      step1: 'Forget fixing everything tonight—choose one tiny action aligned with how you want to care for yourself.',
      prefillNext: 'Have a warm meal / step outside for 10 mins',
    };
  }
  if (type === 'opposite_action') {
    return {
      headline: `One gentle safe step forward`,
      step1: `If you’re physically safe and dread around ${subjectHint} makes you want to isolate completely, choose 1 tiny opposite action.`,
      prefillB: 'Wanting to shut everyone out tonight',
      prefillNext: 'Sit up, drink water, or send 1 small check-in to a safe person',
    };
  }
  if (type === 'timer') {
    return {
      headline: `Break freeze around ${subjectHint}`,
      step1: 'Too fried to open notes? Play one 45s dopamine Focus Game first to wake up attention, or run just 5 tiny minutes.',
      prefillNext: 'Read just 1 heading or solve 2 tiny lines for 5 mins',
    };
  }
  return {
    headline: `Calm reset for ${subjectHint}`,
    prefillA: snippet,
  };
}

function buildSuggestedReplies(situation, suggestedAction, riskLevel) {
  if (riskLevel === 'urgent' || suggestedAction?.type === 'summary_menu') return [];
  const map = {
    anxiety: ['My chest still feels tight', 'Scared this hits in class', 'Help me slow down for 2 mins'],
    worthlessness: ['I froze when it actually mattered', 'Feels like everyone else is ahead', 'Shrink this to 1 tiny doable step'],
    body_shaming: ['Their voice is still stuck in my head', 'Hard to face people tomorrow', 'Open 8 Whole-Self Circles'],
    relationship: ['They crossed a boundary again', 'I feel guilty pulling back', 'Help me close this chapter calmly'],
    overthinking: ['Same worry keeps looping back', 'Everything feels overwhelming tonight', 'Help me park this till tomorrow'],
    academics: ['Syllabus feels way too huge', 'Comparing myself to batchmates', 'Give me a 5-min start timer'],
    anger: ['Still tempted to reply impulsively', 'I want a clean boundary instead', 'Calm down my heart rate first'],
    loneliness: ['Feel awkward reaching out', 'Missing having real support here', 'Show free/affordable listening lines'],
    sleep: ['4am thoughts won’t switch off', 'Turn on calm sleep soundscape', 'Body feels wired and tired'],
    low_mood: ['Everything feels heavy for days', 'No energy to talk much right now', 'Just want 1 gentle small step'],
  };
  return map[situation] || ['Something happened today', 'Mind keeps spinning on loop', 'Just feel drained & stuck'];
}

export async function generateSupportReply({
  text,
  history = [],
  language = 'en',
  activeDays = 1,
  sessionMinutes = 0,
}) {
  const effectiveLang = detectLanguageHint(text) || language || 'en';
  const { riskLevel } = assessRisk(text);

  if (riskLevel === 'urgent') {
    const fixed = CLINICIAN_APPROVED_URGENT_REPLIES[effectiveLang] || CLINICIAN_APPROVED_URGENT_REPLIES.en;
    return {
      riskLevel: 'urgent',
      language: effectiveLang,
      reply: fixed.message,
      offlineStep: fixed.offlineStep,
      openUrgentModal: true,
      suggestBridgeNote: false,
      gentleWrapUp: false,
      dailyNudge: false,
      citedArticles: [],
      suggestedAction: null,
    };
  }

  const reviewedMatches = searchReviewedArticles(text);
  const clinicalMatches = reviewedMatches.filter((a) => CLINICAL_OR_TABOO_TOPICS.has(a.topic));
  const citations = clinicalMatches.slice(0, 1).map((a) => ({
    id: a.id,
    title: a.title[effectiveLang] || a.title.en,
    reviewerName: a.reviewerName,
    reviewedAt: a.reviewedAt,
  }));

  const gentleWrapUp = sessionMinutes >= config.sessionWrapMinutes;
  const dailyNudge = activeDays >= 3;
  const priorDistressCount = history.filter((m) => m.sender === 'user' && m.riskLevel && m.riskLevel !== 'everyday').length;
  const askedForReport = /\b(report|session\s+note|bridge\s+note|give\s+(to\s+)?(my\s+)?(therapist|counsellor|counselor))\b/i.test(text);
  const userDeclinedReport = /^\s*(no|nah|not\s+now|no\s*,)/i.test(text) && !askedForReport;
  const suggestBridgeNote =
    !userDeclinedReport &&
    (askedForReport || (riskLevel === 'ongoing' && priorDistressCount >= 2) || priorDistressCount >= 3 || history.length >= 10);
  const rawAction = detectSuggestedAction(text, history);
  const situation = inferSituation(text, history);
  const suggestedAction =
    rawAction && rawAction.type !== 'summary_menu' && rawAction.type !== 'help'
      ? { ...rawAction, custom: buildCustomExerciseData(rawAction.type, situation, text, history) }
      : rawAction;
  const mythMood = clinicalMatches.length > 0 ? null : getMythMood(situation, suggestedAction, text);
  const suggestedReplies = buildSuggestedReplies(situation, suggestedAction, riskLevel);

  if (isMedicalOrTabooQuestion(text) && clinicalMatches.length === 0) {
    const referReply = {
      en: "I'm an AI, not a doctor, and I don't have clinician-reviewed information for that specific health question. Please don't guess or self-medicate—you can find independent doctors and clinics in Get Help.",
      hi: 'मैं एक AI हूँ, डॉक्टर नहीं, और मेरे पास इस विशिष्ट स्वास्थ्य प्रश्न की जाँची गई जानकारी नहीं है। कृपया खुद से दवा न लें—आप "मदद पाएं" में डॉक्टर या क्लिनिक देख सकते हैं।',
      hinglish:
        'Main ek AI hoon, doctor nahi, aur mere paas is specific medical sawaal ki reviewed jaankari nahi hai. Please andaza mat lagayein—Get Help mein aap independent doctors aur clinics dekh sakte hain.',
    };
    return {
      riskLevel,
      language: effectiveLang,
      reply: referReply[effectiveLang] || referReply.en,
      offlineStep: 'Check Get Help for independent doctors or clinics.',
      openUrgentModal: false,
      suggestBridgeNote,
      gentleWrapUp,
      dailyNudge,
      citedArticles: [],
      suggestedAction: { type: 'help', autoStart: false, route: 'help' },
    };
  }

  // Try Azure OpenAI if configured (skip network call if clinical match already handles medical/taboo safely, or let reviewed context ground it)
  if (config.azureOpenAI.endpoint && config.azureOpenAI.apiKey) {
    try {
      const reviewedContext = reviewedMatches
        .slice(0, 2)
        .map((a) => `Title: ${a.title.en}\nReviewer: ${a.reviewerName} (${a.reviewedAt})\nFacts:\n- ${(a.body[effectiveLang] || a.body.en).join('\n- ')}`)
        .join('\n\n');

      const langDirective =
        effectiveLang === 'hi'
          ? 'Reply strictly in warm, conversational Devanagari Hindi (हिन्दी).'
          : effectiveLang === 'hinglish'
            ? 'Reply naturally in warm Indian college Hinglish (Romanized Hindi + English mix).'
            : 'Reply in warm, plain, clear English.';

      let uiDirective = '';
      if (gentleWrapUp) {
        uiDirective =
          'The session reached 20 minutes. Warmly invite the student to take a break from the screen and try the offline step shown below.';
      } else if (suggestedAction?.type === 'summary_menu') {
        uiDirective =
          'The conversation has started circling. Do NOT ask another looping question: in 1–2 concise sentences, summarize the core theme you heard and tell them talk-mode is pausing so they can pick 1 hands-on activity from the roadmap card right below.';
      } else if (suggestedAction) {
        const cardNames = {
          cyclic_sigh: 'live double-inhale breathing circle',
          breathe: '1-minute calming breathing circle',
          stop: '30-second cool-down timer',
          self_compassion: '3-step self-kindness pause',
          rain: 'gentle emotion check-in card',
          worry_control: '2-minute worry sort card',
          jpmr: 'shoulder tension release exercise',
          sleep_music: 'sleep soundscape & voice player',
          abc: '3-box thought check card',
          radical_acceptance: 'acceptance & letting-go guide',
          defusion: 'sticky-thought unsticking exercise',
          values_compass: 'small next-step compass card',
          tipp: 'cool-down body reset card',
          opposite_action: 'tiny safe step card',
          butterfly_tap: 'bilateral butterfly tap exercise',
          somatic_shake: '30-second shake-out guide',
          grounding: '5-4-3-2-1 sensory grounding card',
          timer: '5-minute study timer & focus games card',
          help: 'free & low-cost human therapist links',
        };
        const friendlyCard = cardNames[suggestedAction.type] || 'guided activity card';
        uiDirective = `A ${friendlyCard} is displayed directly below your message (never use internal code names with underscores). Validate their specific words in plain warm language and nudge them directly toward that card below.`;
      } else {
        uiDirective =
          'IMPORTANT: NO interactive card is displayed below this reply, so do NOT refer to anything "below". Just validate what they specifically shared, reflect their exact situation warmly, and ask 1 gentle grounded question (unless they asked to just close).';
      }

      const shouldCustomizeJson = Boolean(suggestedAction && suggestedAction.type !== 'summary_menu' && suggestedAction.type !== 'help');
      const jsonInstruction = shouldCustomizeJson
        ? `\n- Output format: Return valid JSON ONLY with keys "reply" (string, 1-2 short warm sentences referencing their specifics & pointing to the card below) and "custom" (object customizing the "${suggestedAction.type}" exercise directly to THIS student's words/people/triggers, with keys: "headline" [4-8 words], "step1" [1 short tailored instruction sentence], "chipsPrimary" [3 concise 1-tap strings <=52 chars matching their situation], "chipsSecondary" [3 concise 1-tap actions/reframes <=52 chars matching their situation], "prefillA" [brief objective fact <=70 chars], "prefillB" [painful automatic thought <=70 chars], "prefillNext" [1 tiny safe next step <=70 chars]). Use language rule in EVERY string!`
        : '';

      const messages = [
        { role: 'system', content: SYSTEM_PROMPT },
        {
          role: 'system',
          content: `Turn context:\n- Situation: ${situation}\n- Language rule: ${langDirective}\n- UI directive: ${uiDirective}${jsonInstruction}`,
        },
        ...(reviewedContext
          ? [{ role: 'system', content: `Reviewed content to ground your answer:\n${reviewedContext}` }]
          : []),
        ...history.slice(-10).map((m) => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.text,
        })),
        { role: 'user', content: text },
      ];

      const url = `${config.azureOpenAI.endpoint}/openai/deployments/${config.azureOpenAI.deployment}/chat/completions?api-version=${config.azureOpenAI.apiVersion}`;
      const isReasoning = /^(gpt-5|o[134])/i.test(config.azureOpenAI.deployment);
      const payload = isReasoning
        ? { messages, max_completion_tokens: shouldCustomizeJson ? 420 : 240 }
        : {
            messages,
            temperature: 0.45,
            max_tokens: shouldCustomizeJson ? 420 : 220,
            ...(shouldCustomizeJson ? { response_format: { type: 'json_object' } } : {}),
          };

      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': config.azureOpenAI.apiKey,
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(8000),
      });

      if (res.ok) {
        const data = await res.json();
        const raw = data?.choices?.[0]?.message?.content || '';
        let replyOut = raw;
        let finalAction = suggestedAction;

        if (shouldCustomizeJson && raw.trim().startsWith('{')) {
          try {
            const parsed = JSON.parse(raw);
            if (typeof parsed.reply === 'string' && parsed.reply.trim()) {
              replyOut = parsed.reply.trim();
            }
            if (parsed.custom && typeof parsed.custom === 'object') {
              const c = parsed.custom;
              const cleanArr = (arr) =>
                Array.isArray(arr)
                  ? arr.map((x) => String(x || '').trim()).filter((x) => x.length > 0 && x.length <= 85).slice(0, 3)
                  : null;
              finalAction = {
                ...suggestedAction,
                custom: {
                  ...suggestedAction.custom,
                  ...(typeof c.headline === 'string' && c.headline.trim() ? { headline: c.headline.trim().slice(0, 95) } : {}),
                  ...(typeof c.step1 === 'string' && c.step1.trim() ? { step1: c.step1.trim().slice(0, 220) } : {}),
                  ...(cleanArr(c.chipsPrimary)?.length ? { chipsPrimary: cleanArr(c.chipsPrimary) } : {}),
                  ...(cleanArr(c.chipsSecondary)?.length ? { chipsSecondary: cleanArr(c.chipsSecondary) } : {}),
                  ...(typeof c.prefillA === 'string' && c.prefillA.trim() ? { prefillA: c.prefillA.trim().slice(0, 120) } : {}),
                  ...(typeof c.prefillB === 'string' && c.prefillB.trim() ? { prefillB: c.prefillB.trim().slice(0, 120) } : {}),
                  ...(typeof c.prefillNext === 'string' && c.prefillNext.trim() ? { prefillNext: c.prefillNext.trim().slice(0, 120) } : {}),
                },
              };
            }
          } catch {
            // Keep validated text reply + deterministic custom defaults if JSON malformed
          }
        }

        const safeReply = validateAssistantReply(replyOut, effectiveLang);
        if (safeReply && replyOut.trim()) {
          return {
            riskLevel,
            language: effectiveLang,
            reply: safeReply,
            offlineStep: pickOfflineStep(text, effectiveLang),
            openUrgentModal: false,
            suggestBridgeNote,
            gentleWrapUp,
            dailyNudge,
            citedArticles: citations,
            suggestedAction: finalAction,
            suggestedReplies,
            mythMood,
          };
        }
      }
    } catch {
      // Fall through cleanly to local therapist dialogue engine
    }
  }

  const localReply = buildTherapistDialogue({
    text,
    history,
    riskLevel,
    language: effectiveLang,
    clinicalMatches,
    gentleWrapUp,
    suggestedAction,
  });

  return {
    riskLevel,
    language: effectiveLang,
    reply: validateAssistantReply(localReply, effectiveLang),
    offlineStep: pickOfflineStep(text, effectiveLang),
    openUrgentModal: false,
    suggestBridgeNote,
    gentleWrapUp,
    dailyNudge,
    citedArticles: citations,
    suggestedAction,
    suggestedReplies,
    mythMood,
  };
}

function matchSituationStr(str) {
  if (/\b(body[\s-]?sham\w*|called\s+me\s+(fat|ugly|skinny|dark|short)|fat|ugly|skinny|appearance|looks|weight|feel\s+like\s+garbage\s+(abt|about)\s+how\s+i\s+look)\b/.test(str)) {
    return 'body_shaming';
  }
  if (/\b(worthless|useless|incapable|incompetent|good\s+for\s+nothing|can'?t\s+do\s+anything|not\s+good\s+enough|hate\s+myself|failure|stupid|ashamed|rotting\s+in\s+bed|everyone\s+is\s+thriving)\b/.test(str)) {
    return 'worthlessness';
  }
  if (/\b(breakup|dumped|ex|ignored\s+me|ghosted|left\s+(me\s+)?on\s+(seen|read)|toxic\s+(friend|friendship|relationship|person)|move\s+on\s+from|let\s+go\s+of|boundary|boundaries|friendship|fight\s+with\s+(my\s+)?(gf|bf|partner|friend|friends|parents|mom|dad|roommate))\b/.test(str)) {
    return 'relationship';
  }
  if (/\b(exam|exams|study|studies|marks|grades|backlog|assignment|fail|failing|viva|prof|batch|cgpa|gpa|internship|linkedin|placement|career|open\s+my\s+laptop|brain\s+is\s+(completely\s+)?fried)\b/.test(str)) {
    return 'academics';
  }
  if (/\b(lonely|alone|no\s+one|idk\s+anyone|left\s+out|isolated|akela)\b/.test(str)) {
    return 'loneliness';
  }
  if (/\b(scared|anxious|anxiety|panic|panicky|panicking|panicked|freaking\s+out|worried|nervous|ghabrahat|heart\s+(is\s+)?racing|pounding)\b/.test(str)) {
    return 'anxiety';
  }
  if (/\b(overthinking|thoughts\s+won'?t\s+stop|mind\s+won'?t\s+stop|spinning|looping|what[\s-]if)\b/.test(str)) {
    return 'overthinking';
  }
  if (/\b(angry|about\s+to\s+snap|lash\s+out|say\s+something\s+i\s+regret|gussa)\b/.test(str)) {
    return 'anger';
  }
  if (/\b(sleep|insomnia|4\s*am|4am|neend|tired|exhausted)\b/.test(str)) {
    return 'sleep';
  }
  if (/\b(down|sad|low|empty|cry|heavy|udaas)\b/.test(str)) {
    return 'low_mood';
  }
  return null;
}

function inferSituation(text, history = []) {
  const lower = String(text || '').toLowerCase();
  const recentMatch = !isDurationAnswer(lower) && lower.trim().split(/\s+/).length >= 3
    ? matchSituationStr(lower)
    : null;
  if (recentMatch) return recentMatch;

  const combined = [
    ...history.filter((m) => m.sender === 'user').map((m) => m.text),
    text,
  ]
    .join(' ')
    .toLowerCase();

  return matchSituationStr(combined) || 'general';
}

function isDurationAnswer(text) {
  return /^\s*(about\s+|around\s+|for\s+|since\s+|almost\s+|nearly\s+)?(\d+|one|two|three|four|a\s+few|couple)\s*(days?|weeks?|months?|years?|hrs?|hours?)\s*(now|ago)?\.?\s*$/i.test(
    text,
  ) || /^\s*(since\s+(last\s+)?(week|month|year|semester|yesterday)|yesterday|today|last\s+night|a\s+while)\s*\.?\s*$/i.test(text);
}

function pickFreshResponse(candidates, history = []) {
  const prevAssistant = history.filter((m) => m.sender === 'assistant').map((m) => m.text.trim());
  const prevJoined = prevAssistant.join('\n').toLowerCase();

  for (const cand of candidates) {
    const firstSentence = cand.split(/[?.!]/)[0].trim().toLowerCase();
    // Avoid both exact repeats AND repeating the same opening phrase or "how long" question!
    const exactMatch = prevAssistant.includes(cand.trim());
    const sameOpener = firstSentence.length > 15 && prevJoined.includes(firstSentence);
    const repeatHowLong = /how long/.test(cand.toLowerCase()) && /how long/.test(prevJoined);
    if (!exactMatch && !sameOpener && !repeatHowLong) {
      return cand;
    }
  }
  return candidates[candidates.length - 1];
}

function buildTherapistDialogue({
  text,
  history,
  riskLevel,
  language,
  clinicalMatches,
  gentleWrapUp,
  suggestedAction,
}) {
  if (clinicalMatches.length > 0) {
    const art = clinicalMatches[0];
    const facts = (art.body[language] || art.body.en).slice(0, 2).join('\n\n');
    const prefix =
      language === 'hi'
        ? `मैं एक AI हूँ। "${art.title.hi}" से कुछ भरोसेमंद बातें:\n\n`
        : language === 'hinglish'
          ? `Main ek AI hoon. "${art.title.hinglish}" se kuch zaroori baatein:\n\n`
          : `I'm an AI. Here is what our reviewed guide on "${art.title.en}" covers:\n\n`;
    return prefix + facts;
  }

  if (gentleWrapUp) {
    return language === 'hi'
      ? 'हमने करीब 20 मिनट बात की है। स्क्रीन से थोड़ा विराम लें, पानी पिएँ, और नीचे दिया छोटा कदम आज़माएँ।'
      : language === 'hinglish'
        ? 'Humne lagbhag 20 minute baat kar li hai. Screen se thoda break lein, paani piyein, aur neeche diya chhota step try karein.'
        : "We've been talking for about 20 minutes. Let's pause here gently—step away from the screen for a bit and try one small offline step below.";
  }

  const lower = text.toLowerCase();
  const userTurns = history.filter((m) => m.sender === 'user').length;
  const situation = inferSituation(text, history);
  const explicitTool = isExplicitToolRequest(text);
  const durationReply = isDurationAnswer(text);
  const lastAssistant = [...history].reverse().find((m) => m.sender === 'assistant')?.text || '';

  // 0. Reflection after completing an off-screen Pen & Paper exercise OR inline Chat exercise
  if (/^i just did .* on paper|wrote it on paper|drew (the )?(8 )?circles/.test(lower)) {
    return "Seeing it physically on paper shrinks the noise in your head. What shifted most looking at the page—and are you ready to lock the screen for a bit now?";
  }
  if (/^i sorted my thoughts —/.test(lower)) {
    const ctrlMatch = text.match(/In my control:\s*"([^"]*)"/i);
    const parkMatch = text.match(/Parked:\s*"([^"]*)"/i);
    const ctrl = ctrlMatch?.[1]?.trim();
    const park = parkMatch?.[1]?.trim();
    if (ctrl && park) {
      return `Good split—pulling "${ctrl}" back into your hands while parking "${park}". Which feels lighter now, or what's stopping you from taking just 5 mins on "${ctrl}" tomorrow/today?`;
    }
    if (ctrl) {
      return `Smart focus putting "${ctrl}" in your control. Is that one tiny move doable in the next hour, or does rest need to come first?`;
    }
    return `You named "${park || 'those worries'}" cleanly as outside tonight's control. Knowing you can't solve it at this hour, what would give your head a real 20-minute break right now?`;
  }
  if (/^i wrote my thought check —/.test(lower)) {
    const fairMatch = text.match(/Fairer view:\s*"([^"]*)"/i);
    const fair = fairMatch?.[1]?.trim();
    if (fair) {
      return `Writing "${fair}" separates the real fact from the fear story. Looking honestly, how believable does "${fair}" feel (1–10), and what's still tugging back?`;
    }
    return "Putting what happened next to your scary assumption breaks the spell a bit. What's one fairer angle you'd offer a close friend in this exact spot?";
  }
  if (/^i paused before reacting —/.test(lower)) {
    const choiceMatch = text.match(/Safer choice:\s*"([^"]*)"/i);
    const choice = choiceMatch?.[1]?.trim();
    return `Strong pause choosing ${choice ? `"${choice}"` : 'waiting first'} instead of firing back in anger. Now that your pulse dropped slightly, what do you actually want the outcome to be tomorrow?`;
  }
  if (/^my kind sentence to myself:/.test(lower)) {
    const lineMatch = text.match(/to myself:\s*"([^"]*)"/i);
    const line = lineMatch?.[1]?.trim();
    return `Holding onto "${line || 'that kindness'}" takes real strength when someone hurts you. If that harsh voice tries returning later tonight, what real-world anchor (water, music, texting someone safe) keeps you steady?`;
  }

  if (suggestedAction?.type === 'summary_menu') {
    const firstTopic = history.find((m) => m.sender === 'user' && !/^i (sorted|wrote|paused)|^my kind/i.test(m.text))?.text || '';
    const snippet = firstTopic ? firstTopic.slice(0, 56).replace(/["\n]/g, '').trim() : 'what you shared';
    const sitLabels = {
      relationship: 'protecting your peace & stepping out of a draining friendship/bond',
      body_shaming: 'quietly holding your ground against cruel comments',
      worthlessness: 'pushing back against harsh self-judgment',
      overthinking: 'pulling your head out of exhausting midnight "what-ifs"',
      academics: 'breaking exam/workload freeze cleanly',
      anxiety: 'letting your nervous system climb down from high alert',
    };
    const coreMeaning = sitLabels[situation] || 'moving out of mental fatigue toward one real step';
    return `Here is what stands out from our talk—you started around "${snippet}${firstTopic.length > 56 ? '…' : ''}", and the heart of it is ${coreMeaning}. Going around the same loop in chat will just tire you out tonight, so let's close talk-mode gently and pick 1 hands-on activity below:`;
  }

  // 1. Explicit tool request -> punchy direct handoff (rotates phrasing if requested repeatedly)
  if (explicitTool && suggestedAction) {
    const toolPools = {
      cyclic_sigh: [
        "AI here. Follow the live double-inhale circle below right now—slowing your pulse comes first.",
        "Doing another cycle helps settle leftover adrenaline—exhale slowly twice as long as you inhale.",
      ],
      breathe: [
        "AI here. Breathe with the circle below for 60 seconds, then tell me what's happening.",
        "Running another slow minute with the breathing circle—drop your shoulders while exhaling.",
        "If breathing still isn't taking the edge off after this round, try Sensory Grounding or JPMR in Learn.",
      ],
      jpmr: [
        "AI here. Let's drop that shoulder tension—follow the live timer right below.",
        "Run one more shoulder release cycle below, then step away from your desk for water.",
      ],
      sleep_music: [
        "AI here. Open Sleep Music right below—put the phone face-down and just listen.",
        "Re-opening Sleep & Voice care below—let the 60 BPM rain/hearth track carry tonight.",
      ],
      abc: [
        "AI here. Dump the thought into those 3 tiny boxes below so it leaves your head.",
        "Catch another unfair assumption inside the 3 thought boxes below.",
      ],
      stop: [
        "AI here. Thumb off Send—run the 30-second cool-down timer below first.",
        "Let another 30-second wave pass below before touching your messages.",
      ],
      self_compassion: [
        "AI here. Walk through those 3 short kindness taps below—don't wrestle their voice alone.",
        "Stay soft with yourself on another 45s kindness check below.",
      ],
      defusion: [
        "AI here. Try the quick thought-unsticking step below.",
        "Drop that sticky sentence into another floating bubble and let it pass.",
      ],
      tipp: [
        "AI here. Cool your body first with the 4 quick checkmarks below.",
        "Splash cold water on your wrists and take one slow exhale.",
      ],
      rain: [
        "AI here. Take the 3 gentle steps below at your own pace.",
        "Hold this gently step by step right below—no rushing.",
      ],
      worry_control: [
        "AI here. Sort what you can do today from the noise below.",
        "Park any leftover noise into the tomorrow box below.",
      ],
      values_compass: [
        "AI here. Pick just one tiny steady step below.",
        "Choose just one small steady value move below—ignore the rest for now.",
      ],
      butterfly_tap: [
        "AI here. Follow the gentle left-right butterfly tap in Calm & Body below.",
      ],
      somatic_shake: [
        "AI here. Shake the extra adrenaline out in Calm & Body below.",
      ],
      grounding: [
        "AI here. Anchor into 5 real things in your room with the Safari guide below.",
      ],
    };
    const pool = toolPools[suggestedAction.type];
    if (pool) {
      return pickFreshResponse(pool, history);
    }
  }

  // 2. Duration response (e.g., "2 weeks") -> brief acknowledgment + handoff
  if (durationReply) {
    if (situation === 'body_shaming') {
      return pickFreshResponse([
        `${text.trim()} is too long to carry that cruel sting alone. Walk through the 3 kindness steps below, or reach a real person in Get Help.`,
        `Holding that hurt for ${text.trim()} drains you. Quiet their voice with the 3 quick taps below.`,
      ], history);
    }
    return pickFreshResponse([
      `${text.trim()} is heavy to carry alone. What feels hardest about this week—or try the activity below first?`,
      `Thanks for saying how long (${text.trim()}). Follow the calming step below, then lock your screen for a bit.`,
    ], history);
  }

  // 3. Specific situation: Body-shaming / appearance comments -> brief & striking
  if (/\b(body[\s-]?sham\w*|called\s+me\s+(fat|ugly|skinny|dark|short)|cruel\s+comments|made\s+me\s+feel\s+(awful|ugly)|called\s+me|fat|ugly)\b/.test(lower)) {
    return pickFreshResponse([
      "AI here—what they said was cruel, and you didn't deserve it. Start the 3 quick kindness taps right below.",
      "Hearing people attack how you look leaves a real bruise—their cruelty isn't the truth about you. Walk through the reset below.",
      "Body-shaming hurts deeply. Quieten their voice with the 3 quick steps below first.",
    ], history);
  }

  // 4. First turn vague emotional opening -> 1 short human question ("what's up?")
  if (userTurns === 0) {
    if (situation === 'anxiety') {
      return language === 'hi'
        ? 'मैं AI हूँ। यह घबराहट भारी लगती है—अभी क्या हुआ, या क्या बात परेशान कर रही है?'
        : language === 'hinglish'
          ? 'Main AI hoon. Ghabrahat tez lag rahi hai—abhi kya hua, ya kya baat dimaag mein chal rahi hai?'
          : "AI here. That fear feels loud—what's going on right now, or did something happen today?";
    }
    if (situation === 'worthlessness') {
      return "AI here. I'm glad you told me instead of holding it in—what happened today that made that voice loud?";
    }
    if (situation === 'loneliness') {
      return "AI here. Feeling cut off on campus stings—has it felt like this all week, or did something happen?";
    }
    if (situation === 'academics') {
      return "AI here. Exam pressure freezes your brain fast—one looming deadline, or feeling stuck just starting?";
    }
    if (situation === 'relationship') {
      return "AI here. Tension with someone close hits hard—what happened between you two?";
    }
    if (situation === 'sleep') {
      return "AI here. Everything sounds twice as loud at night—what keeps circling when you close your eyes?";
    }
    if (situation === 'low_mood') {
      return "AI here. Carrying a heavy mood quietly is draining—did something happen, or just a fog lately?";
    }
  }

  // 5. Turn 2+ crisp follow-ups -> short validation + nudge to activity/real life
  const wantsToTalk = /\b(talk\s*(this|it)\s*(out|through)|wanna\s+talk|want\s+to\s+talk|just\s+listen|be\s+okay|no|nah)\b/.test(lower);

  if (wantsToTalk) {
    const talkPool = {
      body_shaming: [
        "I hear you. What hurts more right now—facing them again, or what you're telling yourself?",
        "Right here. Did someone in college say it, or has this been coming from online/family?",
      ],
      worthlessness: [
        "Got it—stay right here. Finish this in 5 words: 'I feel not enough because…'",
        "If a close friend said they felt worthless tonight, what's the one truth you'd remind them of?",
      ],
      anxiety: [
        "Right here. What's the #1 thing setting off your nerves right now?",
        "Let's pull one thread out—studies, people, family, or just too much at once?",
      ],
      general: [
        "I'm listening—start with the simplest line: what happened?",
        "Take it in one piece—what feels heaviest right this minute?",
      ],
    };
    return pickFreshResponse(talkPool[situation] || talkPool.general, history);
  }

  if (suggestedAction === null && /circling the same|pick 1 activity below|talking in circles|close talk-mode/i.test(lastAssistant)) {
    return "Your wrap-up activities are right above whenever you're ready to shift gears—or you can download a Therapist Session Report anytime.";
  }

  const hasCardBelow = Boolean(suggestedAction);
  const turnFollowUps = {
    overthinking: hasCardBelow
      ? [
          "AI here. Racing thoughts burn you out fast—what single worry keeps playing on loop tonight? Sort what you can touch vs. what can wait below.",
          "Spinning over 'what-ifs' tricks your brain into solving tomorrow at midnight. Drop the loudest worry below—what's the one tiny piece actually in your hands today?",
        ]
      : [
          "I notice that worry keeps looping back into the same spot. Which single part feels most urgent right this minute—and can tomorrow-you handle the rest?",
          "Even when thoughts keep spinning, you already named what is and isn't in your hands. What small step closes tonight cleanly?",
          "Your head is working overtime right now—want to wrap up chat and switch straight to Focus Games or Sleep Music in Learn?",
        ],
    anger: hasCardBelow
      ? [
          "AI here. Heat makes every urge feel urgent right now. Run the 30s pause below first—after your shoulders drop, what set this off?",
          "Good catch pausing before reacting. Once the rush settles for 30 seconds below, what boundary actually protects you better?",
        ]
      : [
          "Holding that line took restraint. Now that you've stepped back, what boundary protects your peace without draining you?",
          "What's the cleanest way to guard your space tomorrow without turning back into their argument?",
        ],
    body_shaming: hasCardBelow
      ? [
          "What they said isn't who you are. After you walk through the 3 kindness steps below, what would you say if someone spoke like that to a close friend?",
          "You deserve respect in your skin. Try the 3 taps below first—then tell me if it's still replaying in your head.",
        ]
      : [
          "Their words shouldn't get to rent space in your head all night. What helped even a tiny bit when their voice got quieter?",
          "Would drawing your 8 Whole-Self Circles on paper in Learn help shrink what they said to just one tiny dot?",
        ],
    worthlessness: hasCardBelow
      ? [
          "Rough weeks trick your brain into calling you a failure. Do the 3 kindness taps below—and tell me what triggered that voice today?",
          "Let's drop the harsh story—pick one fair truth about yourself below. Which thought still feels hardest to shake?",
        ]
      : [
          "Notice how exhausting that self-criticism feels—nothing demands perfection from you tonight.",
          "Which fair truth about yourself holds up even after a rough week?",
        ],
    anxiety: hasCardBelow
      ? [
          "Anyone dealing with that would feel wired. Start the reset below first—and tell me what feels scariest right underneath the panic?",
          "Got it. Let your chest settle for 60 seconds with the guide below, then tell me what's weighing most right now?",
        ]
      : [
          "Panic rushes in fast, even when you know why—you're safe here. What small anchor right inside your room feels solid right now?",
          "Notice where your shoulders and jaw are holding that tension—want to take one slow double-inhale or step off screen for water?",
        ],
    academics: hasCardBelow
      ? [
          "Backlog freezes your brain fast. Open the 5-minute study timer or 45s Focus Games below—or tell me what feels heaviest about the workload?",
          "You don't have to fix the whole semester tonight. Does the stress feel more like fear of failing, or falling behind?",
        ]
      : [
          "Trying to fix the whole syllabus at once keeps anyone frozen. What is literally the tiniest single page or topic on your plate?",
          "Does starting feel blocked by exhaustion tonight, or by not knowing where to begin first?",
        ],
    relationship: hasCardBelow
      ? [
          "Letting go of someone who kept hurting you hurts—and wanting a clean boundary is wise. Walk through the steps below: what would quiet space from her actually give you back this week?",
          "Makes total sense you want out of that cycle. Try the steps below—what small boundary closes that door softly tonight?",
        ]
      : [
          "Makes total sense you want out of that cycle. Once a toxic friendship takes more peace than it gives, walking away is self-respect—what small boundary closes that door softly tonight?",
          "Stepping back from someone who keeps hurting you isn't selfish—it's protection. What feels hardest about shutting that chapter cleanly?",
          "Protecting your peace comes first here. Want to put the unsent truth onto paper inside Learn -> Pen & Paper, or close for tonight?",
        ],
    loneliness: hasCardBelow
      ? [
          "Day-after-day loneliness wears you down. Check real listening lines or campus options below—who feels easiest to ping today?",
        ]
      : [
          "Day-after-day loneliness wears you down. Did moving somewhere new trigger this, or have people felt distant lately?",
          "Sending one tiny low-stakes ping to a safe person outside this app often helps more than typing here—who comes to mind?",
        ],
    low_mood: hasCardBelow
      ? [
          "Be gentle with yourself today—try the calming exercise below, then tell me what feels most draining right now?",
        ]
      : [
          "When everything feels grey, tiny steps count most. What part of the day feels heaviest—mornings, afternoons, or late at night?",
          "Carrying this fog takes quiet energy—drinking a glass of water and stepping away from the screen even for 10 minutes helps.",
        ],
    general: hasCardBelow
      ? [
          "AI here—tell me what happened in a plain line while you try the exercise below. What feels heaviest right this minute?",
          "Thanks for sharing that. Try the guided steps below first—and what outcome would make tonight feel 10% easier?",
        ]
      : [
          "I'm listening—which piece of what you just described feels most exhausting right now?",
          "If tonight doesn't have to be completely solved, what is one tiny thing that makes the next hour lighter?",
        ],
  };

  if (language === 'hi') {
    return pickFreshResponse([
      'समझ सकता हूँ—यह चुभता है। नीचे दिया शांत अभ्यास करें और खुद पर नरम रहें।',
      'यह बोझ अकेले मत उठाएँ—नीचे दी स्टेप्स फॉलो करें या किसी अपने से बात करें।',
    ], history);
  }
  if (language === 'hinglish') {
    return pickFreshResponse([
      'Samajh aata hai—yeh kaafi heavy lagta hai. Neeche diya calm step follow karein.',
      'Ise akele mat jhelo—neeche exercise try karein aur thoda paani piyein.',
    ], history);
  }

  const pool = turnFollowUps[situation] || turnFollowUps.general;
  const chosen = pickFreshResponse(pool, history);
  const prevAssistantTexts = history.filter((m) => m.sender === 'assistant').map((m) => m.text.trim());
  if (prevAssistantTexts.includes(chosen.trim())) {
    const cleanQuote = text.trim().slice(0, 48).replace(/["\n]/g, '');
    return suggestedAction
      ? `Still right beside you around "${cleanQuote}"—try the guided step below, or save a Therapist Session Report anytime.`
      : `Still right beside you around "${cleanQuote}". We've covered a fair bit now—want to pick an activity in Learn or grab a Therapist Session Report?`;
  }
  return chosen;
}

function pickOfflineStep(text, language) {
  const lower = text.toLowerCase();
  if (/\b(sleep|4am|4 am|night|neend|raat)\b/.test(lower)) {
    return language === 'hi'
      ? 'फोन को दूर रखकर 1 गिलास पानी पिएँ और 5 गहरी साँसें लें।'
      : language === 'hinglish'
        ? 'Phone side mein rakh kar ek glass paani piyein aur 5 gehri saansein lein.'
        : 'Put your phone face-down, drink a glass of water, and take 5 slow breaths.';
  }
  if (/\b(exam|exams|study|studies|start|padhai|procrastin|assignment|overwhelmed)\b/.test(lower)) {
    return language === 'hi'
      ? '5 मिनट का टाइमर लगाकर सिर्फ एक पन्ना या एक सवाल शुरू करें।'
      : language === 'hinglish'
        ? '5 minute ka timer lagayein aur sirf ek page ya ek sawaal se shuru karein.'
        : 'Set a 5-minute focus timer and open just one page or two questions.';
  }
  if (/\b(down|sad|low|empty|lonely|friend|akela|udaas|panic|panicky|body|fat|worthless)\b/.test(lower)) {
    return language === 'hi'
      ? 'एक गिलास पानी पिएँ, कंधे ढीले छोड़ें, और किसी भरोसेमंद व्यक्ति को एक छोटा संदेश भेजें।'
      : language === 'hinglish'
        ? 'Ek glass paani piyein, shoulders relax karein, aur kisi bharosemand dost ko ek chhota message bhejein.'
        : 'Drink a glass of water, drop your shoulders, and text one friend or family member you trust.';
  }
  return language === 'hi'
    ? 'थोड़ी देर टहलें, पानी पिएँ, या किसी भरोसेमंद व्यक्ति से बात करें।'
    : language === 'hinglish'
      ? '5 minute walk par jaayein, paani piyein, ya kisi bharosemand dost se baat karein.'
      : 'Take a 5-minute walk without your phone, drink some water, or text one person you trust.';
}

export function buildBridgeNote({ nickname, messages, language = 'en', testScores = [], abcEntries = [], therapyLogs = [] }) {
  const userMessages = messages.filter((m) => m.sender === 'user').map((m) => m.text);
  const topics = Array.from(new Set(messages.map((m) => m.topic).filter(Boolean)));
  const riskTiers = Array.from(new Set(messages.map((m) => m.riskLevel).filter(Boolean)));
  const snippet = userMessages.slice(-4).map((t, i) => `  ${i + 1}. "${t.slice(0, 140)}"`).join('\n');
  const dateStr = new Date().toISOString().slice(0, 10);

  const scoreLines = (testScores || [])
    .slice(0, 4)
    .map((s) => `  • ${s.testId.toUpperCase()}: ${s.total}/${s.max} (${s.band.replace(/_/g, ' ')})`)
    .join('\n');

  const abcLines = (abcEntries || [])
    .slice(0, 2)
    .map((a) => `  • Event (A): ${a.a} | Belief (B): ${a.b} | Reframe: ${a.d || 'In progress'}`)
    .join('\n');

  const therapyLines = (therapyLogs || [])
    .slice(0, 5)
    .map((l) => `  • ${l.technique}: ${l.summary}`)
    .join('\n');

  if (language === 'hi') {
    return [
      `=== काउंसलर / थेरेपिस्ट सत्र रिपोर्ट (${dateStr}) ===`,
      `छात्र का नाम: ${nickname}`,
      `मुख्य विषय: ${topics.join(', ') || 'सामान्य मानसिक दबाव'}`,
      `संकेत स्तर: ${riskTiers.includes('urgent') ? 'तत्काल सहायता (Urgent)' : riskTiers.includes('ongoing') ? 'लगातार दबाव (Ongoing)' : 'दैनिक (Everyday)'}`,
      '',
      'छात्र द्वारा साझा की गई मुख्य बातें:',
      snippet || '  (छात्र सीधे बातचीत में साझा करना चाहते हैं)',
      scoreLines ? `\nस्व-जाँच परिणाम (स्क्रीनिंग, निदान नहीं):\n${scoreLines}` : '',
      abcLines ? `\nकिए गए CBT (ABC) अभ्यास:\n${abcLines}` : '',
      therapyLines ? `\nअन्य स्व-सहायता अभ्यास (DBT/ACT/RAIN/JPMR):\n${therapyLines}` : '',
      '',
      'नोट: यह रिपोर्ट केवल छात्र की सहमति से तैयार की गई है ताकि थेरेपी सत्र में शून्य से शुरुआत न करनी पड़े। Nriti एक AI सहायता उपकरण है, चिकित्सकीय निदान नहीं।',
    ]
      .filter(Boolean)
      .join('\n');
  }

  return [
    `=== NRITI THERAPIST / COUNSELLOR SESSION HANDOFF REPORT (${dateStr}) ===`,
    `Preferred name: ${nickname}`,
    `Main themes raised: ${topics.join(', ') || 'General stress / emotional support'}`,
    `Support intensity noticed: ${riskTiers.includes('urgent') ? 'Urgent safety escalation triggered' : riskTiers.includes('ongoing') ? 'Ongoing / multi-week strain' : 'Everyday support'}`,
    '',
    "Student's own recent messages:",
    snippet || '  (Student prefers to explain in person)',
    scoreLines ? `\nSelf-check screening scores (non-diagnostic):\n${scoreLines}` : '',
    abcLines ? `\nCBT (ABC) thought reflections tried:\n${abcLines}` : '',
    therapyLines ? `\nTherapy tools practiced (CBT/DBT/ACT/CFT/Breathwork):\n${therapyLines}` : '',
    '',
    'Questions or goals for this session:',
    '  • [Add anything you want your therapist to know first]',
    '',
    'Note: Shared voluntarily by the student so they do not have to start from zero. Nriti is an AI support tool, not a clinical diagnosis.',
  ]
    .filter(Boolean)
    .join('\n');
}

export function buildSayItDraft({ recipient, context, language = 'en' }) {
  const cleanContext = String(context || '').trim();
  const templates = {
    parent: {
      en: `Hi Maa/Papa, I wanted to share something honestly because I've been feeling quite overwhelmed lately${cleanContext ? ` about ${cleanContext}` : ''}. I'm not asking you to fix everything right now—I just need some understanding and a bit of space to talk to a counsellor or therapist too.`,
      hinglish: `Hi Maa/Papa, mujhe ek baat honestly share karni thi kyunki pichle kuch dino se main kaafi overwhelmed feel kar raha/rahi hoon${cleanContext ? ` (${cleanContext} ko lekar)` : ''}. Abhi bas aapka support aur samajh chahiye, aur main ek therapist se bhi baat karne ka soch raha/rahi hoon.`,
      hi: `नमस्ते माँ/पापा, मैं एक बात ईमानदारी से साझा करना चाहता/चाहती हूँ क्योंकि पिछले कुछ समय से मैं काफी दबाव महसूस कर रहा/रही हूँ${cleanContext ? ` (${cleanContext} के बारे में)` : ''}। मुझे अभी बस आपकी समझ और साथ की ज़रूरत है।`,
    },
    friend: {
      en: `Hey, I've been having a rough few days${cleanContext ? ` with ${cleanContext}` : ''} and didn't really know how to bring it up. Do you have 10 minutes to sit for chai or talk on a call today?`,
      hinglish: `Hey, pichle kuch din mere liye thode tough rahe hain${cleanContext ? ` (${cleanContext} ki wajah se)` : ''} aur samajh nahi aa raha tha kaise bolun. Kya aaj 10 minute chai ya call ke liye mil sakte hain?`,
      hi: `हे, पिछले कुछ दिन मेरे लिए थोड़े कठिन रहे हैं${cleanContext ? ` (${cleanContext} को लेकर)` : ''}। क्या आज हम 10 मिनट बात कर सकते हैं या साथ बैठ सकते हैं?`,
    },
    partner: {
      en: `I want to talk calmly about something important to me${cleanContext ? `: ${cleanContext}` : ''}. I care about respecting both our boundaries, and I need us to pause and listen to each other clearly.`,
      hinglish: `Mujhe ek zaroori baat calmly share karni hai${cleanContext ? `: ${cleanContext}` : ''}. Mere liye hum dono ki boundaries important hain, toh please ek baar shaanti se baat karte hain.`,
      hi: `मैं एक ज़रूरी विषय पर शांति से बात करना चाहता/चाहती हूँ${cleanContext ? `: ${cleanContext}` : ''}। हम दोनों की सीमाओं का सम्मान ज़रूरी है।`,
    },
    committee: {
      en: `To the Internal Complaints Committee,\n\nI would like to request a confidential meeting regarding an incident of harassment/unsafe behaviour${cleanContext ? ` (${cleanContext})` : ''}. Please let me know a private time and process for sharing the details safely.\n\nThank you.`,
      hinglish: `To the Internal Complaints Committee,\n\nMain ek harassment/unsafe incident ke baare mein confidential meeting request karna chahta/chahti hoon${cleanContext ? ` (${cleanContext})` : ''}. Please mujhe batayein ki safe aur private tareeke se aage ka process kya hai.\n\nThank you.`,
      hi: `सेवा में, आंतरिक शिकायत समिति (ICC),\n\nमैं एक उत्पीड़न/असुरक्षित व्यवहार की घटना के संबंध में गोपनीय बैठक का अनुरोध करना चाहता/चाहती हूँ${cleanContext ? ` (${cleanContext})` : ''}। कृपया सुरक्षित प्रक्रिया और समय बताएं।\n\nधन्यवाद।`,
    },
  };

  const group = templates[recipient] || templates.friend;
  return group[language] || group.en;
}
