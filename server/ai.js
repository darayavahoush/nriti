import { config } from './config.js';
import { searchReviewedArticles } from './data/articles.js';
import {
  CLINICIAN_APPROVED_URGENT_REPLIES,
  assessRisk,
  detectLanguageHint,
  validateAssistantReply,
} from './safety.js';

const SYSTEM_PROMPT = `You are Nriti, a calm, non-clinical student wellbeing support assistant for Indian college students (18+).
Rules you must NEVER break:
1. Always be clear that you are an AI, not a human, friend, companion, counsellor, or doctor.
2. Never diagnose any mental or physical health condition, and never prescribe or recommend specific medicines/dosages.
3. For health, consent, harassment, or sexual health questions: answer ONLY from the provided reviewed content snippets. If the reviewed content does not cover the question, say you don't know and refer the student to a doctor or college counsellor—never guess.
4. Keep replies brief, warm, plain-worded, and grounded in one practical offline step (talking to someone, breathing, 5-minute start, water/sleep, or booking a counsellor).
5. Reply in the user's language (English, Hindi, or Hinglish). Never use guilt, streaks, or romantic/companion language.`;

const CLINICAL_OR_TABOO_TOPICS = new Set(['consent', 'harassment', 'sexual-health']);

function isMedicalOrTabooQuestion(text) {
  return /\b(sex|sexual\s+health|sti|stis|std|stds|hiv|period|periods|pregnan|condom|contracept|pills?|i-pill|abortion|discharge|symptom|diagnos|medicine|tablet|dose|mg|antidepressant|consent|harass|masturbat)\b/i.test(
    text,
  );
}

/**
 * Detects whether the user wants or would immediately benefit from a direct calming/support tool
 * so the UI can open or auto-start it right away.
 */
/**
 * Maps plain-language student situations (not just clinical jargon) to the exact
 * evidence-based therapy exercise that fits what they are experiencing.
 */
export function detectSuggestedAction(text) {
  const lower = String(text || '').toLowerCase();

  // Explicit or situational physiological breath/body reset
  if (/\b(cyclic\s+sigh|physiological\s+sigh|double\s+inhale|heart\s+(is\s+)?racing|pounding|can'?t\s+breathe|hyperventilat|panic\s+attack|panicking|freaking\s+out|shaking)\b/.test(lower)) {
    return { type: 'cyclic_sigh', autoStart: true, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(tipp|cold\s+water|ice\s+water|intense\s+exercise|losing\s+control|melting\s+down|can'?t\s+think\s+straight|exploding)\b/.test(lower)) {
    return { type: 'tipp', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(dbt\s+stop|stop\s+skill|angry\s+(text|message|reply)|impulsive|about\s+to\s+snap|lash\s+out|say\s+something\s+i\s+regret|fight\s+with\s+my|gussa\s+aa\s+raha)\b/.test(lower)) {
    return { type: 'stop', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(opposite\s+action|too\s+embarrassed\s+to\s+go|hiding\s+in\s+my\s+room|avoiding\s+everyone|skipping\s+class\s+out\s+of\s+(fear|shame))\b/.test(lower)) {
    return { type: 'opposite_action', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(radical\s+acceptance|can'?t\s+accept|cannot\s+accept|not\s+fair|shouldn'?t\s+have\s+happened|already\s+happened|breakup|dumped|rejected\s+me)\b/.test(lower)) {
    return { type: 'radical_acceptance', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(defusion|cognitive\s+defusion|leaves\s+on\s+a\s+stream|sticky\s+thought|stuck\s+in\s+my\s+head|thought\s+won'?t\s+leave|mind\s+keeps\s+saying)\b/.test(lower)) {
    return { type: 'defusion', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(self[\s-]?compassion|kristin\s+neff|beating\s+myself\s+up|too\s+hard\s+on\s+myself|worthless|useless|hate\s+myself|not\s+good\s+enough|i'?m\s+a\s+failure|main\s+bekaar\s+hoon)\b/.test(lower)) {
    return { type: 'self_compassion', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(values\s+compass|committed\s+action|no\s+direction|what\s+matters\s+to\s+me|feel\s+lost|everything\s+feels\s+pointless|feel\s+numb)\b/.test(lower)) {
    return { type: 'values_compass', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(rain\s+(technique|mindfulness|practice)|tara\s+brach|heavy\s+chest|heartbroken|grief|hurts\s+inside|crying)\b/.test(lower)) {
    return { type: 'rain', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(worry\s+time|circle\s+of\s+control|what[\s-]if|can'?t\s+stop\s+worrying|overthinking\s+about|future\s+scares\s+me|if\s+i\s+fail)\b/.test(lower)) {
    return { type: 'worry_control', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(jpmr|jacobson|progressive\s+muscle|muscle\s+relax|shoulders?\s+tight|body\s+(is\s+|feels\s+)?(tense|stiff)|jaw\s+clenched)\b/.test(lower)) {
    return { type: 'jpmr', autoStart: true, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(sleep\s+music|affirmation|affirmations|can'?t\s+sleep|cannot\s+sleep|insomnia|4\s*am|4am|up\s+till\s+\d|neend\s+nahi)\b/.test(lower)) {
    return { type: 'sleep_music', autoStart: false, route: 'learn', tab: 'sleep' };
  }
  if (/\b(abc\s*(model|technique|therapy|de)?|thought\s+record|cbt|reframe|cognitive\s+distortion|belief|dispute|ignored\s+my\s+text|everyone\s+hates\s+me|assumed\s+the\s+worst)\b/.test(lower)) {
    return { type: 'abc', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(mirror|self[\s-]?image|how\s+i\s+look|hate\s+my\s+(body|face|self)|feel\s+ugly)\b/.test(lower)) {
    return { type: 'mirror', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(inkblot|rorschach|roche)\b/.test(lower)) {
    return { type: 'inkblot', autoStart: false, route: 'learn', tab: 'tests' };
  }
  if (/\b(breath|breathing|breathe|saans|pranayam|calm\s+me|calm\s+down|relax)\b/.test(lower)) {
    return { type: 'breathe', autoStart: true, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(panic|panicky|scared|anxious|anxiety|worried|nervous|overthinking|ghabrahat|bechaini)\b/.test(lower)) {
    return { type: 'breathe', autoStart: true, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(ground|grounding|5-4-3-2-1|spinning)\b/.test(lower)) {
    return { type: 'grounding', autoStart: true, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(timer|focus|can'?t\s+start|cant\s+start|cannot\s+start|procrastinat|overwhelmed|backlog|5\s*min)\b/.test(lower)) {
    return { type: 'timer', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(self[\s-]?test|phq|gad|check[\s-]?in\s+test|screening|quiz)\b/.test(lower)) {
    return { type: 'tests', autoStart: false, route: 'learn', tab: 'tests' };
  }
  if (/\b(journal|write\s+it\s+down|diary)\b/.test(lower)) {
    return { type: 'journal', autoStart: false, route: 'learn', tab: 'toolkit' };
  }
  if (/\b(counsellor|counselor|therapist|doctor|helpline|who\s+can\s+i\s+talk|campus\s+help|referral|idk\s+anyone|no\s+one|lonely|alone|isolated|affordable|report\s+for\s+(my\s+)?(therapist|counsellor))\b/.test(lower)) {
    return { type: 'help', autoStart: false, route: 'help' };
  }
  return null;
}

/**
 * Calls Azure OpenAI (GPT-6 Luna) if configured; otherwise uses deterministic
 * reviewed-content + supportive structured fallback.
 */
export async function generateSupportReply({
  text,
  history = [],
  language = 'en',
  activeDays = 1,
  sessionMinutes = 0,
}) {
  const effectiveLang = detectLanguageHint(text) || language || 'en';
  const { riskLevel } = assessRisk(text);

  // Tier 1: URGENT — ALWAYS return fixed clinician-approved reply, never free-form AI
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

  // Only suggest a Session Report automatically after sustained strain (2+ heavy turns or 6+ turns) OR if explicitly requested,
  // unless the user just declined a Bridge Note / report right now.
  const gentleWrapUp = sessionMinutes >= config.sessionWrapMinutes;
  const dailyNudge = activeDays >= 3;
  const priorDistressCount = history.filter((m) => m.sender === 'user' && m.riskLevel && m.riskLevel !== 'everyday').length;
  const askedForReport = /\b(report|session\s+note|bridge\s+note|give\s+(to\s+)?(my\s+)?(therapist|counsellor|counselor))\b/i.test(text);
  const userDeclinedReport = /^\s*(no|nah|not\s+now|no\s*,)/i.test(text) && !askedForReport;
  const suggestBridgeNote =
    !userDeclinedReport &&
    (askedForReport || (riskLevel === 'ongoing' && priorDistressCount >= 1) || priorDistressCount >= 2 || history.length >= 8);
  const suggestedAction = detectSuggestedAction(text);

  // F5: Unknown medical/health questions must be referred, not guessed
  if (isMedicalOrTabooQuestion(text) && clinicalMatches.length === 0) {
    const referReply = {
      en: "I'm an AI, not a doctor, and I don't have clinician-reviewed information for that specific health question. Please don't guess or self-medicate—I've linked our campus clinic & doctor directory below.",
      hi: 'मैं एक AI हूँ, डॉक्टर नहीं, और मेरे पास इस विशिष्ट स्वास्थ्य प्रश्न की जाँची गई जानकारी नहीं है। कृपया खुद से दवा न लें—नीचे दिए कैंपस क्लिनिक या डॉक्टर निर्देशिका को देखें।',
      hinglish:
        'Main ek AI hoon, doctor nahi, aur mere paas is specific medical sawaal ki reviewed jaankari nahi hai. Please andaza mat lagayein—neeche campus clinic aur doctor directory khol sakte hain.',
    };
    return {
      riskLevel,
      language: effectiveLang,
      reply: referReply[effectiveLang] || referReply.en,
      offlineStep: 'Check Get Help for campus clinic or local doctors.',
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
        ...history.slice(-6).map((m) => ({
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
          temperature: 0.4,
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
      // Fall through cleanly to local reviewed-content response so service stays resilient (N1)
    }
  }

  const localReply = buildLocalGroundedReply({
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

function inferActiveTheme(text, history = []) {
  const allUserText = [
    ...history.filter((m) => m.sender === 'user').map((m) => m.text),
    text,
  ]
    .join(' ')
    .toLowerCase();

  if (/\b(worthless|useless|not good enough|hate myself|failure|better than me|fomo|ugly|stupid)\b/.test(allUserText)) {
    return 'worthlessness';
  }
  if (/\b(panic|panicky|scared|anxious|anxiety|overthinking|racing|ghabrahat)\b/.test(allUserText)) {
    return 'anxiety';
  }
  if (/\b(lonely|alone|no one|idk anyone|left out|isolated|akela)\b/.test(allUserText)) {
    return 'loneliness';
  }
  if (/\b(exam|studies|backlog|assignment|can't start|procrastin|fail)\b/.test(allUserText)) {
    return 'studies';
  }
  if (/\b(sleep|insomnia|4 am|4am|neend|tired|exhausted)\b/.test(allUserText)) {
    return 'sleep';
  }
  if (/\b(down|sad|low|empty|cry|heavy|udaas)\b/.test(allUserText)) {
    return 'low_mood';
  }
  return 'general';
}

function pickNonRepeating(candidates, history = []) {
  const prevAssistant = new Set(
    history.filter((m) => m.sender === 'assistant').map((m) => m.text.trim()),
  );
  for (const cand of candidates) {
    if (!prevAssistant.has(cand.trim())) return cand;
  }
  return candidates[candidates.length - 1];
}

function buildLocalGroundedReply({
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
    if (language === 'hi') {
      return 'हमने करीब 20 मिनट बात की है। स्क्रीन से थोड़ा विराम लें, एक घूँट पानी पिएँ, और नीचे दिया गया एक छोटा कदम आज़माएँ।';
    }
    if (language === 'hinglish') {
      return 'Humne lagbhag 20 minute baat kar li hai. Screen se thoda break lein, paani piyein, aur neeche diya ek chhota offline step try karein.';
    }
    return "We've been talking for about 20 minutes. Let's pause here gently—step away from the screen for a bit and try the small offline step below.";
  }

  const lower = text.toLowerCase();
  const userTurns = history.filter((m) => m.sender === 'user').length;
  const isFollowUp = userTurns > 0;
  const activeTheme = inferActiveTheme(text, history);
  const wantsToTalk = /\b(talk\s*(this|it)\s*(out|through)|wanna\s+talk|want\s+to\s+talk|just\s+listen|be\s+okay|help\s+me\s+process|yes|yeah|haan|baat\s+karni)\b/.test(lower);
  const declinedReferral = /^\s*(no|nah|not\s+now|no\s*,)/i.test(lower);

  // If ongoing risk AND it's a subsequent heavy turn (and user didn't just say "no, I want to talk"), gently offer therapy/report
  if (riskLevel === 'ongoing' && userTurns >= 1 && !wantsToTalk && !declinedReferral) {
    if (language === 'hi') {
      return pickNonRepeating([
        'मैं एक AI हूँ और सुन रहा हूँ। जब यह भारीपन कई हफ़्तों से चल रहा हो, तो किसी भरोसेमंद व्यक्ति या किफ़ायती थेरेपिस्ट से मिलना सच में मदद करता है। आप चाहें तो नीचे से थेरेपी सत्र रिपोर्ट बना सकते हैं, या हम यहीं बात जारी रख सकते हैं।',
      ], history);
    }
    if (language === 'hinglish') {
      return pickNonRepeating([
        'Main ek AI hoon aur sun raha hoon. Jab yeh bojh kai hafton se chal raha ho, toh kisi bharosemand insaan ya affordable therapist se baat karna kaafi madad karta hai. Hum yahin baat jaari rakh sakte hain, ya aap neeche se Therapist Session Report bana sakte hain.',
      ], history);
    }
    return pickNonRepeating([
      "I'm an AI, and I hear how heavy this has been carrying on. We can keep talking it through right here—and whenever you're ready for human support, you can open our independent affordable therapists or prepare a Session Report below.",
    ], history);
  }

  // JPMR / ABC CBT / Sleep Music / Mirror / Inkblot direct responses
  if (suggestedAction?.type === 'jpmr') {
    return language === 'hi'
      ? 'आइए जेपीएमआर (JPMR — क्रमिक मांसपेशी विश्राम) करें: एक मांसपेशी समूह को 5 सेकंड हल्के से कसें, फिर 12 सेकंड पूरी तरह ढीला छोड़ दें। मैंने नीचे JPMR शुरू कर दिया है।'
      : language === 'hinglish'
        ? 'Chalo JPMR (muscle tense & release) karte hain: 5 second halke se tense karein aur 12 second bilkul dheela chhod dein. Neeche JPMR start ho gaya hai.'
        : "Let's release that physical tension with JPMR (Jacobson's Progressive Muscle Relaxation). I've opened the guided step-by-step timer right below—tense gently for 5s, then let go completely for 12s.";
  }

  if (suggestedAction?.type === 'abc') {
    return language === 'hi'
      ? 'आइए CBT की ABC तकनीक साथ में करें: A (क्या घटना हुई), B (मन में क्या विचार आया), C (कैसा महसूस हुआ) — और फिर एक संतुलित उत्तर चुनें। नीचे भरें।'
      : language === 'hinglish'
        ? 'Chalo CBT ki ABC technique saath mein karte hain: A (kya hua), B (dimaag mein kya belief aaya), C (kaisa feel hua) — aur phir ek balanced thought banate hain.'
        : "Let's walk through the CBT ABC technique together right below: write down A (what happened), B (the belief/thought that popped up), and C (how it made you feel), then we'll gently test the belief.";
  }

  if (suggestedAction?.type === 'sleep_music') {
    return language === 'hi'
      ? 'नींद के लिए 60 BPM की धीमी लय और आपकी अपनी आवाज़ में रिकॉर्ड किए गए शांत वाक्य बहुत मदद कर सकते हैं। नीचे क्लिक करके स्लीप म्यूज़िक मोड खोलें।'
      : language === 'hinglish'
        ? 'Neend ke liye 60 BPM slow music aur aapki apni voice mein record kiye calm affirmations kaafi help karte hain. Neeche tap karke Sleep Music Mode kholein.'
        : 'For late nights, our Sleep Music Mode uses a research-backed 60 BPM warm harmonic pulse where you can also play calm affirmations recorded in your own voice. Tap below to open it.';
  }

  if (suggestedAction?.type === 'mirror') {
    return "Being hard on how you look or who you are hurts deeply. I've linked our gentle Mirror & Daily Affirmation activity below—no harsh judgement, just one kind truth at a time.";
  }

  if (suggestedAction?.type === 'cyclic_sigh') {
    return pickNonRepeating([
      "I hear how intense your body feels right now. When your heart is pounding, settling your breathing comes first—I've opened a 2-minute double-inhale, slow-exhale exercise below that calms the nervous system fast. Want to try it, or tell me what set it off?",
      "Let's stay steady together—try the 2-minute physiological sigh below whenever you're ready, and we can unpack what triggered it right after.",
    ], history);
  }

  if (suggestedAction?.type === 'tipp') {
    return pickNonRepeating([
      "When emotions spike that high, thinking clearly feels impossible—we need to calm the body first. I've linked a 4-step physical reset (cool water, brief movement, paced breathing) below. (Skip cold water if you have a heart condition or take beta-blockers.)",
    ], history);
  }

  if (suggestedAction?.type === 'stop') {
    return pickNonRepeating([
      "Pause right here for 30 seconds before reacting or sending anything. I've opened a quick STOP check-in below so you can catch your breath and decide what actually helps tonight—or tell me what happened between you two.",
    ], history);
  }

  if (suggestedAction?.type === 'opposite_action') {
    return pickNonRepeating([
      "When shame or social fear urges us to hide even though we're safe, taking one tiny gentle step outward can shift the weight. I've opened an Opposite Step guide below (never use this if there's real danger or mistreatment).",
    ], history);
  }

  if (suggestedAction?.type === 'radical_acceptance') {
    return pickNonRepeating([
      "It hurts deeply when something unfair happens that we can't undo. Accepting today's reality doesn't mean you agree with it—it just stops extra suffering so you can protect your peace next. I've linked a gentle Acceptance reflection below, or tell me more about what happened.",
    ], history);
  }

  if (suggestedAction?.type === 'defusion') {
    return pickNonRepeating([
      "Sticky thoughts can feel like loud facts when you're exhausted. Instead of arguing with your mind, you can step back and label it—I've opened a quick Thought Unsticking tool below, or share the exact thought that keeps looping.",
    ], history);
  }

  if (suggestedAction?.type === 'values_compass') {
    return pickNonRepeating([
      "Feeling numb or directionless is exhausting. You don't have to figure out your whole future tonight—I've opened a tiny Values Compass below to help pick one gentle 10-minute step, or tell me what's been draining you.",
    ], history);
  }

  if (suggestedAction?.type === 'rain') {
    return pickNonRepeating([
      "It sounds like you're holding a lot of heavy emotion right now. You don't have to push it down—I've linked a gentle 4-step RAIN check-in below so you can sit with it safely, or keep talking it out right here.",
    ], history);
  }

  if (suggestedAction?.type === 'self_compassion') {
    return pickNonRepeating([
      "I'm an AI, and I'm really glad you told me instead of carrying that harsh voice alone. Feeling worthless hurts deeply—and a painful thought isn't the truth about your worth. What happened recently that made that voice get loud? (I've also linked a 2-minute Self-Compassion pause below if you want it.)",
      "You're being very hard on yourself right now, and it makes sense that it hurts. Try tapping the gentle Self-Compassion pause below, or tell me what's making you feel this way tonight.",
    ], history);
  }

  if (suggestedAction?.type === 'worry_control') {
    return pickNonRepeating([
      "\"What-if\" spirals love late nights because everything feels urgent at once. Let's sort what you can actually touch today from what's outside your control—I've opened a Circle of Control tool below, or tell me the loudest worry first.",
    ], history);
  }

  if (suggestedAction?.type === 'inkblot') {
    return "You can try our Inkblot Reflection Studio right below—inspired by symmetrical Rorschach plates as a creative self-reflection mirror (not a clinical diagnosis).";
  }

  // Direct calming / breathing request OR panic / scared / anxious right now
  if (/\b(breath|breathing|breathe|saans|pranayam|calm\s+me|calm\s+down|relax)\b/.test(lower)) {
    if (language === 'hi') {
      return 'ठीक है, आइए अभी यहीं साथ में धीमी साँस लें। नीचे दिया गया वृत्त शुरू हो गया है—बस उसकी गति के साथ अंदर और बाहर साँस लें, कुछ लिखने की ज़रूरत नहीं।';
    }
    if (language === 'hinglish') {
      return 'Chalo, abhi yahin saath mein dheere saans lete hain. Neeche circle start ho gaya hai—bas uske saath breathe in aur breathe out karein, kuch type karne ki zaroorat nahi.';
    }
    return "Right here with you—let's slow down together. I've started a gentle 1-minute breathing circle right below so you don't have to go searching for it. Just follow the circle at your own pace.";
  }

  if (/\b(panic|panicky|panicking|freaking\s+out|heart\s+racing|can'?t\s+breathe|scared|anxious|anxiety|worried|worry|nervous|mind won't stop|overthinking|ghabrahat|bechaini|tension|dar)\b/.test(lower)) {
    if (language === 'hi') {
      return 'आप सुरक्षित हैं, और अभी सब कुछ एक साथ सुलझाने की ज़रूरत नहीं है। मैंने नीचे तुरंत शांत करने वाला श्वास अभ्यास शुरू किया है—एक मिनट इसके साथ साँस लें, और चाहें तो बाहर की मुफ़्त व किफ़ायती मदद भी खोल सकते हैं।';
    }
    if (language === 'hinglish') {
      return 'Aap abhi safe hain, aur ek saath sab solve karne ki zaroorat nahi hai. Maine neeche turant ek calm breathing circle start kar diya hai—1 minute iske saath saans lein, aur neeche se free ya affordable therapists bhi dekh sakte hain.';
    }
    return "You're safe right here, and you don't have to figure anything out this second. When fear or anxiety hits, settling your body comes first—I've started a gentle breathing circle right below, along with direct links to free & affordable therapists.";
  }

  if (/\b(ground|grounding|5-4-3-2-1|spinning)\b/.test(lower)) {
    return language === 'hi'
      ? 'आइए 5-4-3-2-1 ग्राउंडिंग से मन को वर्तमान में लाएं—नीचे दिए गए चरणों को धीरे-धीरे देखें।'
      : language === 'hinglish'
        ? 'Chaliye 5-4-3-2-1 grounding se abhi ke moment mein aate hain—neeche diye steps aaram se follow karein.'
        : "Let's bring things back to the room around you with a quick 5-4-3-2-1 grounding pause right below.";
  }

  // Low mood / feeling down / sad
  if (/\b(down|sad|low|empty|numb|cry|crying|heavy|depressed|udaas|dukhi|mann nahi)\b/.test(lower)) {
    if (language === 'hi') {
      return isFollowUp
        ? 'मैं समझ सकता हूँ कि यह भारीपन अभी भी बना हुआ है। हर बार तुरंत कुछ ठीक महसूस होना ज़रूरी नहीं है। क्या यह उदासी कुछ दिनों से है, या कई हफ़्तों से? आप चाहें तो नीचे से सीधे कैंपस काउंसलर की जानकारी देख सकते हैं।'
        : 'मैं एक AI हूँ और सुन रहा हूँ। मन का भारी या उदास होना थका देने वाला हो सकता है। आज के लिए आपको सबसे ज़्यादा किस बात का बोझ लग रहा है?';
    }
    if (language === 'hinglish') {
      return isFollowUp
        ? 'Samajh aata hai ki yeh bhaari-pan abhi bhi bana hua hai—ek message mein sab theek hona zaroori nahi hai. Kya yeh low feeling kuch dino se hai ya kaafi hafton se? Neeche se aap campus counsellor ke liye Bridge Note ya Help bhi khol sakte hain.'
        : 'Main ek AI hoon, aur main sun raha hoon. Low ya heavy feel karna kaafi thaka dene wala hota hai. Aaj sabse zyada kya pareshan kar raha hai?';
    }
    return isFollowUp
      ? "I hear you—feeling down doesn't just switch off after one reply, and you don't have to force yourself to feel cheerful. Has this heaviness been around for a few days, or longer? If you'd like, you can open your campus help map or prepare a Bridge Note below."
      : "I'm an AI, and I'm glad you said how you're feeling. Carrying a low mood quietly is exhausting. Does it feel tied to something specific right now, or just a heavy fog over everything?";
  }

  // Procrastination / task initiation / studies / exams
  if (/\b(procrastin|can't start|cant start|cannot start|overwhelmed|padhai|backlog|exam|exams|study|studies|assignment|fail)\b/.test(lower)) {
    if (language === 'hi') {
      return 'मैं एक AI हूँ। पूरा सिलेबस या काम एक साथ देखने पर दिमाग रुक सा जाता है—यह आलस्य नहीं, दबाव की प्रतिक्रिया है। नीचे आप सीधे 5-मिनट टाइमर खोल सकते हैं, या बताएं कि सबसे छोटा एक पन्ना कौन-सा है?';
    }
    if (language === 'hinglish') {
      return 'Main ek AI hoon. Poora syllabus ya kaam ek saath dekh kar brain freeze hona laziness nahi, overwhelm hota hai. Neeche se aap seedhe 5-minute timer khol sakte hain, ya batayein sabse chhota pehla step kya hoga?';
    }
    return "I'm an AI, and I hear how much pressure you're carrying. Staring at a huge workload makes anyone freeze—that's overwhelm, not laziness. You can jump straight to the 5-minute task breaker below, or tell me the tiniest piece you're facing.";
  }

  // Loneliness / making friends / idk anyone
  if (/\b(lonely|alone|friend|friends|no one|idk\s+anyone|don'?t\s+know\s+anyone|akela|akele|akeli|left out|isolated)\b/.test(lower)) {
    if (language === 'hi') {
      return 'मैं एक AI हूँ। नए माहौल में किसी को न जानना और अकेलापन महसूस होना बहुत आम है। नीचे आप मुफ़्त और किफ़ायती ऑनलाइन थेरेपी (iCall, Mann Talks, MindPeers) और सहायता विकल्प सीधे खोल सकते हैं—चाहे आपका कॉलेज मदद करे या नहीं।';
    }
    if (language === 'hinglish') {
      return 'Main ek AI hoon. Naye campus mein kisi ko na jaanna aur akela feel karna bahut normal hai. Chahe college se madad mile ya nahi, neeche se aap seedhe free aur affordable online counsellors (iCall, MindPeers, Mann Talks) dekh sakte hain.';
    }
    return "I'm an AI, and not knowing anyone around you can feel really lonely. You don't need to rely on your college either—below you can jump straight to free & affordable external therapists and helplines like iCall, MindPeers, and Mann Talks.";
  }

  // When the user explicitly asks to "talk it out" or declines referral to stay talking,
  // respond directly to their active theme and guide the conversation step-by-step!
  if (wantsToTalk || declinedReferral) {
    const themeFollowUps = {
      worthlessness: [
        "Got it—let's stay right here and talk it through together. When that 'worthless' feeling hits, it usually grabs onto one specific moment or comparison. What happened recently that made that voice get so loud?",
        "Okay, let's unpack it gently step by step. If you finish this sentence honestly without judging yourself—'Right now, I feel like I'm falling short because…'—what comes up?",
        "Thank you for putting words to it. Notice how harsh that inner critic sounds right now. If someone you genuinely care about came to you tonight saying that exact same thing, what would you tell them?",
      ],
      anxiety: [
        "Right here with you—we can talk through it slowly. When your mind is racing, what is the very first 'what-if' thought sitting at the front right now?",
        "Let's take one piece at a time so it doesn't all pile up at once. Out of everything spinning right now, which single thing feels most urgent tonight—and what can wait until tomorrow?",
      ],
      loneliness: [
        "I hear you—let's talk it through. Does the loneliness feel sharpest in the evenings, around other people who seem to have groups, or when you're in your room?",
        "That makes a lot of sense. What kind of connection do you miss most right now—someone who gets your humour, someone to study next to, or just someone checking in?",
      ],
      studies: [
        "Okay, let's break it down together. Which exact subject or deadline is sitting heaviest on your chest right now?",
        "Let's take the pressure down a notch. What is the tiniest 10-minute piece of that work you could look at—or do we first need to figure out why it feels so scary to open?",
      ],
      sleep: [
        "Let's talk through what keeps your mind awake. When you lie down at night, do your thoughts go straight to regrets about today or worries about tomorrow?",
      ],
      low_mood: [
        "Got it—we'll stay right here and talk it through. Has today felt like a heavy fog all day, or did something specific knock the wind out of you?",
        "That heaviness is exhausting to carry. What usually takes the smallest edge off for you on days like this—even by 5%?",
      ],
      general: [
        "Okay, I'm listening—take your time. Start wherever feels easiest: what happened today, or what's been sitting on your chest this week?",
        "I hear you. Let's slow down and sort through one thread at a time—what feels like the hardest part of what you're carrying right now?",
      ],
    };

    if (language === 'hi') {
      return pickNonRepeating([
        'ठीक है, हम यहीं रुककर आराम से बात करते हैं। अभी सबसे ज़्यादा किस घटना या विचार ने आपको परेशान किया है?',
        'मैं ध्यान से सुन रहा हूँ। बिना खुद को दोष दिए बताएं—इस समय मन में सबसे ज़्यादा क्या चल रहा है?',
        'आप अकेले नहीं हैं। अगर यही बात आपका कोई करीबी दोस्त आपसे कहता, तो आप उसे क्या कहते?',
      ], history);
    }
    if (language === 'hinglish') {
      return pickNonRepeating([
        'Theek hai, hum yahin aaram se baat karte hain. Abhi sabse zyada kis baat ya incident ki wajah se itna bhaari lag raha hai?',
        'Main dhyan se sun raha hoon. Bina khud ko judge kiye batayein—is waqt sabse loud thought kya chal raha hai?',
        'Agar aapka koi close dost aapko aaj raat bilkul yahi baat bolta, toh aap usse kya kehte?',
      ], history);
    }

    const pool = themeFollowUps[activeTheme] || themeFollowUps.general;
    return pickNonRepeating(pool, history);
  }

  // First-turn worthlessness / low self-worth (empathetic validation + gentle question instead of jumping straight to Bridge Note!)
  if (/\b(worthless|useless|not good enough|hate myself|failure)\b/.test(lower)) {
    return pickNonRepeating([
      "I'm an AI, and I'm really glad you told me instead of keeping it inside. Feeling worthless hurts deeply—and a harsh thought isn't the truth about your value as a person. What happened recently that made you start feeling this way?",
      "I hear how painful that thought is right now. You don't have to fix everything tonight—can you tell me a little more about what's making you feel like you're not enough lately?",
    ], history);
  }

  // FOMO / comparison
  if (/\b(fomo|better than me|comparison|everyone else)\b/.test(lower)) {
    return language === 'hi'
      ? 'मैं एक AI हूँ। दूसरों की बाहरी तस्वीर से अपनी अंदरूनी थकान की तुलना करना बहुत तकलीफ़देह होता है। आज अपने लिए थोड़ा नरम रहें।'
      : language === 'hinglish'
        ? 'Main ek AI hoon. Doosron ki highlight reel se apni thakan compare karna kaafi bhaari padta hai. Aaj khud par thoda narm rahein.'
        : "I'm an AI. Comparing your hardest moments to everyone else's highlight reel is exhausting and unfair to you. What's making that comparison feel sharpest right now?";
  }

  // Sleep / late night
  if (/\b(sleep|insomnia|4 am|4am|awake|neend|raat)\b/.test(lower)) {
    return language === 'hi'
      ? 'मैं एक AI हूँ। नींद न आने पर ज़बरदस्ती सोने की कोशिश और झुंझलाहट बढ़ाती है। अगर 20 मिनट में नींद न आए तो हल्की रोशनी में उठकर पानी पिएँ और स्क्रीन दूर रखें।'
      : language === 'hinglish'
        ? 'Main ek AI hoon. Jab neend na aaye toh zabardasti sone ki koshish aur frustration badhati hai. Agar 20 minute mein neend na aaye toh uth kar thoda paani piyein aur phone side rakh dein.'
        : "I'm an AI. Forcing yourself to sleep when your mind is wired usually makes it harder. If sleep isn't coming, try putting the screen down, drinking some water, and resting your eyes without checking the clock.";
  }

  if (suggestedAction?.type === 'tests') {
    return "You can take a quick 2-minute screening check right now—remember it's a check-in, never a medical diagnosis. Tap below to open Self-tests.";
  }

  // Context-aware non-repeating general follow-up reflecting the user's own words!
  const shortEcho = text.length > 6 && text.length <= 70 ? `"${text.replace(/"/g, "'")}"` : 'what you just shared';
  const followUpVariantsEn = [
    `I'm listening. Tell me a bit more about ${shortEcho}—how long has this been sitting on your mind?`,
    `That sounds really draining to carry alone. When ${shortEcho} comes up, what usually triggers it or makes it feel heavier?`,
    "Thank you for trusting this space with that. Would it help right now to unpack one piece of it together, or try a quick calming reset?",
  ];
  if (language === 'hi') {
    return isFollowUp
      ? pickNonRepeating([
          'मैं सुन रहा हूँ। इसके बारे में थोड़ा और बताएं—यह बोझ कब से महसूस हो रहा है?',
          'इसे अकेले सहना थका देने वाला है। अभी आपको किस बात से थोड़ी राहत मिल सकती है?',
        ], history)
      : 'मैं एक AI हूँ, और मैं ध्यान से सुन रहा हूँ। इस समय सबसे भारी हिस्सा क्या लग रहा है? हम इसे एक छोटे कदम में बाँट सकते हैं।';
  }
  if (language === 'hinglish') {
    return isFollowUp
      ? pickNonRepeating([
          'Main sun raha hoon. Iske baare mein thoda aur batayein—yeh kab se chal raha hai?',
          'Ise akele jhelna kaafi thaka deta hai. Abhi kis cheez se aapko thoda halka mehsoos ho sakta hai?',
        ], history)
      : 'Main ek AI hoon, aur main dhyan se sun raha hoon. Is waqt sabse zyada bhaari kya lag raha hai? Hum isse ek chhote step mein tod sakte hain.';
  }
  return isFollowUp
    ? pickNonRepeating(followUpVariantsEn, history)
    : "I'm an AI, and I'm listening. What feels like the heaviest part right now? Tell me in whatever words come easiest.";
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
  if (/\b(down|sad|low|empty|lonely|friend|akela|udaas|panic|panicky)\b/.test(lower)) {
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
      en: `Hi Maa/Papa, I wanted to share something honestly because I've been feeling quite overwhelmed lately${cleanContext ? ` about ${cleanContext}` : ''}. I'm not asking you to fix everything right now—I just need some understanding and a bit of space to talk to my college counsellor too.`,
      hinglish: `Hi Maa/Papa, mujhe ek baat honestly share karni thi kyunki pichle kuch dino se main kaafi overwhelmed feel kar raha/rahi hoon${cleanContext ? ` (${cleanContext} ko lekar)` : ''}. Abhi bas aapka support aur samajh chahiye, aur main college counsellor se bhi baat karne ka soch raha/rahi hoon.`,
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
