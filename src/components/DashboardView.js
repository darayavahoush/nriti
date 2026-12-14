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
      <div class="row">
        <button type="submit" class="primary" style="flex:1">View grouped report</button>
        <button type="button" id="d-load-fb" style="flex:1">Load Pilot Feedback Inbox</button>
      </div>
    </form>
    <div id="d-out" class="stack"></div>
    <div id="d-fb-out" class="stack"></div>
    <button type="button" id="d-back">Back</button>
  `;

  function escHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  section.querySelector('#d-back').onclick = () => {
    onNavigate(state.token ? 'settings' : 'welcome');
  };

  section.querySelector('#d-load-fb').onclick = async () => {
    const adminCode = section.querySelector('#d-admin-code').value.trim();
    const fbOut = section.querySelector('#d-fb-out');
    fbOut.innerHTML = '<p class="muted">Loading pilot feedback from database…</p>';
    try {
      const data = await api.getAdminFeedback(adminCode);
      const list = Array.isArray(data.feedback) ? data.feedback : [];
      const sourceLabel = data.storage === 'azure-cosmos' ? 'Azure Cosmos DB (persistent)' : 'Local runtime store';
      if (list.length === 0) {
        fbOut.innerHTML = `
          <div class="card stack">
            <div class="between"><strong>Pilot Feedback Inbox (0)</strong><span class="badge">${escHtml(sourceLabel)}</span></div>
            <p class="muted" style="margin:0">No pilot feedback submitted yet.</p>
          </div>
        `;
        return;
      }
      fbOut.innerHTML = `
        <div class="card-double stack">
          <div class="between">
            <h3 style="margin:0">Pilot Feedback Inbox (${list.length})</h3>
            <span class="badge">${escHtml(sourceLabel)}</span>
          </div>
          ${list
            .map(
              (f) => `
            <div class="card stack" style="gap:0.35rem;padding:0.85rem">
              <div class="between">
                <strong>${escHtml(f.rating)} · ${escHtml(f.category)}</strong>
                <span class="muted" style="font-size:0.82rem">${escHtml(new Date(f.createdAt).toLocaleString())}</span>
              </div>
              ${f.message ? `<p style="margin:0">${escHtml(f.message)}</p>` : '<p class="muted" style="margin:0">(Tag only, no note)</p>'}
              <span class="muted" style="font-size:0.8rem">Screen: ${escHtml(f.route)} · Mood: ${escHtml(f.theme)} · Lang: ${escHtml(f.language)}</span>
            </div>`,
            )
            .join('')}
        </div>
      `;
    } catch (err) {
      fbOut.innerHTML = `<p class="error-text" role="alert">${escHtml(err.message)}</p>`;
    }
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
