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

function isMedicalOrTabooQuestion(text) {
  return /\b(sex|sti|std|hiv|period|periods|pregnan|condom|contracept|pills?|i-pill|abortion|discharge|pain|symptom|diagnos|medicine|tablet|dose|mg|antidepressant|consent|harass|masturbat)\b/i.test(
    text,
  );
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
      gentleWrapUp: false, // Never cut off someone in crisis
      dailyNudge: false,
      citedArticles: [],
    };
  }

  const reviewedMatches = searchReviewedArticles(text);
  const citations = reviewedMatches.slice(0, 2).map((a) => ({
    id: a.id,
    title: a.title[effectiveLang] || a.title.en,
    reviewerName: a.reviewerName,
    reviewedAt: a.reviewedAt,
  }));

  const gentleWrapUp = sessionMinutes >= config.sessionWrapMinutes;
  const dailyNudge = activeDays >= 3;
  const suggestBridgeNote = riskLevel === 'ongoing';

  // F5: Unknown medical/health questions must be referred, not guessed
  if (isMedicalOrTabooQuestion(text) && reviewedMatches.length === 0) {
    const referReply = {
      en: "I'm an AI, not a doctor, and I don't have clinician-reviewed information for that specific health question. Please don't guess or self-medicate—speak with your campus health clinic, a doctor, or check our Get Help directory.",
      hi: 'मैं एक AI हूँ, डॉक्टर नहीं, और मेरे पास इस विशिष्ट स्वास्थ्य प्रश्न की जाँची गई जानकारी नहीं है। कृपया खुद से दवा न लें—कैंपस क्लिनिक या डॉक्टर से बात करें।',
      hinglish:
        'Main ek AI hoon, doctor nahi, aur mere paas is specific medical sawaal ki reviewed jaankari nahi hai. Please andaza mat lagayein—campus health clinic ya doctor se baat karein.',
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
        };
      }
    } catch {
      // Fall through cleanly to local reviewed-content response so service stays resilient (N1)
    }
  }

  // Local / Fallback grounded response (fast, deterministic, never hallucinates)
  const localReply = buildLocalGroundedReply({
    text,
    riskLevel,
    language: effectiveLang,
    reviewedMatches,
    gentleWrapUp,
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
  };
}

function buildLocalGroundedReply({ text, riskLevel, language, reviewedMatches, gentleWrapUp }) {
  if (reviewedMatches.length > 0) {
    const art = reviewedMatches[0];
    const facts = (art.body[language] || art.body.en).slice(0, 2).join(' ');
    const prefix =
      language === 'hi'
        ? `मैं एक AI हूँ। "${art.title.hi}" (समीक्षक: ${art.reviewerName}) से मुख्य बात:\n\n`
        : language === 'hinglish'
          ? `Main ek AI hoon. "${art.title.hinglish}" (Reviewed: ${art.reviewerName}) se zaroori baat:\n\n`
          : `I'm an AI. From our reviewed guide "${art.title.en}" (${art.reviewerName}):\n\n`;
    return prefix + facts;
  }

  if (riskLevel === 'ongoing') {
    if (language === 'hi') {
      return 'मैं एक AI हूँ और सुन रहा हूँ। जब यह बोझ कई हफ़्तों से चल रहा हो, तो किसी असली इंसान—जैसे कॉलेज काउंसलर या थेरेपिस्ट—से मिलना सच में मदद करता है। क्या आप चाहेंगे कि हम उनके साथ साझा करने के लिए एक छोटा ब्रिज नोट बनाएं?';
    }
    if (language === 'hinglish') {
      return 'Main ek AI hoon aur aapki baat sun raha hoon. Jab yeh bojh kai hafton se chal raha ho, toh ek real insaan—jaise college counsellor ya therapist—se baat karna kaafi madad karta hai. Kya hum unhe dikhane ke liye ek chhota Bridge Note banayein?';
    }
    return "I'm an AI, and I hear how heavy this has been for a while. When something affects your sleep, classes, or mood for weeks, talking to a college counsellor or therapist really helps. Would you like to prepare a short Bridge Note so you don't have to explain everything from zero?";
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
  if (/procrastin|can't start|cant start|padhai|backlog|exam|study|studies/.test(lower)) {
    if (language === 'hi') {
      return 'मैं एक AI हूँ। शुरुआत न कर पाना आलस्य नहीं, अक्सर घबराहट होती है। केवल 5 मिनट का एक छोटा काम चुनें—सिर्फ एक पन्ना खोलना या दो पंक्तियाँ लिखना। सबसे छोटा कदम क्या हो सकता है?';
    }
    if (language === 'hinglish') {
      return 'Main ek AI hoon. Kaam shuru na kar paana laziness nahi, aksar overwhelm hota hai. Sirf 5 minute ka ek chhota step chunein—jaise ek PDF kholna ya do lines likhna. Sabse chhota pehla step kya ho sakta hai?';
    }
    return "I'm an AI, and I'm listening. Getting stuck before starting is usually overwhelm, not laziness. If you only had to do 5 honest minutes on one tiny piece—opening one page or writing two bullet points—what would that tiny piece be?";
  }

  if (/lonely|alone|friend|no one|akela|akele/.test(lower)) {
    if (language === 'hi') {
      return 'मैं एक AI हूँ। नए माहौल में अकेलापन महसूस होना आम है, और आप इसमें अकेले नहीं हैं। आज किसी एक परिचित या कैंपस क्लब से बस छोटा सा संपर्क करने का सोचें।';
    }
    if (language === 'hinglish') {
      return 'Main ek AI hoon. Campus mein akela mehsoos hona bahut common hai. Aaj kisi ek classmate ya campus club ko bas ek chhota "hi" ya chai ke liye poochne ka try karein?';
    }
    return "I'm an AI, and I hear how isolating that feels. Wanting real company is human—AI isn't a replacement for it. Could we pick one low-pressure campus club or one classmate you could message about notes or chai today?";
  }

  if (language === 'hi') {
    return 'मैं एक AI हूँ, और मैं ध्यान से सुन रहा हूँ। इस समय सबसे भारी हिस्सा क्या लग रहा है? हम इसे एक छोटे, संभालने योग्य कदम में बाँट सकते हैं।';
  }
  if (language === 'hinglish') {
    return 'Main ek AI hoon, aur main dhyan se sun raha hoon. Is waqt sabse zyada bhaari kya lag raha hai? Hum isse ek chhote step mein tod sakte hain.';
  }
  return "I'm an AI, and I'm listening. What feels like the heaviest part right now? Tell me in whatever words come easiest, and we can pick one small step for today.";
}

function pickOfflineStep(text, language) {
  const lower = text.toLowerCase();
  if (/sleep|4am|night|neend|raat/.test(lower)) {
    return language === 'hi'
      ? 'फोन को दूर रखकर 1 गिलास पानी पिएँ और 5 गहरी साँसें लें।'
      : language === 'hinglish'
        ? 'Phone side mein rakh kar ek glass paani piyein aur 5 gehri saansein lein.'
        : 'Put your phone face-down, drink a glass of water, and take 5 slow breaths.';
  }
  if (/exam|study|studies|start|padhai|procrastin/.test(lower)) {
    return language === 'hi'
      ? '5 मिनट का टाइमर लगाकर सिर्फ एक पन्ना या एक सवाल शुरू करें।'
      : language === 'hinglish'
        ? '5 minute ka timer lagayein aur sirf ek page ya ek sawaal se shuru karein.'
        : 'Set a 5-minute focus timer and open just one page or two questions.';
  }
  if (/lonely|friend|akela/.test(lower)) {
    return language === 'hi'
      ? 'किसी दोस्त या घर पर बस "क्या चल रहा है?" मैसेज भेजें।'
      : language === 'hinglish'
        ? 'Kisi dost ya roommate ko bas ek chhota text bhejein: "Chai pe chaloge?"'
        : 'Send a short message to one friend, roommate, or family member—or drop by a campus club.';
  }
  return language === 'hi'
    ? 'थोड़ी देर टहलें, पानी पिएँ, या किसी भरोसेमंद व्यक्ति से बात करें।'
    : language === 'hinglish'
      ? '5 minute walk par jaayein, paani piyein, ya kisi bharosemand dost se baat karein.'
      : 'Take a 5-minute walk without your phone, drink some water, or text one person you trust.';
}

/**
 * Generates a short student-approved Bridge Note summary for a college counsellor.
 */
export function buildBridgeNote({ nickname, messages, language = 'en' }) {
  const userMessages = messages.filter((m) => m.sender === 'user').map((m) => m.text);
  const topics = Array.from(new Set(messages.map((m) => m.topic).filter(Boolean)));
  const snippet = userMessages.slice(-3).join(' / ').slice(0, 260);

  if (language === 'hi') {
    return `काउंसलर के लिए ब्रिज नोट (${nickname}):\nमुख्य विषय: ${topics.join(', ') || 'सामान्य तनाव'}\nहाल की बातें: ${snippet || 'छात्र व्यक्तिगत रूप से साझा करना चाहते हैं।'}\nनोट: यह सारांश केवल छात्र की अनुमति से साझा किया जा रहा है।`;
  }
  if (language === 'hinglish') {
    return `Counsellor ke liye Bridge Note (${nickname}):\nTopics: ${topics.join(', ') || 'General stress'}\nMain points: ${snippet || 'Student khud baat karna chahte hain.'}\nNote: Yeh summary sirf student ki marzi se share ki gayi hai.`;
  }
  return `Bridge Note for Counsellor (${nickname}):\nTopics raised: ${topics.join(', ') || 'General wellbeing'}\nStudent's own summary points: ${snippet || 'Prefer to share in person.'}\nShared voluntarily by the student so they do not have to start from zero.`;
}

/**
 * Generates "Say it for me" draft templates for hard conversations.
 */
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
