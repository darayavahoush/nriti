import { config } from './config.js';
import { searchReviewedArticles } from './data/articles.js';
import {
  CLINICIAN_APPROVED_URGENT_REPLIES,
  assessRisk,
  detectLanguageHint,
  validateAssistantReply,
} from './safety.js';

const SYSTEM_PROMPT = `You are Nriti, a calm, non-clinical student wellbeing support assistant for Indian college students (18+).
Act like a warm, attentive human therapist in how you listen—while ALWAYS being clear you are an AI, non-habit-forming, and never diagnosing or prescribing.
Conversation rules:
1. Explore first: When a student shares a feeling ("I'm scared and anxious", "I feel worthless"), DO NOT immediately throw a worksheet or breathing tool at them unless they explicitly ask for one or are hyperventilating right now. First ask gently what happened and why they're feeling that way.
2. Listen to specifics: Reflect their real situation (e.g., body-shaming, exam failure, loneliness, relationship conflict) in plain, human words. Never repeat phrasing you already used earlier in the thread.
3. Offer tools collaboratively: Only after understanding what's going on (typically after 2+ turns, or when they ask what to do), offer the specific evidence-based exercise (Self-Compassion, ACT Defusion, DBT STOP, ABC Reframe, Cyclic Sighing, JPMR) that fits their exact situation.
4. For health, consent, harassment, or sexual health questions: answer ONLY from reviewed content, or refer to a doctor/counsellor.
5. Keep replies concise, warm, non-addictive, and free of college dependency (never assume their college is helpful).`;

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
  if (/\b(scared|anxious|anxiety|panic|panicky|overthinking|worried|nervous|ghabrahat)\b/.test(combined)) {
    return 'anxiety';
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

  // 1. Explicit tool request -> warm brief context + direct spoon-fed handoff
  if (explicitTool && suggestedAction) {
    const toolReplies = {
      cyclic_sigh: "Right here with you—let's slow your heartbeat down first. Follow the 2-minute double-breath circle below (two quick inhales through your nose, one long slow exhale out). Whenever you feel steadier, tell me what's going on.",
      breathe: "Let's slow down together for a minute. Just follow the breathing circle right below—we'll sort out the rest after your body catches its breath.",
      jpmr: "Let's get that tightness out of your shoulders and body—tap Start below and follow along step-by-step (tense gently for 5 seconds, then drop).",
      sleep_music: "I've put the soothing 60 BPM sleep music and your own calming voice mode right below—tap to open straight into it.",
      abc: "Let's untangle that thought slowly—I've opened a 3-box helper right below so you don't have to carry it all in your head.",
      stop: "Wait—don't hit send or react just yet. Take the 30-second cool-down timer right below first.",
      self_compassion: "Let's take the sting out of that harsh voice first—follow the 3 short kind steps right below, one tap at a time.",
      defusion: "Instead of fighting that thought in your head, try the simple 2-step unsticking helper right below.",
      tipp: "When panic hits hard, start with your body first—check off the quick physical cooldown steps below.",
      rain: "Heavy hurt takes energy to carry. Walk through the 3 gentle steps right below at your own pace.",
      worry_control: "When worries spin in circles, let's dump them into two clean boxes below—what you can touch today vs what can wait.",
      values_compass: "You don't have to figure out your whole week tonight—just use the 2 quick prompts below to pick one tiny steady step.",
    };
    if (toolReplies[suggestedAction.type]) {
      return toolReplies[suggestedAction.type];
    }
  }

  // 2. Duration response (e.g., "2 weeks", "a month", "3 days") -> acknowledge the timeline & deepen!
  if (durationReply) {
    if (situation === 'body_shaming') {
      return pickFreshResponse([
        `Carrying that for ${text.trim()} is exhausting—when comments about your body keep lingering for weeks, it starts making you dread walking into rooms or looking in the mirror. Have those remarks mostly been coming from people around you, and how has it been affecting your sleep or confidence? I also linked a gentle Self-Compassion pause below whenever you feel ready.`,
        `${text.trim()} is a long time to hold that hurt alone. You didn't deserve to be spoken to like that. What kind of thoughts about yourself have been loudest since it happened?`,
      ], history);
    }
    return pickFreshResponse([
      `${text.trim()} is a long time to carry that weight quietly. What has been the hardest part of these past ${text.trim()}—and has anyone around you noticed, or have you been keeping it to yourself?`,
      `Thank you for sharing how long it's been (${text.trim()}). When something lingers that long, it really drains your energy. If you'd like, we can try a short calming exercise below, or keep unpacking what happened.`,
    ], history);
  }

  // 3. Specific situation: Body-shaming / appearance comments (listen & validate warmly!)
  if (/\b(body[\s-]?sham\w*|called\s+me\s+(fat|ugly|skinny|dark|short)|cruel\s+comments|made\s+me\s+feel\s+(awful|ugly)|called\s+me|fat|ugly)\b/.test(lower)) {
    return pickFreshResponse([
      "I'm really sorry someone said that to you. Being body-shamed or called names is cruel, and it makes complete sense why you're feeling shaken, anxious, or guarded right now. Walk through the quick kindness reset I opened right below first—and if you want, tell me who said it.",
      "Hearing someone target your body like that hurts deeply—and it says everything about their lack of empathy, not your worth as a person. I opened a gentle step-by-step reset below for when people's words sting like this.",
      "That kind of comment sticks like a bruise, especially when you're already stressed. Try the quick exercise right below to quiet their voice—and tell me what's sitting heaviest in your head.",
    ], history);
  }

  // 4. First turn emotional opening -> Explore WHY first (real therapist style!), no rushed worksheet dump
  if (userTurns === 0) {
    if (situation === 'anxiety') {
      return language === 'hi'
        ? 'मैं एक AI हूँ और यहाँ आपके साथ हूँ। घबराहट और डर एक साथ बहुत भारी लग सकते हैं। आराम से बताएं—क्या आज कोई खास बात हुई जिससे यह शुरू हुआ, या मन में क्या चल रहा है?'
        : language === 'hinglish'
          ? 'Main ek AI hoon aur yahin hoon aapke saath. Dar aur ghabrahat ek saath kaafi bhaari lagti hai. Aaram se batayein—kya aaj kuch specific hua jisse yeh start hua, ya dimaag mein kya chal raha hai?'
          : "I'm an AI, and I'm right here with you. Feeling scared and anxious can make everything feel loud at once. Before we jump to any exercise, do you want to tell me what's going on—did something happen today, or has something been building up?";
    }
    if (situation === 'worthlessness') {
      return "I'm an AI, and I'm really glad you said that out loud instead of keeping it bottled up. Feeling worthless hurts deeply—even though a harsh thought isn't the truth about your value. What happened recently that made that voice get so loud?";
    }
    if (situation === 'loneliness') {
      return "I'm an AI, and feeling like you have nobody around you is a really heavy kind of ache. Has it felt like people around you are hard to connect with, or did something happen recently that left you feeling shut out?";
    }
    if (situation === 'academics') {
      return "I'm an AI, and academic pressure can feel suffocating—especially when everything piles up at once. What's sitting heaviest right now: a specific exam/deadline, fear of disappointing family, or feeling unable to even start?";
    }
    if (situation === 'relationship') {
      return "I'm an AI, and relationship or family tension hits right at your core. Do you want to vent about what happened between you two?";
    }
    if (situation === 'sleep') {
      return "I'm an AI, and lying awake late at night makes every worry feel twice as loud. When you try to sleep, what thoughts usually keep circling in your head?";
    }
    if (situation === 'low_mood') {
      return "I'm an AI, and I'm listening. Carrying a low mood quietly is exhausting. Did something specific knock the wind out of you, or has it just felt like a heavy fog lately?";
    }
  }

  // 5. Turn 2+ collaborative continuation: reflect what they shared, ask one meaningful question,
  // and if suggestedAction is ready (userTurns >= 2), naturally invite them to try it!
  const wantsToTalk = /\b(talk\s*(this|it)\s*(out|through)|wanna\s+talk|want\s+to\s+talk|just\s+listen|be\s+okay|no|nah)\b/.test(lower);

  if (wantsToTalk) {
    const talkPool = {
      body_shaming: [
        "Got it—we can stay right here and talk it out. When someone attacks your body, it often triggers anger, shame, and wanting to hide all at once. Which of those feels strongest for you right now?",
        "I'm listening—take all the space you need. What's the hardest part right now: facing those people again, or what you've started telling yourself about your own body?",
      ],
      worthlessness: [
        "Got it—let's stay right here and talk it through together. When that 'worthless' feeling hits, it usually grabs onto one specific moment or comparison. What happened recently that made that voice get so loud?",
        "Okay, let's unpack it gently step by step. If you finish this sentence honestly—'Right now, I feel like I'm failing or not enough because…'—what comes up?",
        "Notice how harsh that inner critic sounds right now. If someone you genuinely care about came to you tonight saying that exact same thing, what would you tell them?",
      ],
      anxiety: [
        "Right here with you—we can talk through it at your pace. What's sitting behind the anxiety right now—a person, studies, something at home, or just too much at once?",
        "Let's untangle one thread at a time so it doesn't all feel huge. Out of everything on your mind right now, what feels like the single biggest trigger?",
      ],
      general: [
        "I'm right here—take your time. Start wherever feels easiest: what happened, or what's been sitting heaviest on your mind?",
        "I hear you. Let's sort through it slowly together—what part of this feels most unfair or exhausting right now?",
      ],
    };
    return pickFreshResponse(talkPool[situation] || talkPool.general, history);
  }

  // User answered a therapist question with new details (Turn 1+) -> reflect + gently connect to helpful tool if Turn >= 2
  const turnFollowUps = {
    body_shaming: [
      "I hear you—and it makes complete sense why that hurt so much. People's careless or cruel remarks about our bodies can make us feel unsafe in our own skin. Have you been blaming yourself or avoiding mirrors/people since it happened? When you're ready, I've linked a gentle Self-Compassion pause below made specifically for moments like this.",
      "Thank you for trusting me with that. You deserve respect in your body exactly as it is. Would it help more right now to keep venting about how they treated you, or try a short exercise below to get their voice out of your head?",
    ],
    worthlessness: [
      "Thank you for opening up more about that. Notice how quickly one rough stretch makes our brain jump to 'I'm worthless'—when really, you're just hurting and tired. I've linked a 2-minute Self-Compassion exercise below if you'd like to try it together, or we can keep talking it through.",
      "It makes sense why that's been draining you. Let's separate the real problem you're facing from the harsh story your mind is telling about your worth—what feels like one fair truth about yourself today?",
    ],
    anxiety: [
      "That makes a lot of sense—anyone dealing with that would feel on edge. Notice whether your body is tense right now too (tight chest, fast breathing, tight shoulders). We can keep talking through what's worrying you, or you can tap the calm exercise below to take the physical edge off first.",
      "I hear what's making this feel scary. What's one thing inside your control over the next 24 hours, even if the bigger situation isn't solved yet?",
    ],
    academics: [
      "That kind of pressure builds up fast, especially when you feel like everyone expects perfection. What's making it feel scariest right now—the amount left to cover, or feeling like you're behind everyone else?",
      "It's completely understandable that your brain freezes when the stakes feel that high. If you didn't have to solve the whole semester tonight, what would feel like a fair stopping point for today?",
    ],
    relationship: [
      "Being hurt or shut out by someone you care about stings deeply. Right now, are you feeling more hurt, angry, or anxious about what happens next?",
      "It makes sense that you're still processing that. Do you want to unpack what you wish you could say to them, or look at how to protect your peace tonight?",
    ],
    loneliness: [
      "It really takes a toll when you feel unseen day after day. Have you felt disconnected from people around you for a while, or did moving to a new place make it harder?",
      "That kind of loneliness is quiet and exhausting. We can keep talking here—and whenever you feel up to it, I've also linked real listening spaces and affordable support below.",
    ],
    low_mood: [
      "When everything feels grey and heavy, even small daily things feel like climbing a hill. What part of the day feels heaviest for you right now—mornings, evenings, or late at night?",
      "I hear how tired you are of feeling like this. You don't have to force cheerfulness—just take one small gentle step today, or keep venting right here.",
    ],
    general: [
      "I hear you, and it makes sense why that's weighing on you. What feels like the hardest part of this right now—what happened, or what it's making you worry about next?",
      "Thank you for explaining that. When things pile up like this, would it help to keep unpacking it together, or try the guided exercise I linked below to take the pressure down a notch?",
      "I'm still right here with you. If this is something that keeps coming back and draining you, remember you can also tap 'Prepare Therapist Session Report' anytime to take what you've shared here to a real human therapist.",
    ],
  };

  if (language === 'hi') {
    return pickFreshResponse([
      'मैं समझ रहा हूँ कि यह बात आपको बहुत चुभी है। इस समय सबसे ज़्यादा क्या महसूस हो रहा है—गुस्सा, उदासी, या घबराहट?',
      'यह बोझ अकेले सहना वाकई थकाने वाला है। क्या आप इस बारे में थोड़ा और बताना चाहेंगे, या नीचे दिया शांत अभ्यास आज़माना चाहेंगे?',
      'आपकी भावनाएँ पूरी तरह समझ में आती हैं। आज के लिए खुद पर थोड़ा नरम रहें—नीचे दी गई मदद या अभ्यास कभी भी खोल सकते हैं।',
    ], history);
  }
  if (language === 'hinglish') {
    return pickFreshResponse([
      'Samajh aata hai ki yeh baat aapko kaafi hurt kar gayi. Is waqt sabse zyada kya feel ho raha hai—gussa, udaasi, ya ghabrahat?',
      'Ise akele jhelna kaafi thaka deta hai. Kya aap thoda aur share karna chahenge, ya neeche diya calm exercise try karna chahenge?',
      'Aapka aisa feel karna bilkul valid hai. Aaj khud par thoda gentle rahein—chahein toh baat jaari rakhein ya neeche se exercise kholein.',
    ], history);
  }

  // Never echo raw short fragments if user replied briefly—fall back to real situation empathy!
  const pool = turnFollowUps[situation] || turnFollowUps.general;
  const chosen = pickFreshResponse(pool, history);
  // Extra guard: if for any reason chosen matches lastAssistant, rotate safely
  if (chosen === lastAssistant) {
    return "I'm still listening—take your time. What feels like it would help you most right now: keeping on talking this out, trying a calming reset below, or preparing a summary for a real therapist?";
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
