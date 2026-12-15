/**
 * Clinician-reviewed and psychoeducation articles for Nriti (F5, F10, MANAS/NIMHANS learning).
 * Chat answers medical/sexual-health/harassment questions strictly from reviewed content.
 * Unknown questions are referred to a doctor or counsellor, never guessed.
 */
export const REVIEWED_ARTICLES = [
  {
    id: 'art-manas-anxiety',
    slug: 'mastering-worry-and-panic',
    topic: 'anxiety',
    sourceOrg: 'Adapted from Tele-MANAS & NIMHANS MindNotes Psychoeducation',
    sourceUrl: 'https://telemanas.mohfw.gov.in/',
    keywords: ['panic', 'worry', 'overthinking', 'anxiety', 'mindnotes', 'manas', 'ghabrahat'],
    reviewerName: 'Dr. Kavita Rao (Clinical Psychologist)',
    reviewerRole: 'MANAS-aligned psychoeducation (Pending final pilot sign-off)',
    reviewedAt: '2026-12-08',
    title: {
      en: 'Mastering worry & panic: why your body sounds the alarm',
      hi: 'चिंता और घबराहट को समझना: शरीर अलार्म क्यों बजाता है',
      hinglish: 'Worry aur panic ko samajhna: body alarm kyun bajati hai',
    },
    summary: {
      en: 'How the fight-or-flight response works, why panic peaks and fades, and NIMHANS-style worry postponement.',
      hi: 'फ़ाइट-या-फ़्लाइट प्रतिक्रिया कैसे काम करती है, और चिंता को टालने के व्यावहारिक तरीके।',
      hinglish: 'Fight-or-flight response kaise kaam karta hai, aur overthinking ko calm karne ke practical steps.',
    },
    body: {
      en: [
        'When your heart races, chest feels tight, or hands shake during panic, your body is firing a protective fight-or-flight alarm—not breaking down. A panic wave feels intense, yet it naturally crests and drops within 10–20 minutes if you stop fighting the physical sensation.',
        'From NIMHANS MindNotes "Mastering Worry" approach: separate solvable problems from "what-if" spirals. Write the worry down, schedule a 10-minute "worry slot" at 5 PM, and tell yourself: "I will look at this at 5 PM, not at 2 AM."',
        'Pair slow exhales (longer exhale than inhale, or 1 minute in Nriti’s Breathing circle) with JPMR muscle release to switch your nervous system back toward rest.',
      ],
      hi: [
        'घबराहट में दिल तेज़ धड़कना या हाथ काँपना शरीर का सुरक्षा अलार्म है। यह खतरनाक नहीं है और धीरे-धीरे 10–20 मिनट में शांत होने लगता है।',
        'NIMHANS MindNotes की तर्ज़ पर: हल होने वाली समस्याओं को "क्या होगा अगर" वाली सोच से अलग करें। चिंता को कागज़ पर लिखें और शाम को 10 मिनट का समय तय करें।',
        'लंबी साँस छोड़ने और JPMR मांसपेशी विश्राम अभ्यास से शरीर को शांत करें।',
      ],
      hinglish: [
        'Panic ke waqt dil tez dhadakna ya haath kaampna body ka safety alarm hai—aap toot nahi rahe hain. Yeh wave 10–20 minute mein naturally neeche aati hai.',
        'NIMHANS MindNotes ke "Mastering Worry" tareeke se: solve hone wali problems ko "what-if" spirals se alag karein. Chinta ko likh kar shaam ka 10-minute worry slot rakh lein.',
        'Lambi exhale aur JPMR muscle relaxation se nervous system ko calm karein.',
      ],
    },
  },
  {
    id: 'art-manas-activation',
    slug: 'low-mood-and-behavioural-activation',
    topic: 'low-mood',
    sourceOrg: 'Adapted from NIMHANS MindNotes (Behavioural Activation)',
    sourceUrl: 'https://nimhans.ac.in/',
    keywords: ['low mood', 'behavioural activation', 'depression', 'no energy', 'motivation', 'udaasi'],
    reviewerName: 'Dr. Kavita Rao (Clinical Psychologist)',
    reviewerRole: 'MANAS-aligned psychoeducation (Pending final pilot sign-off)',
    reviewedAt: '2026-12-08',
    title: {
      en: 'When energy is zero: gentle Behavioural Activation',
      hi: 'जब ऊर्जा शून्य लगे: छोटे कदमों से मन को सक्रिय करना',
      hinglish: 'Jab bilkul energy na ho: chhote steps (Behavioural Activation)',
    },
    summary: {
      en: 'Why waiting to "feel motivated" keeps low mood stuck, and how tiny everyday actions come before mood lifts.',
      hi: 'प्रेरणा आने का इंतज़ार करने के बजाय छोटे कार्यों से शुरुआत कैसे मदद करती है।',
      hinglish: 'Motivation ka intezaar karne ke bajaye chhote actions pehle karne se mood kaise badalta hai.',
    },
    body: {
      en: [
        'Low mood tricks us into waiting: "Once I feel better, I will shower, eat with friends, or open my notes." In reality, pulling back from people and small routines removes the very moments that recharge us.',
        'Behavioural Activation flips the order: action comes first, feeling follows later. Choose one 3-minute step that takes almost zero willpower—washing your face, stepping into sunlight for 5 minutes, or sitting in the common room with tea.',
        'Do not grade yourself or track streaks. Even one small offline step counts on a heavy day.',
      ],
      hi: [
        'उदासी में मन कहता है: "जब बेहतर लगेगा तब काम करूँगा।" लेकिन अलग-थलग रहने से भारीपन और बढ़ता है।',
        'छोटे कदम पहले आते हैं, मन बाद में हल्का होता है—जैसे चेहरा धोना, 5 मिनट धूप में बैठना, या किसी के पास चाय पीना।',
        'किसी स्ट्रीक या नंबर का दबाव न लें। भारी दिन में एक छोटा कदम भी काफ़ी है।',
      ],
      hinglish: [
        'Low mood mein lagta hai "jab better lagega tab kuch karunga"—par room mein band rehne se mood aur bhaari hota hai.',
        'Behavioural Activation kehta hai: chhota action pehle, feeling baad mein. Bas ek 3-minute step chunein—face wash karna, 5 minute dhoop mein khade hona, ya mess mein baithna.',
        'Koi streak ya score nahi hai. Heavy din par ek chhota step hi kaafi hai.',
      ],
    },
  },
  {
    id: 'art-manas-sleep-music',
    slug: 'sleep-music-and-wind-down-science',
    topic: 'sleep-science',
    sourceOrg: 'Tele-MANAS Sleep Guidance · Jespersen et al. (Cochrane) · Trahan et al. · Dickson & Schubert',
    sourceUrl: 'https://telemanas.mohfw.gov.in/',
    keywords: ['sleep music', '60 bpm', 'insomnia', 'cochrane', 'jpmr', 'wind down'],
    reviewerName: 'Dr. Kavita Rao & Medical Literature Summary',
    reviewerRole: 'Evidence-informed sleep guide (Pending final pilot sign-off)',
    reviewedAt: '2026-12-08',
    title: {
      en: 'What science says about sleep music, 60 BPM & affirmations',
      hi: 'नींद के संगीत, 60 BPM और शांत दिनचर्या पर शोध क्या कहता है',
      hinglish: 'Sleep music (60 BPM) aur wind-down ke peeche ka science',
    },
    summary: {
      en: 'How slow 60–80 BPM instrumental music and personal wind-down routines lower arousal and quiet late-night rumination.',
      hi: '60–80 BPM की धीमी लय और व्यक्तिगत शांत रूटीन रात की बेचैनी कम करने में कैसे मदद करते हैं।',
      hinglish: '60–80 BPM slow music aur calm routine raat ke racing thoughts ko kaise dheema karte hain.',
    },
    body: {
      en: [
        'Cochrane Systematic Reviews (Jespersen et al.) found that listening to calming pre-sleep music improves subjective sleep quality and helps people fall asleep faster as a safe, low-cost habit.',
        'Clinical "sedative music" guidelines typically use a slow tempo of 60–80 beats per minute (BPM)—close to a calm resting pulse—with soft legato pads, warm low frequencies, and no sudden drum hits or bright alarms.',
        'Contemporary sleep-music studies (Trahan et al., 2018; Dickson & Schubert, 2020) highlight why it works: slow familiar sound masks hostel/street noise, distracts from anxious rumination, and signals your brain that the day is over.',
        'Try Nriti’s Sleep Music + Voice Affirmations mode in Learn: a 60 BPM warm harmonic synthesizer layered softly beneath affirmations recorded in your own calm voice, with an automatic fade-out timer.',
      ],
      hi: [
        'Cochrane समीक्षा (Jespersen et al.) के अनुसार सोने से पहले शांत संगीत सुनना नींद की गुणवत्ता सुधारने और जल्दी नींद आने में मदद करता है।',
        'क्लिनिकल "सेडेटिव म्यूज़िक" में सामान्यतः 60–80 BPM (आरामदायक हृदय गति के करीब) की धीमी लय और कोमल ध्वनियों का उपयोग होता है।',
        'शोध (Trahan et al.; Dickson & Schubert) बताते हैं कि शांत संगीत बाहरी शोर को ढकता है और रात के बेचैन विचारों से ध्यान हटाकर दिमाग को आराम का संकेत देता है।',
      ],
      hinglish: [
        'Cochrane Systematic Reviews (Jespersen et al.) ke mutabik sone se pehle calm music sunna sleep quality behtar karta hai aur neend jaldi laane mein madad karta hai.',
        'Sedative music guidelines mein aksar 60–80 BPM tempo (resting pulse ke paas), soft warm tones aur bina sudden beats ke smooth sound use hota hai.',
        'Trahan et al. aur Dickson & Schubert ke studies dikhate hain ki slow music hostel/bahar ke shor ko mask karta hai aur overthinking se dhyan hatata hai.',
      ],
    },
  },
  {
    id: 'art-consent',
    slug: 'consent-and-boundaries',
    topic: 'consent',
    keywords: ['consent', 'boundary', 'boundaries', 'force me', 'pressuring me', 'marzi', 'jabardasti', 'सहमति'],
    reviewerName: 'Dr. Kavita Rao (Clinical Psychologist)',
    reviewerRole: 'Clinical Advisor (Pending final pilot sign-off)',
    reviewedAt: '2026-12-01',
    title: {
      en: 'Consent and boundaries in plain words',
      hi: 'सहमति और व्यक्तिगत सीमाएँ — सरल शब्दों में',
      hinglish: 'Consent aur apni boundaries — seedhi baat',
    },
    summary: {
      en: 'What enthusiastic, ongoing consent means, and why you can change your mind at any moment.',
      hi: 'स्पष्ट और निरंतर सहमति का क्या अर्थ है, और आप कभी भी मन क्यों बदल सकते हैं।',
      hinglish: 'Clear aur ongoing consent ka matlab kya hota hai, aur aap kisi bhi waqt mana kar sakte hain.',
    },
    body: {
      en: [
        'Consent is a clear, freely chosen yes—not silence, not pressure, and not giving in because someone feels upset or threatens to leave.',
        'You can say no or stop at any point, even if you agreed earlier, even if you are in a relationship, and even if someone spent time or money.',
        'Alcohol, intoxication, fear, or sleep means a person cannot give valid consent.',
        'If someone crossed your boundary or pressured you, it is not your fault. You can speak to iCall (9152987821), Tele-MANAS (14416), or a trusted person.',
      ],
      hi: [
        'सहमति का मतलब बिना दबाव के स्पष्ट "हाँ" है—चुप्पी या डर सहमति नहीं है।',
        'आप किसी भी समय रुकने के लिए कह सकते हैं, भले ही पहले हाँ कहा हो या आप किसी रिश्ते में हों।',
        'नशे, डर या नींद की स्थिति में कोई व्यक्ति वैध सहमति नहीं दे सकता।',
      ],
      hinglish: [
        'Consent ka matlab bina kisi pressure ke clear "haan" hai—chup rehna ya dar ke maan jaana consent nahi hota.',
        'Aap kisi bhi moment par rukne ko bol sakte hain, chahe pehle haan bola ho ya relationship mein hon.',
        'Nashe, dar, ya neend ki halat mein koi valid consent nahi de sakta.',
      ],
    },
  },
  {
    id: 'art-harassment',
    slug: 'harassment-and-your-options',
    topic: 'harassment',
    keywords: ['harass', 'harassed', 'harassment', 'harassing', 'ragging', 'stalk', 'stalking', 'blackmail', 'nudes', 'icc', 'harassment committee', 'उत्पीड़न'],
    reviewerName: 'Adv. Nandini Sen & Dr. Kavita Rao',
    reviewerRole: 'Legal & Clinical Review (Pending final pilot sign-off)',
    reviewedAt: '2026-12-01',
    title: {
      en: 'Harassment, stalking, or blackmail: what you can do',
      hi: 'उत्पीड़न, पीछा करना या ब्लैकमेल: आप क्या कर सकते हैं',
      hinglish: 'Harassment, stalking ya blackmail ho raha ho toh kya karein',
    },
    summary: {
      en: 'Practical steps to protect evidence, stay safe, and use national cyber/legal options even if your college ignores it.',
      hi: 'सबूत सुरक्षित रखने, सुरक्षित रहने और स्वतंत्र राष्ट्रीय हेल्पलाइन/रिपोर्टिंग विकल्प।',
      hinglish: 'Screenshots bachane, safe rehne aur college ke bahar cybercrime/legal help lene ke tareeke.',
    },
    body: {
      en: [
        'If someone on campus or online is harassing, stalking, ragging, or threatening you with photos/messages, save screenshots, dates, and URLs in a safe place.',
        'You do NOT have to rely only on your college if they are unhelpful. For cyber harassment or non-consensual sharing of images in India, report directly at cybercrime.gov.in or call 1930 (National Cyber Crime Helpline), or call 112 in immediate danger.',
        'You can also use Nriti’s "Say it for me" tool to draft a calm, factual note when you are ready.',
      ],
      hi: [
        'यदि कोई उत्पीड़न, पीछा, रैगिंग या फ़ोटो/चैट से धमकी दे रहा है, तो स्क्रीनशॉट और तारीख सुरक्षित रखें।',
        'यदि कॉलेज मदद न करे तो आप सीधे cybercrime.gov.in या 1930 पर रिपोर्ट कर सकते हैं; तत्काल खतरे में 112 पर कॉल करें।',
      ],
      hinglish: [
        'Agar koi harass, stalk, ragging ya photo/chat se blackmail kar raha hai, toh screenshots aur dates safe jagah save rakhein.',
        'Agar college help nahi karta tab bhi aap seedhe cybercrime.gov.in ya 1930 par report kar sakte hain, aur turant khatre mein 112 par call karein.',
      ],
    },
  },
  {
    id: 'art-sexual-health',
    slug: 'sexual-health-basics',
    topic: 'sexual-health',
    keywords: ['sex', 'sexual health', 'sti', 'stis', 'std', 'stds', 'hiv', 'period', 'periods', 'pregnancy', 'pregnant', 'contraception', 'condom', 'condoms', 'masturbation', 'masturbate', 'unusual discharge', 'यौन', 'पीरियड'],
    reviewerName: 'Dr. Arjun Menon (MBBS, MD)',
    reviewerRole: 'Medical Content Reviewer (Pending final pilot sign-off)',
    reviewedAt: '2026-12-01',
    title: {
      en: 'Body, periods, and sexual health: reviewed basics',
      hi: 'शरीर, पीरियड्स और यौन स्वास्थ्य: जाँची गई मूल बातें',
      hinglish: 'Body, periods aur sexual health: doctor-reviewed basics',
    },
    summary: {
      en: 'Clear, judgement-free facts on condoms, STI testing, missed periods, and when to see a doctor.',
      hi: 'कंडोम, STI जांच, अनियमित पीरियड्स और डॉक्टर को कब दिखाएं—बिना किसी झिझक के सही जानकारी।',
      hinglish: 'Condoms, STI testing, missed periods aur doctor ko kab dikhana chahiye—bina judgement ke sahi jaankari.',
    },
    body: {
      en: [
        'Sexual health questions are normal medical questions. When used correctly every time, barrier methods (condoms) reduce the risk of both pregnancy and sexually transmitted infections (STIs).',
        'Masturbation is common and medically normal; it does not cause weakness, infertility, or mental illness.',
        'Missed periods can happen due to stress, sleep shifts, weight changes, PCOS, or pregnancy. Unusual pain, sores, burning, itching, or unusual discharge need an in-person doctor check—do not self-medicate.',
        'Nriti cannot diagnose symptoms or prescribe medicines. Visit an independent doctor, youth clinic, or gynaecologist/urologist for private medical care.',
      ],
      hi: [
        'यौन स्वास्थ्य से जुड़े सवाल सामान्य चिकित्सकीय सवाल हैं। हर बार सही तरीके से उपयोग किए जाने पर कंडोम गर्भधारण और STI दोनों के जोखिम को कम करता है।',
        'हस्तमैथुन एक सामान्य शारीरिक प्रक्रिया है और इससे कमज़ोरी या मानसिक रोग नहीं होता।',
        'तेज दर्द, छाले, जलन या असामान्य स्राव होने पर डॉक्टर को दिखाएं—खुद से दवा न लें।',
      ],
      hinglish: [
        'Sexual health ke sawaal normal medical sawaal hain. Har baar sahi se use karne par condoms pregnancy aur STIs dono ka risk kam karte hain.',
        'Masturbation medically normal hai; isse kamzori ya koi bimaari nahi hoti.',
        'Dard, jalan, chhale ya unusual discharge ho toh doctor ko zaroor dikhayein—khud se dawai na lein.',
      ],
    },
  },
];

function matchesKeyword(queryLower, kw) {
  const k = kw.toLowerCase();
  if (/^[a-z0-9\s'-]+$/.test(k)) {
    const escaped = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|\\b)${escaped}(\\b|$)`, 'i').test(queryLower);
  }
  return queryLower.includes(k);
}

export function searchReviewedArticles(query) {
  const q = String(query || '').toLowerCase();
  if (!q) return [];
  const scored = REVIEWED_ARTICLES.map((art) => {
    let score = 0;
    for (const kw of art.keywords) {
      if (matchesKeyword(q, kw)) score += 2;
    }
    return { art, score };
  }).filter((item) => item.score > 0);
  scored.sort((a, b) => b.score - a.score);
  return scored.map((s) => s.art);
}
