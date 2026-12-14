import express from 'express';
import { findCollege } from '../data/colleges.js';
import { filterReferrals, REFERRALS } from '../data/referrals.js';
import { verifyToken } from '../crypto.js';

export function createHelpRouter(store) {
  const router = express.Router();

  /**
   * F7 + Campus Help Map: Works both signed in and anonymously (help is always free & accessible).
   */
  router.get('/', (req, res) => {
    const { type = '', city = '', cost = '', language = '', area = '', lat = '', lon = '', collegeCode = '' } = req.query;

    let resolvedCode = String(collegeCode || '').trim().toUpperCase();
    const auth = req.headers.authorization || '';
    if (!resolvedCode && auth.startsWith('Bearer ')) {
      const claims = verifyToken(auth.slice(7).trim());
      if (claims?.collegeCode) resolvedCode = claims.collegeCode;
    }

    const college = resolvedCode ? findCollege(resolvedCode) : null;
    const referrals = filterReferrals({ type, city, cost, language, area, lat, lon });
    const cities = Array.from(new Set(REFERRALS.map((r) => r.city))).sort();

    res.json({
      helplines: REFERRALS.filter((r) => r.type === 'helpline'),
      campusMap: college ? { collegeName: college.name, city: college.city, ...college.helpMap } : null,
      referrals,
      cities,
      whoToSee: [
        {
          who: 'Counsellor',
          helpsWith: 'A specific current problem, usually short term (exam pressure, friendships, adjusting to hostel).',
          goWhen: 'It is affecting daily life.',
        },
        {
          who: 'Therapist or clinical psychologist',
          helpsWith: 'Deeper or long-running patterns (low mood, persistent anxiety, past trauma).',
          goWhen: 'It keeps returning or lasts months.',
        },
        {
          who: 'Psychiatrist',
          helpsWith: 'Medical diagnosis and medicines.',
          goWhen: 'Symptoms are severe or a doctor/therapist recommends medical review.',
        },
      ],
    });
  });

  router.post('/referral-opened', (req, res) => {
    const auth = req.headers.authorization || '';
    if (auth.startsWith('Bearer ')) {
      const claims = verifyToken(auth.slice(7).trim());
      if (claims?.userId && claims?.collegeCode) {
        store.recordEvent({
          collegeCode: claims.collegeCode,
          userId: claims.userId,
          eventType: 'referral_opened',
        });
      }
    }
    res.json({ ok: true });
  });

  return router;
}
