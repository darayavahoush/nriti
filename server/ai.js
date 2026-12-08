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
  const clinicalMatches = reviewedMatches.filter((a) => CLINICAL_OR_TABOO_TOPICS.has(a.topic));
  const citations = clinicalMatches.slice(0, 1).map((a) => ({
    id: a.id,
    title: a.title[effectiveLang] || a.title.en,
    reviewerName: a.reviewerName,
    reviewedAt: a.reviewedAt,
  }));

  const gentleWrapUp = sessionMinutes >= config.sessionWrapMinutes;
  const dailyNudge = activeDays >= 3;
  const suggestBridgeNote = riskLevel === 'ongoing';

  // F5: Unknown medical/health questions must be referred, not guessed
  if (isMedicalOrTabooQuestion(text) && clinicalMatches.length === 0) {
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

  // Local / Fallback conversational response (warm, grounded, never mis-routes)
  const localReply = buildLocalGroundedReply({
    text,
    history,
    riskLevel,
    language: effectiveLang,
    clinicalMatches,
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

function buildLocalGroundedReply({ text, history, riskLevel, language, clinicalMatches, gentleWrapUp }) {
  // Only quote reviewed clinical/legal guides directly for consent, harassment, or sexual health topics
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
  const isFollowUp = history.length > 0;

  // Low mood / feeling down / sad / hopeless-light
  if (/\b(down|sad|low|empty|numb|cry|crying|heavy|depressed|udaas|dukhi|mann nahi)\b/.test(lower)) {
    if (language === 'hi') {
      return isFollowUp
        ? 'मैं समझ सकता हूँ कि यह भारीपन अभी भी बना हुआ है। हर बार तुरंत कुछ ठीक महसूस होना ज़रूरी नहीं है। क्या यह उदासी कुछ दिनों से है, या कई हफ़्तों से? आप चाहें तो "मदद पाएं" में कॉलेज काउंसलर या किसी करीबी से बात करने पर भी विचार कर सकते हैं।'
        : 'मैं एक AI हूँ और सुन रहा हूँ। मन का भारी या उदास होना थका देने वाला हो सकता है। आज के लिए आपको सबसे ज़्यादा किस बात का बोझ लग रहा है—पढ़ाई, अकेलापन, या बस बिना किसी साफ़ वजह के थकान?';
    }
    if (language === 'hinglish') {
      return isFollowUp
        ? 'Samajh aata hai ki yeh bhaari-pan abhi bhi bana hua hai—ek message mein sab theek hona zaroori nahi hai. Kya yeh low feeling kuch dino se hai ya kaafi hafton se? Agar aap chahein toh hum campus counsellor ke liye ek chhota Bridge Note bhi bana sakte hain.'
        : 'Main ek AI hoon, aur main sun raha hoon. Low ya heavy feel karna kaafi thaka dene wala hota hai. Aaj sabse zyada kya pareshan kar raha hai—padhai, akelapan, ya bas bina kisi clear wajah ke thakan?';
    }
    return isFollowUp
      ? "I hear you—feeling down doesn't just switch off after one reply, and you don't have to force yourself to feel cheerful. Has this heaviness been around for a few days, or longer? If it keeps lingering, sitting with your campus counsellor or a trusted friend can really take some weight off."
      : "I'm an AI, and I'm glad you said how you're feeling. Carrying a low mood quietly is exhausting. Does it feel tied to something specific right now, or just a heavy fog over everything?";
  }

  // Anxiety / racing mind / panic
  if (/\b(anxious|anxiety|panic|worried|worry|nervous|mind won't stop|overthinking|ghabrahat|tension|dar)\b/.test(lower)) {
    if (language === 'hi') {
      return 'मैं एक AI हूँ। जब मन लगातार दौड़ रहा हो, तो पहले शरीर को थोड़ा शांत करना मदद करता है। एक धीमी साँस लें और बताएं कि अभी सबसे बड़ी चिंता क्या लग रही है?';
    }
    if (language === 'hinglish') {
      return 'Main ek AI hoon. Jab dimaag rukta nahi aur tension badhti hai, toh pehle body ko thoda settle karna madad karta hai. Ek gehri saans lein—abhi sabse zyada kis baat ki chinta satari hai?';
    }
    return "I'm an AI, and I'm with you. When thoughts keep racing, trying to solve everything at once makes it louder. Let's slow down—what is the single worry sitting loudest in your mind right now?";
  }

  // Procrastination / task initiation / studies / exams
  if (/\b(procrastin|can't start|cant start|cannot start|overwhelmed|padhai|backlog|exam|exams|study|studies|assignment|fail)\b/.test(lower)) {
    if (language === 'hi') {
      return 'मैं एक AI हूँ। पूरा सिलेबस या काम एक साथ देखने पर दिमाग रुक सा जाता है—यह आलस्य नहीं, दबाव की प्रतिक्रिया है। अगर आज सिर्फ 5 मिनट के लिए एक बहुत छोटा हिस्सा चुनना हो (जैसे एक पन्ना या दो प्रश्न), तो वह क्या होगा?';
    }
    if (language === 'hinglish') {
      return 'Main ek AI hoon. Poora syllabus ya kaam ek saath dekh kar brain freeze hona laziness nahi, overwhelm hota hai. Agar aaj sirf 5 minute ke liye ek bilkul chhota step chunein—jaise ek page kholna ya do sawaal dekhna—toh woh kya hoga?';
    }
    return "I'm an AI, and I hear how much pressure you're carrying. Staring at a huge workload makes anyone freeze—that's overwhelm, not laziness. If you didn't have to finish it tonight and only picked one tiny 5-minute piece, what could that be?";
  }

  // Loneliness / making friends
  if (/\b(lonely|alone|friend|friends|no one|akela|akele|akeli|left out|isolated)\b/.test(lower)) {
    if (language === 'hi') {
      return 'मैं एक AI हूँ। नए माहौल में अकेलापन महसूस होना आम है, और आप इसमें अकेले नहीं हैं। आज किसी एक परिचित या कैंपस क्लब से बस छोटा सा संपर्क करने का सोचें।';
    }
    if (language === 'hinglish') {
      return 'Main ek AI hoon. Campus mein akela mehsoos hona bahut common hai. Aaj kisi ek classmate ya campus club ko bas ek chhota "hi" ya chai ke liye poochne ka try karein?';
    }
    return "I'm an AI, and I hear how isolating that feels. Wanting real company is human—AI isn't a replacement for it. Could we pick one low-pressure campus club or one classmate you could message about notes or chai today?";
  }

  // FOMO / comparison / self-worth
  if (/\b(fomo|better than me|useless|not good enough|comparison|everyone else)\b/.test(lower)) {
    return language === 'hi'
      ? 'मैं एक AI हूँ। दूसरों की बाहरी तस्वीर से अपनी अंदरूनी थकान की तुलना करना बहुत तकलीफ़देह होता है। आज अपने लिए थोड़ा नरम रहें—आप जितना देख पा रहे हैं, उससे कहीं ज़्यादा लोग चुपचाप जूझ रहे हैं।'
      : language === 'hinglish'
        ? 'Main ek AI hoon. Doosron ki highlight reel se apni thakan compare karna kaafi bhaari padta hai. Aaj khud par thoda narm rahein—har koi jitna dikhata hai usse kahin zyada andar se struggle kar raha hota hai.'
        : "I'm an AI. Comparing your hardest moments to everyone else's highlight reel is exhausting and unfair to you. Would taking a short break from social feeds tonight give you a little breathing room?";
  }

  // Sleep / late night
  if (/\b(sleep|insomnia|4 am|4am|awake|neend|raat)\b/.test(lower)) {
    return language === 'hi'
      ? 'मैं एक AI हूँ। नींद न आने पर ज़बरदस्ती सोने की कोशिश और झुंझलाहट बढ़ाती है। अगर 20 मिनट में नींद न आए तो हल्की रोशनी में उठकर पानी पिएँ और स्क्रीन दूर रखें।'
      : language === 'hinglish'
        ? 'Main ek AI hoon. Jab neend na aaye toh zabardasti sone ki koshish aur frustration badhati hai. Agar 20 minute mein neend na aaye toh uth kar thoda paani piyein aur phone side rakh dein.'
        : "I'm an AI. Forcing yourself to sleep when your mind is wired usually makes it harder. If sleep isn't coming, try putting the screen down, drinking some water, and resting your eyes without checking the clock.";
  }

  if (language === 'hi') {
    return isFollowUp
      ? 'मैं सुन रहा हूँ। इसे थोड़ा और खोलकर बताएं—इस समय आप किस चीज़ से सबसे ज़्यादा जूझ रहे हैं, या क्या आप अभी किसी शांत गतिविधि (जैसे साँस लेने का अभ्यास) को आज़माना चाहेंगे?'
      : 'मैं एक AI हूँ, और मैं ध्यान से सुन रहा हूँ। इस समय सबसे भारी हिस्सा क्या लग रहा है? हम इसे एक छोटे, संभालने योग्य कदम में बाँट सकते हैं।';
  }
  if (language === 'hinglish') {
    return isFollowUp
      ? 'Main dhyan se sun raha hoon. Thoda aur batayein—is waqt sabse mushkil kya lag raha hai, ya kya hum ek chhota grounding ya 5-minute step saath mein sochein?'
      : 'Main ek AI hoon, aur main dhyan se sun raha hoon. Is waqt sabse zyada bhaari kya lag raha hai? Hum isse ek chhote step mein tod sakte hain.';
  }
  return isFollowUp
    ? "I'm still listening. Tell me a little more about what feels hardest right now—or if you'd rather not type much, we can try a 1-minute breathing reset in Learn or look at who you can talk to on campus."
    : "I'm an AI, and I'm listening. What feels like the heaviest part right now? Tell me in whatever words come easiest, and we can pick one small step for today.";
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
  if (/\b(down|sad|low|empty|lonely|friend|akela|udaas)\b/.test(lower)) {
    return language === 'hi'
      ? 'किसी दोस्त या घर पर बस "क्या चल रहा है?" मैसेज भेजें, या 10 मिनट ताज़ी हवा में टहलें।'
      : language === 'hinglish'
        ? 'Kisi dost ya roommate ko ek chhota text bhejein: "Chai pe chaloge?" ya 10 minute bahar walk karein.'
        : 'Text one friend or family member you trust, or step outside for 10 minutes of fresh air.';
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
