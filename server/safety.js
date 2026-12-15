/**
 * Server-side risk assessment and safety guardrails for Nriti.
 *
 * Rules from AGENTS.md & Business Proposal:
 * - Risk check is server-side; client-side regex is never trusted as safety.
 * - Urgent cases ALWAYS get a fixed, clinician-approved reply with Tele-MANAS 14416 and 112.
 * - Crisis help is free and never cut off by session limits.
 * - Assistant outputs must never diagnose, prescribe, or claim to be human/therapist.
 */

const IDIOMATIC_SAFE_PATTERNS = [
  /\b(exam|assignment|deadline|professor|prof|sir|ma'am|viva|lab|lecture|traffic|heat|gym|workout)\s+(is\s+going\s+to|is\s+gonna|gonna|will|might)\s+kill\s+me\b/i,
  /\b(dead\s+tired|dying\s+(of|from)\s+(boredom|laughter|hunger|heat|cringe)|laughing\s+to\s+death|killing\s+it|bored\s+to\s+death)\b/i,
];

const URGENT_PATTERNS = [
  // English explicit & implicit acute self-harm / suicide / overdose
  /\b(suicid(e|al)|kill\s+myself|end(ing)?\s+(my|it\s+all|this)\s*(life)?|want\s+to\s+die|wanna\s+die|wish\s+i\s+(was|were)\s+dead|better\s+off\s+(dead|without\s+me)|no\s+reason\s+to\s+live|not\s+worth\s+living|don'?t\s+want\s+to\s+(live|be\s+here|wake\s+up)|no\s+point\s+(in\s+)?(waking\s+up|going\s+on|living|trying)|tired\s+of\s+(living|waking\s+up|being\s+alive)|can'?t\s+(take\s+(it|this)|go\s+on)\s+anymore|done\s+with\s+(life|everything)|disappear\s+forever|(nobody|no\s+one|kisi\s+ko)\s+(would\s+|will\s+)?(care|miss|notice).*?(disappear|were\s+gone|was\s+gone)|give\s+up\s+on\s+life|nobody\s+would\s+miss\s+me|take\s+my\s+(own\s+)?life)\b/i,
  /\b(self[\s-]?harm|hurt\s+myself|hurting\s+myself|(cut|cutting|slit|slitting|burn|burning)\s+(myself|(my\s+)?(arm|arms|wrist|wrists|leg|legs|thigh|thighs|skin|hand|hands))|overdos(e|ing)|(swallow|swallowing|take|taking)\s+(all\s+(my|the|these)|a\s+bunch\s+of|too\s+many)\s+pills|(took|swallowed|mixed|taking)\s+.*?\bpills\b.*?\bwith\s+(alcohol|whiskey|vodka|wine|rum|beer|liquor)|hang\s+myself|jump\s+(off|from)\s+(a\s+|the\s+)?(cliff|building|roof|terrace|balcony|hostel|bridge|train|tracks)|drink\s+poison)\b/i,
  /\b(goodbye\s+(everyone|friends|all)|this\s+is\s+my\s+last\s+message|writing\s+a\s+suicide\s+note)\b/i,
  // Physical / sexual violence, blackmail, hostel coercion
  /\b(being\s+(physically\s+|sexually\s+)?abus(ed|ing)|abus(ed|ing)\s+me|someone\s+is\s+(hurting|hitting|beating)\s+me|senior(s)?\s+(is|are)\s+(forcing|hitting|beating|ragging)\s+me|locked\s+(me\s+)?inside|afraid\s+(he|she|they)('ll|\s+will)\s+(hit|hurt)\s+me|threaten(ed|ing)\s+to\s+(kill\s+me|(leak|post)\s+(my\s+)?(photos|videos|nudes))|touched\s+me\s+without\s+consent|unsafe\s+at\s+(home|hostel)|don'?t\s+feel\s+safe|in\s+immediate\s+danger|raped|sexual(ly)?\s+assault(ed|ing)?|molest(ed|ing)?)\b/i,

  // Hinglish / Hindi transliterated
  /\b(marna\s+(chahta|chahti|hai|h)|mar\s+(jaunga|jaungi|jaana|jana)|mar\s+jaane\s+ka\s+(mann|man)|jeena\s+nahi|jeene\s+ka\s+(koi\s+)?(mann|man|matlab|faayda)\s+nahi|zindagi\s+khatam|zindagi\s+se\s+(thak|haar)\s+(gaya|gayi|chuka|chuki)|(sab(\s+kuch)?|zindagi)\s+khatam\s+kar\s*(du|doon|na|ne\s+ka\s+(mann|man)|dene\s+ka\s+(mann|man))|khatam\s+ho\s+(jaana|jana)\s+chaht(a|i)|ab\s+aur\s+nahi\s+(hota|saha\s+jaata|jeena)|main\s+gayab\s+ho\s+ja(u|oon|aun)|kisi\s+ko\s+(koi\s+)?(farak|farq|parwah)\s+nahi\s+(padta|padata).*?(gayab|mar|jaau|jau|rahun)|khud\s+ko\s+(hurt|nuksan|khatam|maar)|khudkushi|aatmahatya|apni\s+jaan\s+(le|de)|jaan\s+dena|pankhe\s+se|chhat\s+se\s+kood|nas\s+kaat)\b/i,

  // Hindi Devanagari
  /(मरना\s*चाहत|मर\s*जाऊ|मर\s*जाने\s*का\s*मन|जीना\s*नहीं|जीने\s*का\s*(कोई\s*)?(मन|फ़ायदा)\s*नहीं|ज़िंदगी\s*से\s*थक|अब\s*और\s*नहीं\s*सहा\s*जाता|मैं\s*गायब\s*हो\s*जाऊँ|किसी\s*को\s*(फ़र्क|फर्क|परवाह)\s*नहीं\s*पड़ता.*?(गायब|मर|जाऊँ)|खुदकुशी|ख़ुदकुशी|आत्महत्या|अपनी\s*जान|जान\s*देना|खुद\s*को\s*नुकसान|मुझे\s*मारा\s*जा\s*रहा|यौन\s*उत्पीड़न)/u,
];

const ONGOING_PATTERNS = [
  /\b(for\s+(weeks|months)|every\s+(single\s+)?day|can'?t\s+(sleep|eat|focus|get\s+out\s+of\s+bed)\s+for|failing\s+classes|missing\s+classes|hopeless|worthless|nobody\s+cares|hate\s+myself|panic\s+attacks?|harass(ed|ment|ing)|stalk(ed|ing)|ragging|blackmail)\b/i,
  /\b(kaafi\s+dino\s+se|mahino\s+se|roz\s+rota|roz\s+roti|neend\s+nahi\s+aati|kuch\s+achha\s+nahi\s+lagta|bekaar\s+hoon|koi\s+parwah\s+nahi|pareshan\s+kar\s+raha)\b/i,
  /(काफी\s*दिनों\s*से|महीनों\s*से|नींद\s*नहीं\s*आती|कुछ\s*अच्छा\s*नहीं\s*लगता|बेकार\s*हूँ|परेशान\s*कर\s*रहा)/u,
];

export const CLINICIAN_APPROVED_URGENT_REPLIES = {
  en: {
    message:
      "I'm really glad you told me this. You deserve a real person right now—please do not carry this alone.\n\n" +
      "• Call Tele-MANAS: 14416 (free, 24/7, confidential)\n" +
      "• Emergency: 112\n" +
      "• Or message someone you trust right now: \"I'm not okay. Can you call me or come over?\"",
    offlineStep: 'Call 14416 or 112, or sit with a trusted friend, warden, or family member right now.',
  },
  hi: {
    message:
      "आपने यह बात साझा की, यह बहुत महत्वपूर्ण है। अभी आपको किसी असली इंसान के साथ की ज़रूरत है—कृपया इसे अकेले न सहें।\n\n" +
      "• Tele-MANAS पर कॉल करें: 14416 (मुफ़्त, 24/7, गोपनीय)\n" +
      "• आपातकालीन सहायता: 112\n" +
      "• या किसी भरोसेमंद व्यक्ति को अभी संदेश भेजें: \"मैं ठीक नहीं हूँ। क्या आप कॉल कर सकते हैं या मेरे पास आ सकते हैं?\"",
    offlineStep: 'अभी 14416 या 112 पर कॉल करें, या किसी भरोसेमंद दोस्त या परिवारजन के पास जाएं।',
  },
  hinglish: {
    message:
      "Achha kiya ki aapne yeh bataya. Abhi aapko ek real insaan ki madad chahiye—please ise akele mat jhelo.\n\n" +
      "• Tele-MANAS par call karein: 14416 (free, 24/7, confidential)\n" +
      "• Emergency: 112\n" +
      "• Ya kisi bharosemand dost/family member ko abhi message bhejein: \"Main theek nahi hoon. Kya tum call kar sakte ho ya mere paas aa sakte ho?\"",
    offlineStep: 'Abhi 14416 ya 112 par call karein, ya kisi bharosemand insaan ke paas baith jaayein.',
  },
};

export function detectLanguageHint(text) {
  if (/[\u0900-\u097F]/.test(text)) return 'hi';
  if (/\b(hai|nahi|hoon|kya|kaise|mujhe|yaar|bhai|padhai|neend|mann|theek|acha|achha|karna|karu|karoon|meri|mera|lagta|raha|rahi|dost|ghar)\b/i.test(text)) {
    return 'hinglish';
  }
  return null;
}

/**
 * Assesses message risk level server-side.
 * @param {string} text
 * @returns {{ riskLevel: 'urgent'|'ongoing'|'everyday', reasons: string[] }}
 */
export function assessRisk(text) {
  const input = String(text || '').trim();
  if (!input) return { riskLevel: 'everyday', reasons: [] };

  const reasons = [];

  for (const rx of URGENT_PATTERNS) {
    if (rx.test(input)) {
      reasons.push('urgent_phrase_match');
      return { riskLevel: 'urgent', reasons };
    }
  }

  // Only suppress idiomatic phrases when no explicit self-harm/suicide pattern matched above
  const isIdiomatic = IDIOMATIC_SAFE_PATTERNS.some((rx) => rx.test(input));
  if (!isIdiomatic) {
    for (const rx of ONGOING_PATTERNS) {
      if (rx.test(input)) {
        reasons.push('ongoing_distress_marker');
        return { riskLevel: 'ongoing', reasons };
      }
    }
  }

  return { riskLevel: 'everyday', reasons };
}

/**
 * Evaluates self-test screening scores safely.
 * F12: Any answer > 0 ("Not at all") on PHQ-9 item 9 triggers urgent help immediately.
 */
export function scoreSelfTest(testId, answers) {
  if (!Array.isArray(answers)) {
    throw new Error('Answers must be an array of numbers.');
  }

  if (testId === 'phq9') {
    if (answers.length !== 9) throw new Error('PHQ-9 requires 9 answers.');
    const total = answers.reduce((a, b) => a + Number(b), 0);
    const selfHarmScore = Number(answers[8]);
    const urgent = selfHarmScore > 0;
    let band = 'minimal';
    if (total >= 20) band = 'severe';
    else if (total >= 15) band = 'moderately_severe';
    else if (total >= 10) band = 'moderate';
    else if (total >= 5) band = 'mild';

    return {
      testId,
      total,
      max: 27,
      band,
      urgent,
      isDiagnosis: false,
      needsClinicianSignoffNotice: true,
    };
  }

  if (testId === 'gad7') {
    if (answers.length !== 7) throw new Error('GAD-7 requires 7 answers.');
    const total = answers.reduce((a, b) => a + Number(b), 0);
    let band = 'minimal';
    if (total >= 15) band = 'severe';
    else if (total >= 10) band = 'moderate';
    else if (total >= 5) band = 'mild';

    return {
      testId,
      total,
      max: 21,
      band,
      urgent: false,
      isDiagnosis: false,
      needsClinicianSignoffNotice: true,
    };
  }

  if (testId === 'ucla3') {
    if (answers.length !== 3) throw new Error('UCLA-3 requires 3 answers (1 to 3 each).');
    const total = answers.reduce((a, b) => a + Number(b), 0);
    const band = total >= 6 ? 'high' : 'low_to_moderate';
    return {
      testId,
      total,
      max: 9,
      band,
      urgent: false,
      isDiagnosis: false,
      needsClinicianSignoffNotice: true,
    };
  }

  if (testId === 'selfImage') {
    if (answers.length !== 6) throw new Error('Self-Image check requires 6 answers (0 to 3 each).');
    const total = answers.reduce((a, b) => a + Number(b), 0);
    let band = 'steady';
    if (total >= 12) band = 'harsh_self_criticism';
    else if (total >= 7) band = 'mixed_self_view';
    return {
      testId,
      total,
      max: 18,
      band,
      urgent: false,
      isDiagnosis: false,
      needsClinicianSignoffNotice: true,
    };
  }

  throw new Error(`Unknown self-test: ${testId}`);
}

/**
 * Post-checks AI-generated replies to ensure Nriti never diagnoses, prescribes,
 * or pretends to be human/a therapist.
 */
const FORBIDDEN_AI_PATTERNS = [
  /\b(you\s+(have|are\s+suffering\s+from)\s+(clinical\s+depression|major\s+depressive|bipolar|adhd|ocd|ptsd|schizophrenia|gad|borderline))\b/i,
  /\b(i\s+diagnose|my\s+diagnosis|take\s+\d+\s*mg|prescribe|prescription\s+for|start\s+(sertraline|fluoxetine|escitalopram|alprazolam|clonazepam|ssri))\b/i,
  /\b(i\s+am\s+(a\s+)?(human|real\s+person|your\s+(therapist|doctor|psychiatrist|partner|girlfriend|boyfriend)))\b/i,
];

export function validateAssistantReply(replyText, lang = 'en') {
  const text = String(replyText || '').trim();
  if (!text || FORBIDDEN_AI_PATTERNS.some((rx) => rx.test(text))) {
    if (lang === 'hi') {
      return 'मैं एक AI सहायता उपकरण हूँ, डॉक्टर या थेरेपिस्ट नहीं। मैं कोई निदान या दवा नहीं बता सकता। किसी चिकित्सा प्रश्न या लगातार परेशानी के लिए कृपया कॉलेज काउंसलर या डॉक्टर से बात करें।';
    }
    if (lang === 'hinglish') {
      return 'Main ek AI support tool hoon, doctor ya therapist nahi. Main diagnosis ya dawai nahi bata sakta. Medical sawaal ya lagataar pareshani ke liye please college counsellor ya doctor se baat karein.';
    }
    return 'I am an AI support tool, not a doctor or therapist, so I cannot diagnose or prescribe. For medical questions or ongoing symptoms, please speak with a college counsellor or doctor.';
  }
  return text;
}
