import express from 'express';
import { findCollege, COLLEGES } from '../data/colleges.js';
import { signToken } from '../crypto.js';
import { requireAuth } from '../middleware.js';

export function createAuthRouter(store) {
  const router = express.Router();

  router.get('/colleges', (_req, res) => {
    res.json({
      colleges: COLLEGES.map((c) => ({
        code: c.code,
        name: c.name,
        city: c.city,
        examStart: c.examStart,
        examEnd: c.examEnd,
      })),
    });
  });

  /**
   * F1 & F2: Sign up with college code, nickname, 18+ age check, and plain-language AI & privacy consent.
   */
  router.post('/join', (req, res) => {
    const { collegeCode, nickname, isAdult, consentAccepted, language } = req.body || {};

    if (!isAdult) {
      return res.status(403).json({
        error: 'The Nriti pilot is strictly for college students aged 18 and older.',
        code: 'UNDER_18_BLOCKED',
      });
    }

    if (!consentAccepted) {
      return res.status(400).json({
        error: 'Please accept the AI and privacy limits before entering.',
        code: 'CONSENT_REQUIRED',
      });
    }

    const college = findCollege(collegeCode || 'INDEPENDENT');
    if (!college) {
      return res.status(404).json({
        error: 'College code not recognised. Try PILOT01, PILOT02, DEMO18, or continue privately without a college.',
        code: 'INVALID_COLLEGE_CODE',
      });
    }

    const validLang = ['en', 'hi', 'hinglish'].includes(language) ? language : 'en';
    const user = store.createUser({
      collegeCode: college.code,
      nickname: String(nickname || '').slice(0, 40) || 'friend',
      isAdultVerified: true,
      language: validLang,
    });

    const token = signToken({
      userId: user.id,
      collegeCode: user.collegeCode,
      nickname: user.nickname,
      language: user.language,
    });

    res.status(201).json({
      token,
      user: {
        id: user.id,
        nickname: user.nickname,
        collegeCode: user.collegeCode,
        language: user.language,
        examSeasonMode: user.examSeasonMode,
        activeDays: user.activeDays,
      },
      college: {
        code: college.code,
        name: college.name,
        city: college.city,
        examStart: college.examStart,
        examEnd: college.examEnd,
      },
    });
  });

  router.get('/session', requireAuth(store), (req, res) => {
    const college = findCollege(req.user.collegeCode);
    res.json({
      user: {
        id: req.user.id,
        nickname: req.user.nickname,
        collegeCode: req.user.collegeCode,
        language: req.user.language,
        examSeasonMode: req.user.examSeasonMode,
        activeDays: req.user.activeDays,
      },
      college: college
        ? {
            code: college.code,
            name: college.name,
            city: college.city,
            examStart: college.examStart,
            examEnd: college.examEnd,
          }
        : null,
    });
  });

  return router;
}
