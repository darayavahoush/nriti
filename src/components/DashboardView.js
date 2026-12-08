import { api } from '../lib/api.js';

export function renderDashboardView({ state, onNavigate }) {
  const section = document.createElement('section');
  section.className = 'stack';

  section.innerHTML = `
    <h2>College compliance dashboard</h2>
    <p class="muted" style="text-align:center">
      Anonymised grouped usage and referral counts only. Groups under 10 students are hidden. Individual chats and minutes spent chatting are never shown.
    </p>
    <form id="d-form" class="card stack">
      <div class="field">
        <label for="d-college">College code</label>
        <select id="d-college">
          <option value="PILOT01">PILOT01 — Shanti Arts &amp; Science College</option>
          <option value="PILOT02">PILOT02 — Narmada Institute of Technology</option>
          <option value="DEMO18">DEMO18 — Nriti Demo Campus</option>
        </select>
      </div>
      <div class="field">
        <label for="d-admin-code">Admin access code (demo: PILOT-DEAN-2026)</label>
        <input id="d-admin-code" type="password" placeholder="Admin code" value="PILOT-DEAN-2026" />
      </div>
      <button type="submit" class="primary">View grouped report</button>
    </form>
    <div id="d-out" class="stack"></div>
    <button type="button" id="d-back">Back</button>
  `;

  section.querySelector('#d-back').onclick = () => {
    onNavigate(state.token ? 'settings' : 'welcome');
  };

  section.querySelector('#d-form').onsubmit = async (e) => {
    e.preventDefault();
    const collegeCode = section.querySelector('#d-college').value;
    const adminCode = section.querySelector('#d-admin-code').value.trim();
    const out = section.querySelector('#d-out');
    out.innerHTML = '<p class="muted">Checking grouped threshold…</p>';

    try {
      const stats = await api.getAdminStats(collegeCode, adminCode);
      if (stats.hidden) {
        out.innerHTML = `
          <div class="banner-notice">
            <h3>${stats.collegeName} (${stats.collegeCode})</h3>
            <p>${stats.message}</p>
            <p class="muted" style="margin:0">Distinct student count: ${stats.distinctUsersBracket} (privacy threshold: ${stats.minGroupThreshold})</p>
          </div>
        `;
        return;
      }

      out.innerHTML = `
        <div class="card-double stack">
          <h3>${stats.collegeName} — Anonymised Pilot Summary</h3>
          <p class="muted">Active students in group: ${stats.activeStudentsCount} (meets ${stats.minGroupThreshold}+ threshold)</p>
          <div class="between"><span>Sessions started</span><strong>${stats.counts.sessionsStarted}</strong></div>
          <div class="between"><span>Referrals opened</span><strong>${stats.counts.referralsOpened}</strong></div>
          <div class="between"><span>Offline steps completed</span><strong>${stats.counts.offlineStepsCompleted}</strong></div>
          <div class="between"><span>Urgent helplines shown</span><strong>${stats.counts.urgentHelpsTriggered}</strong></div>
          <hr style="width:100%;border:0;border-top:1px solid var(--ink)"/>
          <strong>Post-session feelings</strong>
          <div class="between"><span>Felt better</span><strong>${stats.feelings.better}</strong></div>
          <div class="between"><span>About the same</span><strong>${stats.feelings.same}</strong></div>
          <div class="between"><span>Still heavy / worse</span><strong>${stats.feelings.worse}</strong></div>
          ${
            stats.topicTrends.length > 0
              ? `<hr style="width:100%;border:0;border-top:1px solid var(--ink)"/><strong>Topic trends (10+ students per topic)</strong>` +
                stats.topicTrends.map((t) => `<div class="between"><span>${t.topic}</span><strong>${t.studentCount} students</strong></div>`).join('')
              : '<p class="muted" style="margin:0">Per-topic counts are hidden until 10+ students select a topic.</p>'
          }
        </div>
      `;
    } catch (err) {
      out.innerHTML = `<p class="error-text" role="alert">${err.message}</p>`;
    }
  };

  return section;
}
