import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';
import { setState } from '../lib/state.js';
import { buildClinicalSummaryText, downloadTherapistPdf, downloadSessionIcs } from '../lib/therapistPdf.js';

function formatWhatsappDigits(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (!digits) return '';
  return digits.length === 10 ? `91${digits}` : digits;
}

function escapeAttr(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const OFFLINE_HELPLINES = [
  { name: 'Tele-MANAS (Government of India)', contact: '14416', label: 'Call 14416', hours: '24/7, free, multiple languages', url: 'https://telemanas.mohfw.gov.in/' },
  { name: 'Vandrevala Foundation', contact: '+919999666555', label: 'Call / WhatsApp +91 9999 666 555', hours: '24/7, free crisis & emotional support', url: 'https://www.vandrevalafoundation.com/' },
  { name: 'iCall (TISS)', contact: '9152987821', label: 'Call 9152987821', hours: 'Mon–Sat, 8 AM – 10 PM · free', url: 'https://icallhelpline.org/' },
  { name: 'Sneha India', contact: '04424640050', label: 'Call 044-24640050', hours: '24/7, free confidential listening', url: 'https://snehaindia.org/' },
  { name: 'National Emergency', contact: '112', label: 'Emergency 112', hours: '24/7 immediate danger', url: '' },
];

const FEATURED_PLATFORMS = [
  {
    name: 'Tangent MHI',
    price: 'From ₹100 / session (PWYW)',
    desc: 'Queer-affirmative, trauma-informed collective with concessional Pay-What-You-Can slots.',
    url: 'https://tangentmhi.in/',
    tone: 'sage',
  },
  {
    name: 'Pause for Perspective',
    price: 'Free (supervised trainee)',
    desc: 'Free & low-cost online counselling with supervised trainee/intern therapists year-round.',
    url: 'https://pauseforperspective.com/',
    tone: 'honey',
  },
  {
    name: 'Mindara',
    price: 'From ₹200–₹300 / session',
    desc: 'Verified practitioner directory with filters under ₹200 & ₹300 (text, audio, or video).',
    url: 'https://mindara.in/',
    tone: 'blush',
  },
  {
    name: 'Manospandana',
    price: 'PWYW from ₹299 / session',
    desc: 'Student-focused Pay-What-You-Can therapy with supervised trainee psychologists.',
    url: 'https://manospandana.in/',
    tone: 'sage',
  },
  {
    name: 'Parivarthan & iCall',
    price: 'Free helplines & NGOs',
    desc: 'Free phone counselling (Parivarthan +91 76766 02602; iCall 9152987821) + subsidised follow-up.',
    url: 'https://parivarthan.org/',
    tone: 'honey',
  },
  {
    name: 'Snowflakes & Mind Clan',
    price: '₹300+ / Sliding Scale',
    desc: 'Student tiers from ₹300 (Snowflakes) & curated sliding-scale therapists (The Mind Clan).',
    url: 'https://themindclan.com/',
    tone: 'blush',
  },
  {
    name: 'MindPeers',
    price: 'From ₹500 / session',
    desc: 'Budget-friendly online therapy with vetted psychologists.',
    url: 'https://www.mindpeers.co/',
    tone: 'sage',
  },
  {
    name: 'Mann Talks & Alternative Story',
    price: '₹650–₹710+ PWYW',
    desc: 'Subsidised & Pay-What-You-Want queer-affirmative, trauma-informed counselling.',
    url: 'https://www.manntalks.org/',
    tone: 'honey',
  },
];

export function renderHelpView({ state }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';

  const savedTh = state.myTherapist || { name: '', phone: '', email: '', clinic: '', goals: '', nextSession: '' };
  const hasSavedTh = Boolean(savedTh.name || savedTh.phone || savedTh.email);

  section.innerHTML = `
    <p class="editorial-kicker">Independent care — zero college involvement needed</p>
    <figure class="plate-frame">
      <img src="/assets/plate-help.jpg" alt="A lit doorway at night with the door open" />
    </figure>
    <div class="between">
      <h2 style="margin:0">${t(lang, 'helpTitle')}</h2>
      <span class="badge">${t(lang, 'helpOfflineBadge')}</span>
    </div>

    <div class="card-double stack">
      <h3>Free 24/7 Helplines (works offline)</h3>
      ${OFFLINE_HELPLINES.map(
        (h) => `
          <div class="between" style="border-bottom:1px dashed var(--hairline-strong);padding-bottom:0.55rem">
            <div>
              <strong>${h.name}</strong><br/>
              <span class="muted">${h.hours}</span>
            </div>
            <div class="row">
              ${h.url ? `<a class="ghost" style="min-height:48px;display:inline-flex;align-items:center;padding:0 0.7rem" href="${h.url}" target="_blank" rel="noopener noreferrer">Site ↗</a>` : ''}
              <a class="call" style="margin:0;padding:0.45rem 0.9rem" href="tel:${h.contact}">${h.label}</a>
            </div>
          </div>
        `,
      ).join('')}
    </div>

    <div class="stack">
      <h3 style="margin:0">Free, ₹100+ &amp; Affordable Online Therapists</h3>
      <p class="muted" style="margin:0">Real existing Indian platforms &amp; collectives—tip: ask explicitly for <strong>"student sliding-scale / supervised trainee slots"</strong> when messaging.</p>
      <div class="grid-2">
        ${FEATURED_PLATFORMS.map(
          (p) => `
          <div class="tile-btn ${p.tone}" style="gap:0.45rem">
            <span class="badge badge-ochre">${p.price}</span>
            <strong>${p.name}</strong>
            <span class="muted">${p.desc}</span>
            <a class="ext-btn" href="${p.url}" target="_blank" rel="noopener noreferrer">Visit ${p.name} ↗</a>
          </div>`,
        ).join('')}
      </div>
    </div>

    <div class="card stack">
      <h3>${t(lang, 'whoToSeeTitle')}</h3>
      <p><strong>Counsellor:</strong> A specific current problem, usually short term. Go when it is affecting daily life.</p>
      <p><strong>Therapist or clinical psychologist:</strong> Deeper or long-running patterns. Go when it keeps returning or lasts months.</p>
      <p style="margin:0"><strong>Psychiatrist:</strong> Medical diagnosis and medicines. Go when symptoms are severe.</p>
    </div>

    <div class="card-double stack" id="my-therapist-card">
      <div class="between">
        <h3 style="margin:0">Already have a therapist? (Session Prep Add-on)</h3>
        <span class="badge">Saved on this device only</span>
      </div>
      <p class="muted" style="margin:0">Use Nriti between sessions: pack your mood notes, screening scores, and CBT/DBT exercises into a clean <strong>PDF</strong>—or send a quick check-in directly to your therapist.</p>
      <div class="grid-2">
        <div class="nriti-input-group">
          <label for="mt-name" class="nriti-input-label"><span>Therapist / Counsellor name</span><span class="edit-cue">✏️ Type</span></label>
          <input id="mt-name" placeholder="e.g. Dr. Meera Nair" value="${escapeAttr(savedTh.name)}" />
        </div>
        <div class="nriti-input-group">
          <label for="mt-clinic" class="nriti-input-label"><span>Clinic / Platform (optional)</span><span class="edit-cue">✏️ Type</span></label>
          <input id="mt-clinic" placeholder="e.g. MindPeers / Pune clinic" value="${escapeAttr(savedTh.clinic)}" />
        </div>
        <div class="nriti-input-group">
          <label for="mt-phone" class="nriti-input-label"><span>Phone / WhatsApp number</span><span class="edit-cue">✏️ Type</span></label>
          <input id="mt-phone" type="tel" placeholder="e.g. +91 98XXXXXXXX" value="${escapeAttr(savedTh.phone)}" />
        </div>
        <div class="nriti-input-group">
          <label for="mt-email" class="nriti-input-label"><span>Therapist email</span><span class="edit-cue">✏️ Type</span></label>
          <input id="mt-email" type="email" placeholder="e.g. therapist@clinic.in" value="${escapeAttr(savedTh.email)}" />
        </div>
        <div class="nriti-input-group">
          <label for="mt-goals" class="nriti-input-label"><span>What do you want to cover next session?</span><span class="edit-cue">✏️ Optional</span></label>
          <input id="mt-goals" placeholder="e.g. exam panic, family pressure, sleep schedule" value="${escapeAttr(savedTh.goals || '')}" />
        </div>
        <div class="nriti-input-group">
          <label for="mt-next" class="nriti-input-label"><span>Next session date/time (optional reminder)</span><span class="edit-cue">📅 Local only</span></label>
          <input id="mt-next" type="datetime-local" value="${escapeAttr(savedTh.nextSession || '')}" />
        </div>
      </div>
      <div class="chips" style="justify-content:flex-start">
        <label class="check-label"><input type="checkbox" id="mt-inc-scores" checked /><span>Screening scores</span></label>
        <label class="check-label"><input type="checkbox" id="mt-inc-ex" checked /><span>CBT / DBT / Paper tools</span></label>
        <label class="check-label"><input type="checkbox" id="mt-inc-journal" checked /><span>Journal &amp; inkblots</span></label>
        <label class="check-label"><input type="checkbox" id="mt-inc-chat" checked /><span>Recent Talk themes</span></label>
      </div>
      <div class="row">
        <button type="button" class="primary" id="mt-pdf">Download Session PDF (.pdf)</button>
        <button type="button" id="mt-wa">WhatsApp Therapist ↗</button>
        <button type="button" id="mt-mail">Email Therapist ↗</button>
        <a class="ext-btn" id="mt-call" href="${savedTh.phone ? `tel:${escapeAttr(savedTh.phone)}` : '#my-therapist-card'}" ${savedTh.phone ? '' : 'hidden'}>Call Therapist</a>
        <button type="button" class="ghost" id="mt-preview-toggle">Preview &amp; edit brief</button>
        <button type="button" class="ghost" id="mt-copy">Copy summary</button>
        <button type="button" class="ghost" id="mt-ics">📅 Save session reminder (.ics)</button>
      </div>
      <div id="mt-preview-box" class="nriti-input-group" hidden>
        <label for="mt-preview-text" class="nriti-input-label"><span>Edit anything before sending or saving PDF</span><span class="edit-cue">✏️ Editable</span></label>
        <textarea id="mt-preview-text" rows="8"></textarea>
      </div>
      <p id="mt-status" class="muted" role="status" style="margin:0"></p>
    </div>

    <div class="card stack">
      <h3>${t(lang, 'directoryTitle')} — Live Area Search</h3>
      <div class="nriti-input-group">
        <label for="f-area" class="nriti-input-label"><span>Search your area, city, or PIN code</span><span class="edit-cue">📍 Live lookup</span></label>
        <div class="row">
          <input id="f-area" style="flex:1 1 14rem" placeholder="e.g. Koramangala, Bandra, Dilshad Garden, 411001" />
          <button type="button" id="f-geo">📍 Use my location</button>
        </div>
      </div>
      <div id="live-area-actions" class="row" hidden></div>
      <details class="banner-notice banner-moss" style="font-size:0.9rem">
        <summary style="cursor:pointer;font-weight:700;min-height:48px;display:flex;align-items:center">Not sure what to text or say when reaching out? (1-tap scripts)</summary>
        <div class="stack" style="gap:0.5rem;padding-top:0.45rem">
          <div class="between" style="gap:0.5rem">
            <span>“Hi, I’m a college student on a tight budget. Do you have any sliding-scale or supervised trainee slots (around ₹100–₹300) available this week?”</span>
            <button type="button" class="ghost" data-copy-script="sliding">Copy</button>
          </div>
          <div class="between" style="gap:0.5rem">
            <span>“Hello, I’d like to book an initial 1-on-1 consultation this week (online or near my area). Could you share your earliest slot and student fee?”</span>
            <button type="button" class="ghost" data-copy-script="intake">Copy</button>
          </div>
          <p id="script-copy-status" class="muted" role="status" style="margin:0"></p>
        </div>
      </details>
      <div class="row">
        <select id="f-type" aria-label="Filter by type" style="flex:1 1 8rem">
          <option value="">All types</option>
          <option value="counsellor">Counsellor</option>
          <option value="therapist">Therapist</option>
          <option value="psychiatrist">Psychiatrist</option>
          <option value="helpline">Helpline / NGO</option>
          <option value="committee">Campus committee</option>
        </select>
        <select id="f-city" aria-label="Filter by city" style="flex:1 1 8rem">
          <option value="">All India / Online</option>
          <option value="Online">Online</option>
          <option value="Mumbai">Mumbai</option>
          <option value="Delhi">Delhi NCR</option>
          <option value="Bengaluru">Bengaluru</option>
          <option value="Hyderabad">Hyderabad</option>
          <option value="Chennai">Chennai</option>
          <option value="Kolkata">Kolkata</option>
          <option value="Chandigarh">Chandigarh</option>
          <option value="Pune">Pune</option>
          <option value="Bhopal">Bhopal</option>
          <option value="Ahmedabad">Ahmedabad</option>
          <option value="Kochi">Kochi</option>
          <option value="Goa">Goa</option>
        </select>
        <select id="f-cost" aria-label="Filter by cost" style="flex:1 1 7rem">
          <option value="">Any cost</option>
          <option value="free">Free</option>
          <option value="sliding">Affordable / Sliding</option>
          <option value="paid">Paid</option>
        </select>
        <select id="f-lang" aria-label="Filter by language" style="flex:1 1 8rem">
          <option value="">Any language</option>
          <option value="English">English</option>
          <option value="Hindi">Hindi</option>
          <option value="Hinglish">Hinglish</option>
          <option value="Marathi">Marathi</option>
          <option value="Kannada">Kannada</option>
          <option value="Tamil">Tamil</option>
        </select>
      </div>
      <div id="ref-list" class="stack"></div>
    </div>

    <details id="campus-map-box" class="card">
      <summary>Optional: Your college’s own desk (only if helpful)</summary>
      <div id="campus-map-inner" class="stack" style="padding-top:0.5rem">
        <p class="muted">Loading…</p>
      </div>
    </details>
  `;

  // Persist saved personal therapist fields locally on device
  const saveTherapistFields = () => {
    const nextTh = {
      name: section.querySelector('#mt-name').value.trim(),
      clinic: section.querySelector('#mt-clinic').value.trim(),
      phone: section.querySelector('#mt-phone').value.trim(),
      email: section.querySelector('#mt-email').value.trim(),
      goals: section.querySelector('#mt-goals').value.trim(),
      nextSession: section.querySelector('#mt-next').value.trim(),
    };
    setState({ myTherapist: nextTh }, { silent: true });
    const callEl = section.querySelector('#mt-call');
    if (nextTh.phone) {
      callEl.hidden = false;
      callEl.href = `tel:${nextTh.phone}`;
    } else {
      callEl.hidden = true;
    }
    return nextTh;
  };

  ['#mt-name', '#mt-clinic', '#mt-phone', '#mt-email', '#mt-goals', '#mt-next'].forEach((id) => {
    section.querySelector(id).addEventListener('input', saveTherapistFields);
  });

  let previewDirty = false;
  const previewBox = section.querySelector('#mt-preview-box');
  const previewText = section.querySelector('#mt-preview-text');
  previewText.addEventListener('input', () => {
    previewDirty = true;
  });

  const buildFreshSummary = () => {
    const th = saveTherapistFields();
    return buildClinicalSummaryText({
      state: { ...state, myTherapist: th },
      includeScores: section.querySelector('#mt-inc-scores').checked,
      includeExercises: section.querySelector('#mt-inc-ex').checked,
      includeJournal: section.querySelector('#mt-inc-journal').checked,
      includeChat: section.querySelector('#mt-inc-chat').checked,
      customGoals: th.goals,
    });
  };

  const getPrepSummary = () => {
    if (!previewBox.hidden && previewDirty && previewText.value.trim()) {
      return previewText.value;
    }
    const fresh = buildFreshSummary();
    if (!previewBox.hidden) previewText.value = fresh;
    return fresh;
  };

  ['#mt-inc-scores', '#mt-inc-ex', '#mt-inc-journal', '#mt-inc-chat'].forEach((id) => {
    section.querySelector(id).addEventListener('change', () => {
      previewDirty = false;
      if (!previewBox.hidden) previewText.value = buildFreshSummary();
    });
  });

  section.querySelector('#mt-preview-toggle').onclick = () => {
    previewBox.hidden = !previewBox.hidden;
    if (!previewBox.hidden) {
      previewText.value = buildFreshSummary();
      previewDirty = false;
    }
  };

  const mtStatus = section.querySelector('#mt-status');

  section.querySelector('#mt-pdf').onclick = () => {
    const th = saveTherapistFields();
    const ok = downloadTherapistPdf({ state: { ...state, myTherapist: th }, summaryText: getPrepSummary() });
    mtStatus.textContent = ok ? 'Session prep PDF downloaded cleanly to your device.' : 'Could not render PDF on this browser—use Copy summary instead.';
  };

  section.querySelector('#mt-ics').onclick = () => {
    const th = saveTherapistFields();
    const ok = downloadSessionIcs({
      therapistName: th.name || 'Therapist',
      clinic: th.clinic || '',
      dateTimeStr: th.nextSession || '',
    });
    mtStatus.textContent = ok ? 'Saved .ics calendar reminder for your session.' : 'Pick a valid session date & time first.';
  };

  section.querySelectorAll('[data-copy-script]').forEach((btn) => {
    btn.onclick = async () => {
      const txt =
        btn.dataset.copyScript === 'sliding'
          ? 'Hi, I’m a college student on a tight budget. Do you have any sliding-scale or supervised trainee slots (around ₹100–₹300) available this week?'
          : 'Hello, I’d like to book an initial 1-on-1 consultation this week (online or near my area). Could you share your earliest slot and student fee?';
      await navigator.clipboard?.writeText(txt).catch(() => {});
      section.querySelector('#script-copy-status').textContent = 'Outreach message copied—paste into WhatsApp, SMS, or email.';
    };
  });

  section.querySelector('#mt-wa').onclick = () => {
    const th = saveTherapistFields();
    const waDigits = formatWhatsappDigits(th.phone);
    if (!waDigits) {
      mtStatus.textContent = 'Add your therapist’s phone/WhatsApp number above first.';
      section.querySelector('#mt-phone').focus();
      return;
    }
    const text = `Hi${th.name ? ` ${th.name}` : ''}, sharing a brief prep summary ahead of our session:\n\n${getPrepSummary().slice(0, 1400)}`;
    window.open(`https://wa.me/${waDigits}?text=${encodeURIComponent(text)}`, '_blank', 'noopener,noreferrer');
    mtStatus.textContent = 'Opened WhatsApp draft with your therapist.';
  };

  section.querySelector('#mt-mail').onclick = () => {
    const th = saveTherapistFields();
    if (!th.email) {
      mtStatus.textContent = 'Add your therapist’s email address above first.';
      section.querySelector('#mt-email').focus();
      return;
    }
    const subject = `Session prep summary (${new Date().toISOString().slice(0, 10)})`;
    const body = getPrepSummary();
    window.location.href = `mailto:${encodeURIComponent(th.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    mtStatus.textContent = 'Opened email draft to your therapist.';
  };

  section.querySelector('#mt-copy').onclick = async () => {
    await navigator.clipboard?.writeText(getPrepSummary()).catch(() => {});
    mtStatus.textContent = 'Session summary copied cleanly.';
  };

  function updateLiveAreaLinks(areaVal, coords = null) {
    const box = section.querySelector('#live-area-actions');
    const q = String(areaVal || '').trim() || section.querySelector('#f-city').value;
    if (!q && !coords) {
      box.hidden = true;
      box.innerHTML = '';
      return;
    }
    const mapsQuery = coords
      ? `psychologist+therapist+mental+health+clinic/@${coords.lat},${coords.lon},14z`
      : `psychologist+therapist+mental+health+clinic+near+${encodeURIComponent(q)}`;
    const mapsHref = coords
      ? `https://www.google.com/maps/search/psychologist+therapist+clinic/@${coords.lat},${coords.lon},14z`
      : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`psychologist therapist mental health clinic near ${q}`)}`;
    box.hidden = false;
    box.innerHTML = `
      <a class="ext-btn" href="${mapsHref}" target="_blank" rel="noopener noreferrer">Live Maps: Therapists near ${escapeAttr(q || 'you')} ↗</a>
      <a class="ext-btn" href="https://themindclan.com/" target="_blank" rel="noopener noreferrer">Mind Clan Directory ↗</a>
    `;
  }

  let detectedCoords = null;
  section.querySelector('#f-geo').onclick = () => {
    const geoBtn = section.querySelector('#f-geo');
    if (!navigator.geolocation) {
      geoBtn.textContent = 'Location unsupported — type city/area';
      return;
    }
    geoBtn.disabled = true;
    geoBtn.textContent = 'Detecting area…';
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        detectedCoords = { lat: pos.coords.latitude.toFixed(4), lon: pos.coords.longitude.toFixed(4) };
        let areaLabel = '';
        try {
          const res = await fetch(
            `https://nominatim.openstreetmap.org/reverse?format=json&lat=${detectedCoords.lat}&lon=${detectedCoords.lon}&zoom=14`,
            { signal: AbortSignal.timeout(4500) },
          );
          if (res.ok) {
            const j = await res.json();
            const a = j.address || {};
            areaLabel = a.city || a.town || a.suburb || a.state_district || a.state || '';
          }
        } catch {
          // Offline or blocked reverse geocode falls back cleanly to coordinates for Maps
        }
        if (areaLabel) {
          section.querySelector('#f-area').value = areaLabel;
        }
        geoBtn.disabled = false;
        geoBtn.textContent = areaLabel ? `📍 Near ${areaLabel}` : '📍 Location active';
        updateLiveAreaLinks(areaLabel || 'your location', detectedCoords);
        loadHelp();
      },
      () => {
        geoBtn.disabled = false;
        geoBtn.textContent = '📍 Permission denied — type area';
      },
      { enableHighAccuracy: false, timeout: 7000 },
    );
  };

  async function loadHelp() {
    const type = section.querySelector('#f-type').value;
    const city = section.querySelector('#f-city').value;
    const area = section.querySelector('#f-area').value.trim();
    const cost = section.querySelector('#f-cost').value;
    const language = section.querySelector('#f-lang').value;
    const listEl = section.querySelector('#ref-list');
    const mapInner = section.querySelector('#campus-map-inner');

    updateLiveAreaLinks(area, detectedCoords);

    try {
      const data = await api.getHelp({
        type,
        city,
        area,
        lat: detectedCoords?.lat || '',
        lon: detectedCoords?.lon || '',
        cost,
        language,
        collegeCode: state.user?.collegeCode || '',
      });

      if (data.campusMap) {
        const m = data.campusMap;
        mapInner.innerHTML = `
          <p><strong>${m.collegeName}</strong> (optional — nothing is shared with them)</p>
          <p><strong>Campus counsellor:</strong> ${m.counsellor.name}<br/>
          <span class="muted">${m.counsellor.location} · ${m.counsellor.hours} · ${m.counsellor.phone}</span></p>
          <p><strong>Harassment / ICC committee:</strong> ${m.committee.name}<br/>
          <span class="muted">${m.committee.location} · ${m.committee.phone}</span></p>
          <p style="margin:0"><strong>Nearby public clinics:</strong> ${(m.nearby || []).map((n) => `${n.name} (${n.distance}, ${n.cost})`).join(' · ')}</p>
        `;
      } else {
        mapInner.innerHTML = `
          <p class="muted" style="margin:0">You are using Nriti independently without a college code. All free helplines and affordable online therapists above are available directly to you.</p>
        `;
      }

      if (!data.referrals || data.referrals.length === 0) {
        listEl.innerHTML = '<p class="muted">No listings match these filters. Try clearing one filter.</p>';
        return;
      }

      listEl.innerHTML = '';
      for (const r of data.referrals) {
        const card = document.createElement('div');
        card.className = 'card stack';
        card.style.gap = '0.4rem';
        card.innerHTML = `
          <div class="between">
            <strong>${r.name}</strong>
            <div class="row" style="gap:0.35rem">
              ${Number.isFinite(r.distanceKm) ? `<span class="badge">~${r.distanceKm} km away</span>` : ''}
              <span class="badge badge-ochre">${r.priceLabel || r.cost}</span>
            </div>
          </div>
          <span class="muted">${r.type} · ${r.city} · ${r.languages.join(', ')}</span>
          <span>${r.contact} (${r.hours})</span>
          <p class="muted" style="margin:0">${r.notes}</p>
        `;
        const btnRow = document.createElement('div');
        btnRow.className = 'row';
        if (r.phone) {
          const callLink = document.createElement('a');
          callLink.className = 'call';
          callLink.style.margin = '0';
          callLink.style.padding = '0.45rem 1rem';
          callLink.href = `tel:${r.phone}`;
          callLink.textContent = `Call ${r.phone}`;
          callLink.onclick = () => api.trackReferralOpened();
          btnRow.append(callLink);

          const copyNum = document.createElement('button');
          copyNum.type = 'button';
          copyNum.className = 'ghost';
          copyNum.textContent = 'Copy no.';
          copyNum.onclick = async () => {
            await navigator.clipboard?.writeText(r.phone).catch(() => {});
            copyNum.textContent = 'Copied ✓';
          };
          btnRow.append(copyNum);
        }
        if (r.whatsapp) {
          const waLink = document.createElement('a');
          waLink.className = 'ext-btn';
          waLink.href = `https://wa.me/${formatWhatsappDigits(r.whatsapp)}?text=${encodeURIComponent(`Hi, I am a college student looking for mental health support (${r.name}).`)}`;
          waLink.target = '_blank';
          waLink.rel = 'noopener noreferrer';
          waLink.textContent = 'WhatsApp ↗';
          waLink.onclick = () => api.trackReferralOpened();
          btnRow.append(waLink);
        }
        if (r.url) {
          const siteLink = document.createElement('a');
          siteLink.className = 'ext-btn';
          siteLink.href = r.url;
          siteLink.target = '_blank';
          siteLink.rel = 'noopener noreferrer';
          siteLink.textContent = 'Instant Book / Site ↗';
          siteLink.onclick = () => api.trackReferralOpened();
          btnRow.append(siteLink);
        }
        if (r.city && !r.city.includes('Online') && !r.city.includes('All India') && r.city !== 'Campus') {
          const dirLink = document.createElement('a');
          dirLink.className = 'ghost';
          dirLink.style.minHeight = '48px';
          dirLink.style.display = 'inline-flex';
          dirLink.style.alignItems = 'center';
          dirLink.style.padding = '0 0.85rem';
          dirLink.style.border = '1.5px solid var(--hairline-strong)';
          dirLink.style.borderRadius = '12px';
          dirLink.href = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${r.name} ${r.city}`)}`;
          dirLink.target = '_blank';
          dirLink.rel = 'noopener noreferrer';
          dirLink.textContent = 'Directions ↗';
          btnRow.append(dirLink);
        }
        const trackBtn = document.createElement('button');
        trackBtn.type = 'button';
        trackBtn.className = 'ghost';
        trackBtn.textContent = 'Save / mark opened';
        trackBtn.onclick = () => {
          api.trackReferralOpened();
          trackBtn.textContent = 'Marked opened';
          trackBtn.disabled = true;
        };
        btnRow.append(trackBtn);
        card.append(btnRow);
        listEl.append(card);
      }
    } catch {
      mapInner.innerHTML = `<p class="muted">Offline mode: free 24/7 crisis helplines above remain available anytime.</p>`;
      listEl.innerHTML = `
        <p class="muted" style="margin:0">Offline mode — all core free 24/7 helplines still work by phone right now:</p>
        ${OFFLINE_HELPLINES.map(
          (h) => `
          <div class="card between" style="padding:0.85rem">
            <div><strong>${h.name}</strong><br/><span class="muted">${h.hours}</span></div>
            <a class="call" style="margin:0;padding:0.45rem 0.9rem" href="tel:${h.contact}">${h.label}</a>
          </div>`,
        ).join('')}
      `;
    }
  }

  ['#f-type', '#f-city', '#f-cost', '#f-lang'].forEach((id) => {
    section.querySelector(id).onchange = loadHelp;
  });
  let areaTimer = null;
  section.querySelector('#f-area').addEventListener('input', () => {
    clearTimeout(areaTimer);
    areaTimer = setTimeout(loadHelp, 220);
  });

  loadHelp();
  return section;
}
