import { t } from '../i18n/strings.js';
import { api } from '../lib/api.js';

const OFFLINE_HELPLINES = [
  { name: 'Tele-MANAS (Government of India)', contact: 'Call 14416 or 1800-891-4416', hours: '24/7, free, confidential' },
  { name: 'National Emergency Response', contact: 'Call 112', hours: '24/7 emergency' },
  { name: 'iCall Psychosocial Helpline (TISS)', contact: 'Call 9152987821', hours: 'Mon–Sat, 8:00 AM – 10:00 PM' },
  { name: 'Kiran Mental Health Helpline', contact: 'Call 1800-599-0019', hours: '24/7, free' },
];

export function renderHelpView({ state }) {
  const section = document.createElement('section');
  section.className = 'stack';
  const lang = state.language || 'en';

  section.innerHTML = `
    <figure class="plate-frame">
      <img src="/assets/plate-help.jpg" alt="A lit doorway at night with the door open" />
    </figure>
    <div class="between">
      <h2 style="margin:0">${t(lang, 'helpTitle')}</h2>
      <span class="badge">${t(lang, 'helpOfflineBadge')}</span>
    </div>

    <div class="card-double stack">
      <h3>24/7 Free Crisis Helplines</h3>
      ${OFFLINE_HELPLINES.map(
        (h) => `
          <div class="between" style="border-bottom:1px solid var(--ink);padding-bottom:0.5rem">
            <div>
              <strong>${h.name}</strong><br/>
              <span class="muted">${h.hours}</span>
            </div>
            <a class="call" style="margin:0;padding:0.45rem 0.9rem" href="tel:${h.contact.match(/\d[\d-]+/)?.[0] || '14416'}">${h.contact}</a>
          </div>
        `,
      ).join('')}
    </div>

    <div id="campus-map-box" class="card stack">
      <h3>${t(lang, 'campusMapTitle')}</h3>
      <p class="muted" id="campus-map-loading">Loading campus help map…</p>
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
          <option value="committee">Campus committee</option>
          <option value="helpline">Helpline</option>
        </select>
        <select id="f-city" aria-label="Filter by city" style="flex:1 1 8rem">
          <option value="">All cities</option>
          <option value="Pune">Pune</option>
          <option value="Bhopal">Bhopal</option>
          <option value="Bengaluru">Bengaluru</option>
          <option value="Online">Online</option>
        </select>
        <select id="f-cost" aria-label="Filter by cost" style="flex:1 1 7rem">
          <option value="">Any cost</option>
          <option value="free">Free</option>
          <option value="sliding">Sliding scale</option>
          <option value="paid">Paid</option>
        </select>
        <select id="f-lang" aria-label="Filter by language" style="flex:1 1 8rem">
          <option value="">Any language</option>
          <option value="English">English</option>
          <option value="Hindi">Hindi</option>
          <option value="Hinglish">Hinglish</option>
          <option value="Marathi">Marathi</option>
          <option value="Kannada">Kannada</option>
        </select>
      </div>
      <div id="ref-list" class="stack"></div>
    </div>
  `;

  async function loadHelp() {
    const type = section.querySelector('#f-type').value;
    const city = section.querySelector('#f-city').value;
    const cost = section.querySelector('#f-cost').value;
    const language = section.querySelector('#f-lang').value;
    const listEl = section.querySelector('#ref-list');
    const mapBox = section.querySelector('#campus-map-box');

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
        mapBox.innerHTML = `
          <h3>${t(lang, 'campusMapTitle')} — ${m.collegeName}</h3>
          <p><strong>Campus counsellor:</strong> ${m.counsellor.name}<br/>
          <span class="muted">${m.counsellor.location} · ${m.counsellor.hours} · ${m.counsellor.phone}</span></p>
          <p><strong>Harassment / ICC committee:</strong> ${m.committee.name}<br/>
          <span class="muted">${m.committee.location} · ${m.committee.phone}</span></p>
          <p><strong>Peer support &amp; clubs:</strong> ${m.peerSupport.name}<br/>
          <span class="muted">${m.peerSupport.location} · ${m.peerSupport.hours}</span></p>
          <p style="margin:0"><strong>Nearby clinics:</strong> ${(m.nearby || []).map((n) => `${n.name} (${n.distance}, ${n.cost})`).join(' · ')}</p>
        `;
      } else {
        mapBox.innerHTML = `
          <h3>${t(lang, 'campusMapTitle')}</h3>
          <p class="muted" style="margin:0">Enter with your college code on the Welcome screen to see your campus counsellor, ICC committee, and nearby services.</p>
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
        card.style.gap = '0.35rem';
        card.innerHTML = `
          <div class="between">
            <strong>${r.name}</strong>
            <span class="badge">${r.type} · ${r.cost}</span>
          </div>
          <span class="muted">${r.city} · Languages: ${r.languages.join(', ')}</span>
          <span>${r.contact} (${r.hours})</span>
          <p class="muted" style="margin:0">${r.notes}</p>
        `;
        const trackBtn = document.createElement('button');
        trackBtn.type = 'button';
        trackBtn.textContent = 'Save / mark referral opened';
        trackBtn.onclick = () => {
          api.trackReferralOpened();
          trackBtn.textContent = 'Marked as opened (anonymised count only)';
          trackBtn.disabled = true;
        };
        card.append(trackBtn);
        listEl.append(card);
      }
    } catch {
      mapBox.innerHTML = `<h3>${t(lang, 'campusMapTitle')}</h3><p class="muted">You appear offline. The 24/7 crisis helplines above remain available anytime.</p>`;
      listEl.innerHTML = '<p class="muted">Offline mode: full directory will appear once connected.</p>';
    }
  }

  ['#f-type', '#f-city', '#f-cost', '#f-lang'].forEach((id) => {
    section.querySelector(id).onchange = loadHelp;
  });

  loadHelp();
  return section;
}
