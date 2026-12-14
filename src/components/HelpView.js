import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';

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

    <div class="card stack">
      <h3>${t(lang, 'directoryTitle')}</h3>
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
          <option value="Delhi">Delhi</option>
          <option value="Bengaluru">Bengaluru</option>
          <option value="Hyderabad">Hyderabad</option>
          <option value="Pune">Pune</option>
          <option value="Bhopal">Bhopal</option>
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

  async function loadHelp() {
    const type = section.querySelector('#f-type').value;
    const city = section.querySelector('#f-city').value;
    const cost = section.querySelector('#f-cost').value;
    const language = section.querySelector('#f-lang').value;
    const listEl = section.querySelector('#ref-list');
    const mapInner = section.querySelector('#campus-map-inner');

    try {
      const data = await api.getHelp({
        type,
        city,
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
            <span class="badge badge-ochre">${r.priceLabel || r.cost}</span>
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
        }
        if (r.url) {
          const siteLink = document.createElement('a');
          siteLink.className = 'ext-btn';
          siteLink.href = r.url;
          siteLink.target = '_blank';
          siteLink.rel = 'noopener noreferrer';
          siteLink.textContent = 'Open website ↗';
          siteLink.onclick = () => api.trackReferralOpened();
          btnRow.append(siteLink);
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

  loadHelp();
  return section;
}
