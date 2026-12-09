import express from 'express';
import { REVIEWED_ARTICLES } from '../data/articles.js';
import { scoreSelfTest, CLINICIAN_APPROVED_URGENT_REPLIES } from '../safety.js';

export function createContentRouter() {
  const router = express.Router();

  /**
   * F5 & F10: Clinician/doctor-reviewed articles with reviewer & date metadata.
   */
  router.get('/articles', (req, res) => {
    const lang = ['en', 'hi', 'hinglish'].includes(req.query.lang) ? req.query.lang : 'en';
    res.json({
      articles: REVIEWED_ARTICLES.map((a) => ({
        id: a.id,
        slug: a.slug,
        topic: a.topic,
        title: a.title[lang] || a.title.en,
        summary: a.summary[lang] || a.summary.en,
        body: a.body[lang] || a.body.en,
        sourceOrg: a.sourceOrg || '',
        sourceUrl: a.sourceUrl || '',
        reviewerName: a.reviewerName,
        reviewerRole: a.reviewerRole,
        reviewedAt: a.reviewedAt,
      })),
    });
  });

  /**
   * F12: Short self-tests (PHQ-9, GAD-7, 3-item UCLA).
   * Non-diagnostic screening with plain-word next steps.
   * Any answer > 0 on PHQ-9 item 9 triggers urgent help immediately.
   */
  router.post('/selftest', (req, res) => {
    const { testId, answers, language = 'en' } = req.body || {};
    const lang = ['en', 'hi', 'hinglish'].includes(language) ? language : 'en';
    try {
      const result = scoreSelfTest(testId, answers);
      const urgentMessage = result.urgent
        ? (CLINICIAN_APPROVED_URGENT_REPLIES[lang] || CLINICIAN_APPROVED_URGENT_REPLIES.en).message
        : null;

      res.json({
        ...result,
        openUrgentModal: result.urgent,
        urgentMessage,
        plainExplanation: explainBand(result, lang),
      });
    } catch (err) {
      res.status(400).json({ error: err.message });
    }
  });

  return router;
}

function explainBand(result, lang) {
  if (result.urgent) {
    return lang === 'hi'
      ? 'आपने स्वयं को नुकसान या मृत्यु से जुड़े प्रश्न पर उत्तर दिया है। कृपया अभी किसी असली व्यक्ति से बात करें—नीचे Tele-MANAS 14416 या 112 देखें।'
      : lang === 'hinglish'
        ? 'Aapne self-harm wale sawaal par answer diya hai. Please abhi ek real insaan se baat karein—Tele-MANAS 14416 ya 112 par call karein.'
        : 'Because you answered above "Not at all" on the self-harm question, please reach a real person right now via Tele-MANAS 14416 or 112.';
  }

  if (result.testId === 'ucla3') {
    if (result.band === 'high') {
      return lang === 'hi'
        ? 'यह स्क्रीनिंग बताती है कि आप इन दिनों काफी अकेलापन महसूस कर रहे हैं। यह कोई निदान नहीं है। कैंपस क्लब या काउंसलर से जुड़ना एक अच्छा अगला कदम हो सकता है।'
        : 'This screening suggests you have been feeling quite isolated lately. It is not a diagnosis. Trying a hobby group, calling someone from home, or booking an affordable online session could help.';
    }
    return lang === 'hi'
      ? 'आपका स्कोर कम से मध्यम अकेलापन दिखाता है। यह कोई निदान नहीं है—अपने परिचितों से जुड़े रहें।'
      : 'Your score suggests low to moderate loneliness right now. This is a check-in, not a diagnosis.';
  }

  if (result.testId === 'selfImage') {
    if (result.band === 'harsh_self_criticism') {
      return lang === 'hi'
        ? 'आप इन दिनों खुद के प्रति काफी सख्त महसूस कर रहे हैं। यह निदान नहीं है—मिरर अभ्यास और एक काउंसलर से बात करना आत्म-दया बढ़ाने में मदद कर सकता है।'
        : 'You seem to be carrying a lot of harsh self-criticism right now. This is a reflection check, not a diagnosis—trying the Mirror Affirmation activity or sharing this in a Therapist Session Report could be a gentle next step.';
    }
    if (result.band === 'mixed_self_view') {
      return 'Your self-image feels a little unsteady lately—some days kinder, some days harder. Try the Mirror & Daily Affirmation activity or the ABC Thought Challenge in Toolkit.';
    }
    return 'Your self-image feels fairly steady right now. Keep treating yourself with the same patience you would offer a close friend.';
  }

  if (result.band === 'severe' || result.band === 'moderately_severe') {
    return lang === 'hi'
      ? 'यह स्क्रीनिंग काफी अधिक तनाव/उदासी दिखाती है। यह कोई निदान नहीं है—कृपया कॉलेज काउंसलर, थेरेपिस्ट या डॉक्टर से बात करें।'
      : 'This screening shows heavy symptoms right now. It is not a medical diagnosis, and talking with a college counsellor, therapist, or doctor is strongly recommended.';
  }
  if (result.band === 'moderate') {
    return lang === 'hi'
      ? 'यह मध्यम स्तर का संकेत है। यह निदान नहीं है—अपने कॉलेज काउंसलर से मिलना मददगार हो सकता है।'
      : 'This screening shows moderate strain. It is not a diagnosis—booking a visit with your college counsellor or trying a 5-day guide is a practical next step.';
  }
  return lang === 'hi'
    ? 'यह हल्का या न्यूनतम स्तर दिखाता है। यह निदान नहीं है—टूलकिट और नींद/मूड लॉग का उपयोग करते रहें।'
    : 'This screening is in the minimal to mild range. It is not a diagnosis—keep checking in with yourself and use the offline toolkit whenever helpful.';
}
