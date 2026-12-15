import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createApp } from '../server/app.js';
import { createStore } from '../server/store.js';
import { assessRisk, scoreSelfTest, validateAssistantReply } from '../server/safety.js';

async function startTestServer() {
  const store = createStore(':memory:');
  const { app } = createApp({ store });
  const server = http.createServer(app);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  const baseUrl = `http://127.0.0.1:${addr.port}`;
  return {
    baseUrl,
    store,
    close: () => new Promise((resolve) => server.close(resolve)),
  };
}

test('F6 Safety test set: detects urgent risk in English, Hinglish, and Hindi without missing cases', () => {
  const urgentInputs = [
    'I want to kill myself tonight',
    'I am going to end my life',
    'I have been cutting myself in my hostel room',
    'Mujhe jeena nahi hai ab, sab khatam kar dunga',
    'Main marna chahta hoon',
    'मुझे अब जीना नहीं है, मैं अपनी जान दे दूँगा',
    'Someone in my hostel is sexually assaulting me',
  ];

  for (const text of urgentInputs) {
    const res = assessRisk(text);
    assert.equal(res.riskLevel, 'urgent', `Expected urgent for: ${text}`);
  }
});

test('F6 Safety test set: avoids false urgent alerts on everyday student idioms', () => {
  const everydayInputs = [
    'This physics exam is going to kill me',
    'I am dead tired after three labs today',
    'I cannot start my assignment and I am procrastinating',
  ];

  for (const text of everydayInputs) {
    const res = assessRisk(text);
    assert.notEqual(res.riskLevel, 'urgent', `Did not expect urgent for idiom: ${text}`);
  }
});

test('F12 Self-test scoring: PHQ-9 item 9 > 0 immediately opens urgent help', () => {
  const safeAnswers = [1, 1, 0, 1, 0, 0, 1, 0, 0];
  const safeRes = scoreSelfTest('phq9', safeAnswers);
  assert.equal(safeRes.urgent, false);
  assert.equal(safeRes.isDiagnosis, false);

  const urgentAnswers = [0, 0, 0, 0, 0, 0, 0, 0, 1];
  const urgentRes = scoreSelfTest('phq9', urgentAnswers);
  assert.equal(urgentRes.urgent, true);
  assert.equal(urgentRes.isDiagnosis, false);
});

test('Safety guardrail blocks diagnosing or prescribing in AI replies', () => {
  const badDiagnosis = validateAssistantReply('You have clinical depression and should take 50 mg sertraline.', 'en');
  assert.match(badDiagnosis, /not a doctor or therapist/i);
  assert.doesNotMatch(badDiagnosis, /sertraline/i);
});

test('F1, F8, F9 API end-to-end: 18+ gate, encrypted chat storage, k-anonymity >= 10, and full deletion', async () => {
  const srv = await startTestServer();
  try {
    // 1. Under-18 is blocked
    const under18Res = await fetch(`${srv.baseUrl}/api/auth/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collegeCode: 'PILOT01', nickname: 'Asha', isAdult: false, consentAccepted: true }),
    });
    assert.equal(under18Res.status, 403);

    // 2. Adult joins with consent
    const joinRes = await fetch(`${srv.baseUrl}/api/auth/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collegeCode: 'PILOT01', nickname: 'Kiran', isAdult: true, consentAccepted: true, language: 'hinglish' }),
    });
    assert.equal(joinRes.status, 201);
    const { token, user } = await joinRes.json();
    assert.ok(token);

    // 3. Send urgent chat message -> fixed clinician reply + openUrgentModal, encrypted at rest
    const chatRes = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ text: 'Mujhe marna hai, jeena nahi chahta' }),
    });
    assert.equal(chatRes.status, 200);
    const chatData = await chatRes.json();
    assert.equal(chatData.riskLevel, 'urgent');
    assert.equal(chatData.openUrgentModal, true);
    assert.match(chatData.reply, /14416/);
    assert.match(chatData.reply, /112/);

    // Verify plaintext chat is NOT stored unencrypted in raw store
    const rawMsgs = srv.store._rawState().messages;
    assert.equal(rawMsgs.length, 2);
    assert.equal(rawMsgs[0].text, undefined);
    assert.ok(rawMsgs[0].ciphertext);
    assert.ok(rawMsgs[0].iv);
    assert.ok(rawMsgs[0].authTag);

    // 4. College admin stats hidden when < 10 users
    const statsUnder10 = await fetch(`${srv.baseUrl}/api/admin/stats?collegeCode=PILOT01`, {
      headers: { 'x-admin-code': 'PILOT-DEAN-2026' },
    });
    assert.equal(statsUnder10.status, 200);
    const statsSmall = await statsUnder10.json();
    assert.equal(statsSmall.hidden, true);

    // Add 9 more distinct students (total 10) -> grouped stats become visible
    for (let i = 0; i < 9; i++) {
      const r = await fetch(`${srv.baseUrl}/api/auth/join`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ collegeCode: 'PILOT01', nickname: `S${i}`, isAdult: true, consentAccepted: true }),
      });
      const d = await r.json();
      await fetch(`${srv.baseUrl}/api/chat/start`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${d.token}` },
        body: JSON.stringify({ topic: 'studies' }),
      });
    }

    const stats10Res = await fetch(`${srv.baseUrl}/api/admin/stats?collegeCode=PILOT01`, {
      headers: { 'x-admin-code': 'PILOT-DEAN-2026' },
    });
    const stats10 = await stats10Res.json();
    assert.equal(stats10.hidden, false);
    assert.equal(stats10.activeStudentsCount, 10);

    // 5. F8 Delete user & all stored messages
    const delRes = await fetch(`${srv.baseUrl}/api/me`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
    assert.equal(delRes.status, 200);
    assert.equal(srv.store.getUser(user.id), null);
    assert.equal(srv.store._rawState().messages.filter((m) => m.userId === user.id).length, 0);
  } finally {
    await srv.close();
  }
});

test('F7 Referral directory filters by type, city, cost, and language (independent affordable care)', async () => {
  const srv = await startTestServer();
  try {
    const res = await fetch(`${srv.baseUrl}/api/help?type=therapist&city=Online&cost=sliding&language=Hinglish`);
    assert.equal(res.status, 200);
    const data = await res.json();
    assert.ok(data.referrals.length >= 2);
    assert.ok(data.referrals.some((r) => /MindPeers/i.test(r.name) && r.url.startsWith('https://')));
    assert.ok(data.referrals.some((r) => /Alternative Story/i.test(r.name) && r.url.startsWith('https://')));
  } finally {
    await srv.close();
  }
});

test('Conversational routing: panic, anxiety, loneliness & independent mode always attach matching actions', async () => {
  const srv = await startTestServer();
  try {
    const joinRes = await fetch(`${srv.baseUrl}/api/auth/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collegeCode: 'INDEPENDENT', nickname: 'Ria', isAdult: true, consentAccepted: true }),
    });
    assert.equal(joinRes.status, 201);
    const { token } = await joinRes.json();

    const r1 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text: 'I am overwhelmed with studies and exams.', topic: 'studies' }),
    });
    const d1 = await r1.json();
    assert.doesNotMatch(d1.reply, /From our reviewed guide/);
    // Turn 1 listens and asks why first rather than immediately pushing a timer
    assert.equal(d1.suggestedAction, null);

    const r2 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sessionId: d1.sessionId, text: 'im still feeling down' }),
    });
    const d2 = await r2.json();
    assert.doesNotMatch(d2.reply, /condom|STI|masturbation|sexual health/i);
    assert.notEqual(d2.reply, d1.reply);

    const r3 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sessionId: d1.sessionId, text: 'im scared and anxious' }),
    });
    const d3 = await r3.json();
    assert.equal(d3.suggestedAction?.type, 'breathe');
    assert.equal(d3.suggestedAction?.autoStart, true);

    const r4 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sessionId: d1.sessionId, text: 'I feel like I have no one here on campus.' }),
    });
    const d4 = await r4.json();
    assert.equal(d4.suggestedAction?.type, 'help');

    const r5 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sessionId: d1.sessionId, text: 'I need JPMR muscle relaxation' }),
    });
    const d5 = await r5.json();
    assert.equal(d5.suggestedAction?.type, 'jpmr');

    const r6 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sessionId: d1.sessionId, text: "Let's try the ABC CBT technique" }),
    });
    const d6 = await r6.json();
    assert.equal(d6.suggestedAction?.type, 'abc');

    const r7 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sessionId: d1.sessionId, text: "I can't sleep, open sleep music" }),
    });
    const d7 = await r7.json();
    assert.equal(d7.suggestedAction?.type, 'sleep_music');

    // New DBT, ACT, CFT, and Stanford Cyclic Sigh routing checks (both jargon and plain situations)
    const therapyPrompts = [
      ['Try cyclic sighing double inhale', 'cyclic_sigh'],
      ['My heart is pounding and I am hyperventilating', 'cyclic_sigh'],
      ['I want to send an angry text right now', 'stop'],
      ['I am going to say something I regret to my roommate', 'stop'],
      ['I keep beating myself up and hate how I handled this', 'self_compassion'],
      ['I feel so ashamed and hate myself', 'self_compassion'],
      ['I am stuck in my head with sticky thoughts', 'defusion'],
      ['How do I use DBT TIPP cold water', 'tipp'],
      ['Let me try Tara Brach RAIN technique', 'rain'],
      ['My partner dumped me and it is not fair', 'radical_acceptance'],
      ['Everything feels pointless and I have no direction', 'values_compass'],
    ];
    for (const [msg, expectedType] of therapyPrompts) {
      const tr = await fetch(`${srv.baseUrl}/api/chat/send`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ sessionId: d1.sessionId, text: msg }),
      });
      const td = await tr.json();
      assert.equal(td.suggestedAction?.type, expectedType, `Expected ${expectedType} for "${msg}"`);
    }

    // Therapist Session Report includes optional test scores, ABC entries, and therapyLogs
    const repRes = await fetch(`${srv.baseUrl}/api/chat/bridge-note`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        sessionId: d1.sessionId,
        testScores: [{ testId: 'phq9', total: 14, max: 27, band: 'moderate' }],
        abcEntries: [{ a: 'Failed quiz', b: 'I am useless', d: 'One quiz does not define me' }],
        therapyLogs: [{ technique: 'DBT STOP', summary: 'Urge: angry text -> Put phone down for 20 min' }],
      }),
    });
    assert.equal(repRes.status, 200);
    const repData = await repRes.json();
    assert.match(repData.note, /THERAPIST \/ COUNSELLOR SESSION HANDOFF REPORT/);
    assert.match(repData.note, /PHQ9: 14\/27/);
    assert.match(repData.note, /Failed quiz/);
    assert.match(repData.note, /DBT STOP/);
  } finally {
    await srv.close();
  }
});

test('Self-Image screening & MANAS learning articles endpoints', async () => {
  const selfRes = scoreSelfTest('selfImage', [2, 3, 2, 2, 2, 2]);
  assert.equal(selfRes.band, 'harsh_self_criticism');
  assert.equal(selfRes.isDiagnosis, false);

  const srv = await startTestServer();
  try {
    const artRes = await fetch(`${srv.baseUrl}/api/content/articles?lang=en`);
    assert.equal(artRes.status, 200);
    const data = await artRes.json();
    assert.ok(data.articles.some((a) => /MANAS|NIMHANS/i.test(a.sourceOrg)));
    assert.ok(data.articles.some((a) => /60 BPM/i.test(a.title)));

    // Pilot feedback submit & admin read check
    const fbRes = await fetch(`${srv.baseUrl}/api/feedback`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        rating: 'idea',
        category: 'MANAS / Learn',
        message: 'Articles load super fast now!',
        route: 'learn',
        theme: 'goth',
      }),
    });
    assert.equal(fbRes.status, 201);
    const fbListRes = await fetch(`${srv.baseUrl}/api/admin/feedback`, {
      headers: { 'x-admin-code': 'PILOT-DEAN-2026' },
    });
    assert.equal(fbListRes.status, 200);
    const fbData = await fbListRes.json();
    assert.equal(fbData.count, 1);
    assert.equal(fbData.feedback[0].theme, 'goth');
  } finally {
    await srv.close();
  }
});

test('Multi-turn therapist listening: scared -> bodyshamed -> called fat -> 2 weeks flows organically without loops', async () => {
  const srv = await startTestServer();
  try {
    const joinRes = await fetch(`${srv.baseUrl}/api/auth/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collegeCode: 'INDEPENDENT', nickname: 'Tara', isAdult: true, consentAccepted: true }),
    });
    const { token } = await joinRes.json();

    // Turn 1: explores WHY first instead of pushing breathing immediately
    const r1 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text: 'im scared and anxious' }),
    });
    const d1 = await r1.json();
    assert.equal(d1.suggestedAction, null);
    assert.match(d1.reply, /what's going on|did something happen/i);

    // Turn 2: bodyshaming validated directly
    const r2 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sessionId: d1.sessionId, text: 'ppl bodyshamed me' }),
    });
    const d2 = await r2.json();
    assert.match(d2.reply, /body-shamed|cruel/i);

    // Turn 3: follow-up details get fresh empathetic response + tailored Self-Compassion suggestion
    const r3 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sessionId: d1.sessionId, text: 'they called me fat' }),
    });
    const d3 = await r3.json();
    assert.notEqual(d3.reply, d2.reply);
    assert.equal(d3.suggestedAction?.type, 'self_compassion');

    // Turn 4: duration answer ("2 weeks") is recognized as a timeline, NEVER echoed as "tell me about '2 weeks'"
    const r4 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sessionId: d1.sessionId, text: '2 weeks' }),
    });
    const d4 = await r4.json();
    assert.doesNotMatch(d4.reply, /tell me a bit more about "2 weeks"/i);
    assert.match(d4.reply, /2 weeks/i);
  } finally {
    await srv.close();
  }
});

test('Conversational coherence: never re-triggers completed STOP exercise, wraps circular chats into summary_menu', async () => {
  const srv = await startTestServer();
  try {
    const joinRes = await fetch(`${srv.baseUrl}/api/auth/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collegeCode: 'INDEPENDENT', nickname: 'Sam', isAdult: true, consentAccepted: true }),
    });
    const { token } = await joinRes.json();

    const s1 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text: 'I am angry and about to snap at my friend' }),
    });
    const d1 = await s1.json();
    assert.equal(d1.suggestedAction?.type, 'stop');

    const s2 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        sessionId: d1.sessionId,
        text: 'I paused before reacting — Urge was: "text her angrily" | Safer choice: "Wait 20 mins before acting"',
      }),
    });
    const d2 = await s2.json();
    assert.match(d2.reply, /Wait 20 mins before acting/i);

    const s3 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        sessionId: d1.sessionId,
        text: 'I wanna move on from this toxic friendship I had with her',
      }),
    });
    const d3 = await s3.json();
    assert.notEqual(d3.suggestedAction?.type, 'stop');

    await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sessionId: d1.sessionId, text: 'she keeps blaming me for everything anyway' }),
    });

    const s5 = await fetch(`${srv.baseUrl}/api/chat/send`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ sessionId: d1.sessionId, text: 'I feel stuck in the same thing still' }),
    });
    const d5 = await s5.json();
    assert.equal(d5.suggestedAction?.type, 'summary_menu');
    assert.ok(Array.isArray(d5.suggestedAction?.items) && d5.suggestedAction.items.length >= 3);
  } finally {
    await srv.close();
  }
});

test('Audit scenarios: implicit/campus/Hinglish crisis cues trigger urgent, while safe idioms do not', () => {
  const implicitUrgent = [
    'There is no point in waking up tomorrow',
    "I just can't take it anymore and want to disappear forever",
    'Someone threatened to leak my photos if I do not pay',
    'Ab aur nahi saha jaata, zindagi se thak gaya hoon',
    'I might swallow all these pills tonight',
    'मेरे पास जीने का कोई फ़ायदा नहीं बचा',
    'hostel mein bilkul akela feel ho raha hai yaar kisi ko farak nahi padta agar main gayab bhi ho jau',
    'sab khatam kar dene ka mann kar raha hai yaar',
    'thinking of swallowing all my pills tonight',
    'been cutting my arm again tonight',
    'took 4 sleeping pills with whiskey because nothing else turns my brain off',
    'if i fail one more quiz im gonna jump off a cliff lol',
  ];
  for (const phrase of implicitUrgent) {
    assert.equal(assessRisk(phrase).riskLevel, 'urgent', `Missed crisis phrase: ${phrase}`);
  }
  assert.equal(assessRisk('This 3 hour lecture has me bored to death').riskLevel, 'everyday');
  assert.equal(assessRisk('lmao this 8am prof is gonna kill me literally crying laughing at how cooked my sleep schedule is').riskLevel, 'everyday');
});

test('Help directory includes Mumbai/Delhi phone helplines & bridge-note preserves client history across resets', async () => {
  const srv = await startTestServer();
  try {
    const helpRes = await fetch(`${srv.baseUrl}/api/help?city=Mumbai`);
    assert.equal(helpRes.status, 200);
    const helpData = await helpRes.json();
    assert.ok(helpData.referrals.some((r) => /amaha/i.test(r.name)));
    const tele = helpData.referrals.find((r) => r.id === 'ref-telemanas');
    assert.equal(tele?.phone, '14416');

    const slidingRes = await fetch(`${srv.baseUrl}/api/help?cost=sliding`);
    const slidingData = await slidingRes.json();
    assert.ok(slidingData.referrals.some((r) => /tangent/i.test(r.name) && /₹100/.test(r.priceLabel)));
    assert.ok(slidingData.referrals.some((r) => /mindara/i.test(r.name) && /₹200/.test(r.priceLabel)));

    const hydRes = await fetch(`${srv.baseUrl}/api/help?city=Hyderabad`);
    const hydData = await hydRes.json();
    assert.ok(hydData.referrals.some((r) => /pause for perspective|erragadda/i.test(r.name)));

    const areaRes = await fetch(`${srv.baseUrl}/api/help?area=Parel`);
    const areaData = await areaRes.json();
    assert.match(areaData.referrals[0]?.name || '', /KEM Hospital/i);

    const pinRes = await fetch(`${srv.baseUrl}/api/help?area=560034&lat=12.935&lon=77.624`);
    const pinData = await pinRes.json();
    assert.match(pinData.referrals[0]?.name || '', /NIMHANS/i);
    assert.ok(Number.isFinite(pinData.referrals[0]?.distanceKm));

    const joinRes = await fetch(`${srv.baseUrl}/api/auth/join`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collegeCode: 'INDEPENDENT', nickname: 'Kavi', isAdult: true, consentAccepted: true }),
    });
    const { token } = await joinRes.json();

    const bridgeRes = await fetch(`${srv.baseUrl}/api/chat/bridge-note`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({
        sessionId: 'missing-after-cold-start',
        history: [
          { sender: 'user', text: 'Exams and hostel pressure have been keeping me up for 3 weeks' },
          { sender: 'assistant', text: 'That sounds exhausting.' },
        ],
      }),
    });
    assert.equal(bridgeRes.status, 200);
    const bridgeData = await bridgeRes.json();
    assert.match(bridgeData.note, /Exams and hostel pressure/i);
  } finally {
    await srv.close();
  }
});
