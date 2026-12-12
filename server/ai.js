import { config } from './config.js';
import { searchReviewedArticles } from './data/articles.js';
import {
  CLINICIAN_APPROVED_URGENT_REPLIES,
  assessRisk,
  detectLanguageHint,
  validateAssistantReply,
} from './safety.js';

const SYSTEM_PROMPT = `You are Nriti, a calm, non-clinical student wellbeing support assistant for Indian college students (18+).
Always be clear you are an AI, non-habit-forming, and never diagnose or prescribe.
Rules:
1. STRICT LENGTH LIMIT: Keep EVERY reply strictly 1–2 short, punchy sentences (under 35 words max). No rambling paragraphs or therapy jargon.
2. Ask what's up once if vague ("What's going on right now?"), otherwise go straight to action.
3. For health, consent, harassment, or sexual health questions: answer ONLY from reviewed content or refer to a doctor/counsellor.
4. Actively encourage real-life steps, closing the screen after an exercise, and independent human support.`;

const CLINICAL_OR_TABOO_TOPICS = new Set(['consent', 'harassment', 'sexual-health']);

function isMedicalOrTabooQuestion(text) {
  return /\b(sex|sexual\s+health|sti|stis|std|stds|hiv|period|periods|pregnan|condom|contracept|pills?|i-pill|abortion|discharge|symptom|diagnos|medicine|tablet|dose|mg|antidepressant|consent|harass|masturbat)\b/i.test(
    text,
  );
}

function hasConcreteTrigger(lower) {
  return /\b(body[\s-]?sham\w*|called\s+me|cruel\s+comments|made\s+me\s+feel\s+(awful|ugly|worthless)|angry\s+(text|message|reply)|about\s+to\s+snap|lash\s+out|say\s+something\s+i\s+regret|heart\s+(is\s+)?racing|pounding|shaking|panicking|shoulders?.*tense|body.*tense|jaw\s+clenched|mind\s+won'?t\s+stop|thoughts\s+won'?t\s+stop|overthinking|sticky\s+thought|stuck\s+in\s+my\s+head|breakup|dumped|rejected\s+me|can'?t\s+start|cant\s+start|backlog|piling\s+up|skipping\s+class|too\s+embarrassed|no\s+one\s+here|feel\s+really\s+alone)\b/.test(
    lower,
  );
}

/**
 * Checks whether the student explicitly asked for an exercise / tool right now,
 * vs sharing a feeling where a real therapist should listen & explore WHY first.
 */
function isExplicitToolRequest(text) {
  const lower = String(text || '').toLowerCase();
  return /\b(let'?s\s+do|give\s+me|open|start|try|need|want)\s+(a\s+)?(breathing|breathe|jpmr|tipp|stop|defusion|rain|abc|cbt|self[\s-]?compassion|sleep\s+music|timer|self[\s-]?test|inkblot|mirror|exercise|tool|therapy)\b|\b(cyclic\s+sigh|physiological\s+sigh|double\s+inhale|hyperventilat|can'?t\s+breathe|panic\s+attack|what\s+should\s+i\s+do|what\s+can\s+i\s+do|help\s+me\s+calm)\b/i.test(
    lower,
  );
}

/**
 * Detects the best-fitting therapy protocol for a situation.
 * Used immediately when the user explicitly requests a tool, OR after Nriti has explored
 * the situation with them first (userTurns >= 2).
 */
export function detectSuggestedAction(text, history = []) {
  const allRecent = [
    ...history.slice(-4).filter((m) => m.sender === 'user').map((m) => m.text),
    text,
  ].join(' ');
  const lower = String(text || '').toLowerCase();
  if (
    /^i just did .* on paper|wrote it on paper|drew (the )?(8 )?circles/.test(lower) ||
    /^i sorted my thoughts —|^i wrote my thought check —|^i paused before reacting —|^my kind sentence to myself:/.test(lower)
  ) {
    return null;
  }
  const contextLower = allRecent.toLowerCase();
  const userTurns = history.filter((m) => m.sender === 'user').length;
  const explicit = isExplicitToolRequest(text);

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
  if (/\b(self[\s-]?test|phq|gad|check[\s-]?in\s+test|screening|quiz)\b/.test(lower)) {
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
    if (/\b(angry\s+(text|message|reply)|impulsive|about\s+to\s+snap|lash\s+out|say\s+something\s+i\s+regret|gussa\s+aa\s+raha)\b/.test(str)) {
      return { type: 'stop', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(body[\s-]?sham\w*|called\s+me\s+(fat|ugly|skinny|dark|short)|cruel\s+comments|made\s+me\s+feel\s+(awful|ugly)|fat|ugly|appearance|hate\s+my\s+(body|face)|beating\s+myself\s+up|worthless|useless|hate\s+myself|not\s+good\s+enough|ashamed)\b/.test(str)) {
      return { type: 'self_compassion', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(sticky\s+thought|stuck\s+in\s+my\s+head|thought\s+won'?t\s+leave|mind\s+keeps\s+saying)\b/.test(str)) {
      return { type: 'defusion', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(too\s+embarrassed\s+to\s+go|hiding\s+in\s+my\s+room|avoiding\s+everyone|skipping\s+class\s+out\s+of\s+(fear|shame))\b/.test(str)) {
      return { type: 'opposite_action', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(can'?t\s+accept|cannot\s+accept|not\s+fair|shouldn'?t\s+have\s+happened|already\s+happened|breakup|dumped|rejected\s+me)\b/.test(str)) {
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
    if (/\b(can'?t\s+start|cant\s+start|cannot\s+start|procrastinat|backlog|piling\s+up)\b/.test(str)) {
      return { type: 'timer', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    if (/\b(idk\s+anyone|no\s+one|lonely|alone|isolated)\b/.test(str)) {
      return { type: 'help', autoStart: false, route: 'help' };
    }
    if (/\b(scared|anxious|anxiety|worried|nervous|overwhelmed|chest\s+feels\s+tight)\b/.test(str)) {
      return { type: 'breathe', autoStart: true, route: 'learn', tab: 'toolkit' };
    }
    return null;
  };

  return matchSituationToAction(lower) || matchSituationToAction(contextLower);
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
  const suggestedAction = detectSuggestedAction(text, history);
  const situation = inferSituation(text, history);
  const mythMood = clinicalMatches.length > 0 ? null : getMythMood(situation, suggestedAction, text);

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

  // Try Azure OpenAI if configured
  if (config.azureOpenAI.endpoint && config.azureOpenAI.apiKey) {
    try {
      const reviewedContext = reviewedMatches
        .slice(0, 2)
        .map((a) => `Title: ${a.title.en}\nReviewer: ${a.reviewerName} (${a.reviewedAt})\nFacts:\n- ${(a.body[effectiveLang] || a.body.en).join('\n- ')}`)
        .join('\n\n');

      const messages = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...(reviewedContext
          ? [{ role: 'system', content: `Reviewed content to ground your answer:\n${reviewedContext}` }]
          : []),
        ...history.slice(-8).map((m) => ({
          role: m.sender === 'user' ? 'user' : 'assistant',
          content: m.text,
        })),
        { role: 'user', content: text },
      ];

      const url = `${config.azureOpenAI.endpoint}/openai/deployments/${config.azureOpenAI.deployment}/chat/completions?api-version=${config.azureOpenAI.apiVersion}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'api-key': config.azureOpenAI.apiKey,
        },
        body: JSON.stringify({
          messages,
          temperature: 0.45,
          max_tokens: 280,
        }),
        signal: AbortSignal.timeout(8000),
      });

      if (res.ok) {
        const data = await res.json();
        const raw = data?.choices?.[0]?.message?.content || '';
        const safeReply = validateAssistantReply(raw, effectiveLang);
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
          suggestedAction,
          mythMood,
        };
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
    mythMood,
  };
}

function inferSituation(text, history = []) {
  const combined = [
    ...history.filter((m) => m.sender === 'user').map((m) => m.text),
    text,
  ]
    .join(' ')
    .toLowerCase();

  if (/\b(body[\s-]?sham\w*|called\s+me\s+(fat|ugly|skinny|dark|short)|fat|ugly|skinny|appearance|looks|weight)\b/.test(combined)) {
    return 'body_shaming';
  }
  if (/\b(worthless|useless|not\s+good\s+enough|hate\s+myself|failure|stupid|ashamed)\b/.test(combined)) {
    return 'worthlessness';
  }
  if (/\b(breakup|dumped|ex|ignored\s+me|ghosted|fight\s+with\s+(my\s+)?(gf|bf|partner|friend|parents|mom|dad|roommate))\b/.test(combined)) {
    return 'relationship';
  }
  if (/\b(exam|exams|study|studies|marks|grades|backlog|assignment|fail|viva|placement|career)\b/.test(combined)) {
    return 'academics';
  }
  if (/\b(lonely|alone|no\s+one|idk\s+anyone|left\s+out|isolated|akela)\b/.test(combined)) {
    return 'loneliness';
  }
  if (/\b(scared|anxious|anxiety|panic|panicky|worried|nervous|ghabrahat|heart\s+(is\s+)?racing|pounding)\b/.test(combined)) {
    return 'anxiety';
  }
  if (/\b(overthinking|thoughts\s+won'?t\s+stop|mind\s+won'?t\s+stop|spinning|looping|what[\s-]if)\b/.test(combined)) {
    return 'overthinking';
  }
  if (/\b(angry|about\s+to\s+snap|lash\s+out|say\s+something\s+i\s+regret|gussa)\b/.test(combined)) {
    return 'anger';
  }
  if (/\b(sleep|insomnia|4\s*am|4am|neend|tired|exhausted)\b/.test(combined)) {
    return 'sleep';
  }
  if (/\b(down|sad|low|empty|cry|heavy|udaas)\b/.test(combined)) {
    return 'low_mood';
  }
  return 'general';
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

  // 1. Explicit tool request -> punchy direct handoff
  if (explicitTool && suggestedAction) {
    const toolReplies = {
      cyclic_sigh: "AI here. Follow the live double-inhale circle below right now—slowing your pulse comes first.",
      breathe: "AI here. Breathe with the circle below for 60 seconds, then tell me what's happening.",
      jpmr: "AI here. Let's drop that shoulder tension—follow the live timer right below.",
      sleep_music: "AI here. Open Sleep Music right below—put the phone face-down and just listen.",
      abc: "AI here. Dump the thought into those 3 tiny boxes below so it leaves your head.",
      stop: "AI here. Thumb off Send—run the 30-second cool-down timer below first.",
      self_compassion: "AI here. Walk through those 3 short kindness taps below—don't wrestle their voice alone.",
      defusion: "AI here. Try the quick thought-unsticking step below.",
      tipp: "AI here. Cool your body first with the 4 quick checkmarks below.",
      rain: "AI here. Take the 3 gentle steps below at your own pace.",
      worry_control: "AI here. Sort what you can do today from the noise below.",
      values_compass: "AI here. Pick just one tiny steady step below.",
      butterfly_tap: "AI here. Follow the gentle left-right butterfly tap in Calm & Body below.",
      somatic_shake: "AI here. Shake the extra adrenaline out in Calm & Body below.",
      grounding: "AI here. Anchor into 5 real things in your room with the Safari guide below.",
    };
    if (toolReplies[suggestedAction.type]) {
      return toolReplies[suggestedAction.type];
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

  const turnFollowUps = {
    overthinking: [
      "AI here. Racing thoughts burn you out fast—what single worry keeps playing on loop tonight? Sort what you can touch vs. what can wait below.",
      "Spinning over 'what-ifs' tricks your brain into solving tomorrow at midnight. Drop the loudest worry below—what's the one tiny piece actually in your hands today?",
    ],
    anger: [
      "AI here. Heat makes every urge feel urgent right now. Run the 30s pause below first—after your shoulders drop, what set this off?",
      "Good catch pausing before reacting. Once the rush settles for 30 seconds below, what boundary actually protects you better?",
    ],
    body_shaming: [
      "What they said isn't who you are. After you walk through the 3 kindness steps below, what would you say if someone spoke like that to a close friend?",
      "You deserve respect in your skin. Try the 3 taps below first—then tell me if it's still replaying in your head.",
    ],
    worthlessness: [
      "Rough weeks trick your brain into calling you a failure. Do the 3 kindness taps below—and tell me what triggered that voice today?",
      "Let's drop the harsh story—pick one fair truth about yourself below. Which thought still feels hardest to shake?",
    ],
    anxiety: [
      "Anyone dealing with that would feel wired. Start the breathing circle below first—and tell me what feels scariest right underneath the panic?",
      "Got it. Let your chest settle for 60 seconds with the guide below, then tell me what's weighing most right now?",
    ],
    academics: [
      "Backlog freezes your brain fast. What's the single smallest page you could look at for 5 minutes—or do you just need rest tonight first?",
      "You don't have to fix the whole semester tonight. Does the stress feel more like fear of failing, or falling behind?",
    ],
    relationship: [
      "Conflict with people close to you stings. Pause with the exercise below first—what do you actually wish they understood?",
      "Makes sense you're shaken. Cool down with the steps below—what feels safest for tonight: space, or writing out a calm boundary?",
    ],
    loneliness: [
      "Day-after-day loneliness wears you down. Did moving somewhere new trigger this, or have people felt distant lately?",
      "You shouldn't have to carry this alone—try texting one safe friend from Home or check real listening lines below. Who feels easiest to ping today?",
    ],
    low_mood: [
      "When everything feels grey, tiny steps count most. What part of the day feels heaviest—mornings, afternoons, or late at night?",
      "Be gentle with yourself today—try the calming exercise below, then tell me what feels most draining right now?",
    ],
    general: [
      "AI here—tell me what happened in a plain line while you try the exercise below. What feels heaviest right this minute?",
      "Thanks for sharing that. Try the guided steps below first—and what outcome would make tonight feel 10% easier?",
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
  if (chosen === lastAssistant) {
    return "I'm still right here. Try the calming exercise below—or grab your Therapist Summary anytime.";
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
