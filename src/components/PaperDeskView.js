import { PAPER_ACTIVITIES, SHIFT_OUTCOME_PILLS, compressImageFile } from '../lib/paperStudioData.js';
import { setState } from '../lib/state.js';
import { downloadLockScreenCard } from '../lib/lockCard.js';

export function renderPaperDeskView({ state, onSendShiftToChat }) {
  const wrap = document.createElement('div');
  wrap.className = 'stack';

  let activeId = state.paperPromptId || 'whole_circles';
  let paperTimer = null;
  let pendingPhotoDataUrl = null;
  let selectedShift = '';

  function stopTimer() {
    clearInterval(paperTimer);
    paperTimer = null;
  }

  function render() {
    stopTimer();
    const current = PAPER_ACTIVITIES.find((a) => a.id === activeId) || PAPER_ACTIVITIES[0];
    const circles = state.circleNodes || [];
    const heavyCount = circles.filter((c) => c.kind === 'heavy').length;
    const brightCount = circles.filter((c) => c.kind === 'bright').length;
    const entries = state.paperEntries || [];

    wrap.innerHTML = `
      <div class="card-sage stack">
        <div class="between">
          <h3 style="margin:0">Pen &amp; Paper Therapy Desk</h3>
          <span class="badge">Off-screen healing</span>
        </div>
        <p class="muted" style="margin:0">Handwriting slows racing thoughts better than typing. Pick a prompt below, grab real paper for 4 minutes, then pin a private photo or share what shifted.</p>
        <div class="chips" style="justify-content:flex-start" id="paper-picks">
          ${PAPER_ACTIVITIES.map(
            (a) =>
              `<button type="button" data-paper-pick="${a.id}" class="${a.id === activeId ? 'primary' : ''}">${escapeHtml(a.title)}</button>`,
          ).join('')}
        </div>
      </div>

      <div class="card-double stack">
        <div class="between">
          <span class="badge badge-ochre">${escapeHtml(current.duration)}</span>
          <small class="muted">${escapeHtml(current.origin)}</small>
        </div>
        <h3 style="margin:0">${escapeHtml(current.title)}</h3>
        <p style="margin:0"><strong>Best when:</strong> ${escapeHtml(current.when)}</p>
        <ol style="margin:0.2rem 0 0;padding-left:1.3rem">
          ${current.steps.map((st) => `<li style="margin-bottom:0.4rem">${escapeHtml(st)}</li>`).join('')}
        </ol>
        <div class="between" style="padding-top:0.35rem;border-top:1px dashed var(--hairline-strong)">
          <strong id="paper-clock" aria-live="polite">04:00 quiet paper timer</strong>
          <div class="row">
            <button type="button" id="paper-timer-go">Start off-screen timer</button>
            <button type="button" class="ghost" id="paper-timer-stop">Reset</button>
          </div>
        </div>
      </div>

      ${
        current.hasCircleCanvas
          ? renderCircleBuilderHtml(circles, heavyCount, brightCount)
          : `<details class="card stack">
              <summary>Don’t have paper right now? Open Whole-Picture Circles on screen</summary>
              ${renderCircleBuilderHtml(circles, heavyCount, brightCount)}
            </details>`
      }

      <div class="card-honey stack" id="paper-reflect-card">
        <div class="between">
          <h3 style="margin:0">Finished writing? Capture what shifted</h3>
          <span class="badge">Stays 100% on device</span>
        </div>
        <p class="muted" style="margin:0">${escapeHtml(current.shiftPrompt)}</p>

        <div class="chips" style="justify-content:flex-start" id="shift-pills">
          ${SHIFT_OUTCOME_PILLS.map(
            (p) =>
              `<button type="button" data-shift="${p.id}" class="${selectedShift === p.id ? 'primary' : ''}">${escapeHtml(p.label)}</button>`,
          ).join('')}
        </div>

        <input id="paper-shift-note" placeholder="1 line: What looks different on paper? (optional)" />

        <div class="row">
          <input type="file" id="paper-photo-in" accept="image/*" capture="environment" class="sr-only" />
          <button type="button" id="paper-photo-btn">📷 Snap / add photo of your page (private)</button>
          <label class="check-label" style="margin:0">
            <input type="checkbox" id="paper-blur-pref" checked />
            <span style="font-size:0.86rem">Blur photo until tapped</span>
          </label>
        </div>

        <div id="paper-photo-preview-wrap" ${pendingPhotoDataUrl ? '' : 'hidden'} class="row">
          <img id="paper-photo-preview" src="${pendingPhotoDataUrl || ''}" alt="Preview of your handwritten sheet" style="width:92px;height:92px;object-fit:cover;border-radius:12px;border:2px solid var(--hairline-strong)" />
          <button type="button" class="ghost" id="paper-photo-clear">Remove photo</button>
        </div>

        <div class="row">
          <button type="button" class="primary" id="paper-pin-btn">Save to my private wall</button>
          <button type="button" id="paper-tell-ai">Tell Nriti what shifted →</button>
        </div>
        <p id="paper-status" class="muted" role="status" style="margin:0"></p>
      </div>

      ${
        entries.length > 0
          ? `<div class="card stack">
              <div class="between">
                <h3 style="margin:0">My Private Paper Wall (${entries.length})</h3>
                <small class="muted">Stored only in this browser · Tap photo to unblur</small>
              </div>
              <div class="polaroid-grid">
                ${entries
                  .map(
                    (e) => `
                  <article class="polaroid-card stack" style="gap:0.45rem">
                    ${
                      e.imageDataUrl
                        ? `<button type="button" class="polaroid-img-btn" data-toggle-blur="${e.id}" aria-label="Toggle privacy blur on saved sheet photo">
                            <img src="${e.imageDataUrl}" alt="Saved handwritten exercise photo" class="${e.blurred ? 'is-blurred' : ''}" />
                            ${e.blurred ? '<span class="polaroid-blur-badge">Tap to view</span>' : ''}
                          </button>`
                        : ''
                    }
                    <strong>${escapeHtml(e.title)}</strong>
                    ${e.shiftMood ? `<span class="badge badge-ochre" style="width:fit-content">${escapeHtml(e.shiftMood)}</span>` : ''}
                    ${e.reflection ? `<p style="margin:0;font-size:0.9rem">${escapeHtml(e.reflection)}</p>` : ''}
                    <div class="between">
                      <small class="muted">${new Date(e.ts).toLocaleDateString()}</small>
                      <button type="button" class="ghost" style="min-height:36px;padding:0.2rem 0.6rem;font-size:0.78rem" data-del-paper="${e.id}">Delete</button>
                    </div>
                  </article>`,
                  )
                  .join('')}
              </div>
            </div>`
          : ''
      }
    `;

    // Wire prompt selector tabs
    wrap.querySelectorAll('[data-paper-pick]').forEach((btn) => {
      btn.onclick = () => {
        activeId = btn.dataset.paperPick;
        setState({ paperPromptId: activeId }, { silent: true });
        render();
      };
    });

    // Quiet 4-min paper timer
    let left = 240;
    const clock = wrap.querySelector('#paper-clock');
    const paintClock = () => {
      const m = String(Math.floor(left / 60)).padStart(2, '0');
      const s = String(left % 60).padStart(2, '0');
      clock.textContent = `${m}:${s} quiet paper timer`;
    };
    wrap.querySelector('#paper-timer-go').onclick = () => {
      stopTimer();
      paperTimer = setInterval(() => {
        if (left <= 0) {
          stopTimer();
          clock.textContent = '4 minutes up — look at what changed on the page';
          return;
        }
        left -= 1;
        paintClock();
      }, 1000);
    };
    wrap.querySelector('#paper-timer-stop').onclick = () => {
      stopTimer();
      left = 240;
      paintClock();
    };

    // Wire interactive Whole-Picture Circles builder
    const addCircle = (kind) => {
      const inEl = wrap.querySelector('#circle-in');
      const val = inEl?.value.trim();
      if (!val) return;
      const updated = [...(state.circleNodes || []), { id: `c-${Date.now()}`, text: val, kind }];
      state.circleNodes = updated;
      setState({ circleNodes: updated }, { silent: true });
      inEl.value = '';
      render();
    };
    const btnAddBright = wrap.querySelector('#circle-add-bright');
    const btnAddHeavy = wrap.querySelector('#circle-add-heavy');
    const btnCirclePng = wrap.querySelector('#circle-save-png');
    if (btnAddBright) btnAddBright.onclick = () => addCircle('bright');
    if (btnAddHeavy) btnAddHeavy.onclick = () => addCircle('heavy');
    if (btnCirclePng) {
      btnCirclePng.onclick = () => {
        const brights = (state.circleNodes || []).filter((c) => c.kind === 'bright').map((c) => `• ${c.text}`);
        const heavies = (state.circleNodes || []).filter((c) => c.kind === 'heavy').map((c) => c.text);
        downloadLockScreenCard({
          theme: state.theme || 'monsoon',
          headline: `${heavies[0] || 'One rough day'} is NOT the whole circle.`,
          steps: brights.slice(0, 5),
        });
      };
    }
    wrap.querySelectorAll('[data-del-circle]').forEach((btn) => {
      btn.onclick = () => {
        const updated = (state.circleNodes || []).filter((c) => c.id !== btn.dataset.delCircle);
        state.circleNodes = updated;
        setState({ circleNodes: updated }, { silent: true });
        render();
      };
    });

    // Shift outcome pills
    wrap.querySelectorAll('[data-shift]').forEach((btn) => {
      btn.onclick = () => {
        selectedShift = btn.dataset.shift;
        wrap.querySelectorAll('[data-shift]').forEach((b) => {
          b.className = b.dataset.shift === selectedShift ? 'primary' : '';
        });
      };
    });

    // On-device photo snap / upload (never touches network)
    const fileIn = wrap.querySelector('#paper-photo-in');
    wrap.querySelector('#paper-photo-btn').onclick = () => fileIn.click();
    fileIn.onchange = async () => {
      const file = fileIn.files?.[0];
      if (!file) return;
      const status = wrap.querySelector('#paper-status');
      status.textContent = 'Compressing photo strictly on your device…';
      try {
        pendingPhotoDataUrl = await compressImageFile(file, 900);
        const prevWrap = wrap.querySelector('#paper-photo-preview-wrap');
        wrap.querySelector('#paper-photo-preview').src = pendingPhotoDataUrl;
        prevWrap.hidden = false;
        status.textContent = 'Photo ready (only saved locally in this browser).';
      } catch (err) {
        status.textContent = err.message || 'Could not load that image.';
      }
    };
    const clearPhotoBtn = wrap.querySelector('#paper-photo-clear');
    if (clearPhotoBtn) {
      clearPhotoBtn.onclick = () => {
        pendingPhotoDataUrl = null;
        fileIn.value = '';
        wrap.querySelector('#paper-photo-preview-wrap').hidden = true;
      };
    }

    function savePaperEntry() {
      const note = wrap.querySelector('#paper-shift-note').value.trim();
      const shiftLabel = SHIFT_OUTCOME_PILLS.find((p) => p.id === selectedShift)?.label || '';
      const blurred = Boolean(wrap.querySelector('#paper-blur-pref')?.checked);
      if (!note && !shiftLabel && !pendingPhotoDataUrl) {
        wrap.querySelector('#paper-status').textContent = 'Pick a shift pill, write 1 line, or add a photo first.';
        return null;
      }
      const entry = {
        id: `p-${Date.now()}`,
        promptId: current.id,
        title: current.title,
        shiftMood: shiftLabel,
        reflection: note,
        imageDataUrl: pendingPhotoDataUrl,
        blurred,
        ts: Date.now(),
      };
      const updated = [entry, ...(state.paperEntries || [])].slice(0, 24);
      state.paperEntries = updated;
      setState({ paperEntries: updated }, { silent: true });
      pendingPhotoDataUrl = null;
      selectedShift = '';
      return entry;
    }

    wrap.querySelector('#paper-pin-btn').onclick = () => {
      const saved = savePaperEntry();
      if (!saved) return;
      render();
      wrap.querySelector('#paper-status').textContent = 'Pinned to your private wall below (stays strictly on this phone).';
    };

    wrap.querySelector('#paper-tell-ai').onclick = () => {
      const saved = savePaperEntry();
      const summary = saved
        ? `I just did "${saved.title}" on paper${saved.shiftMood ? ` — ${saved.shiftMood}` : ''}${saved.reflection ? `: ${saved.reflection}` : '.'}`
        : `I just did "${current.title}" on paper and wanted to share what shifted.`;
      onSendShiftToChat?.(summary);
    };

    // Wall photo blur toggle & delete
    wrap.querySelectorAll('[data-toggle-blur]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.toggleBlur;
        const updated = (state.paperEntries || []).map((e) => (e.id === id ? { ...e, blurred: !e.blurred } : e));
        state.paperEntries = updated;
        setState({ paperEntries: updated }, { silent: true });
        render();
      };
    });

    wrap.querySelectorAll('[data-del-paper]').forEach((btn) => {
      btn.onclick = () => {
        const id = btn.dataset.delPaper;
        const updated = (state.paperEntries || []).filter((e) => e.id !== id);
        state.paperEntries = updated;
        setState({ paperEntries: updated }, { silent: true });
        render();
      };
    });
  }

  render();
  return wrap;
}

function renderCircleBuilderHtml(circles, heavyCount, brightCount) {
  const total = Math.max(1, circles.length);
  const pct = Math.round((heavyCount / total) * 100);
  return `
    <div class="card stack" id="whole-circles-stage">
      <div class="between">
        <h3 style="margin:0">Whole-Picture Circles Map</h3>
        <span class="badge">${heavyCount} hurt · ${brightCount} bright parts</span>
      </div>
      <p class="muted" style="margin:0">Notice how small the negative piece looks when placed beside everything else that makes you, you (<strong>only ${pct}% of the page</strong>). Tap any circle to remove.</p>

      <div class="circle-arena" role="list" aria-label="Whole picture self-esteem circles">
        ${circles
          .map(
            (c) => `
          <button
            type="button"
            role="listitem"
            class="circle-node ${c.kind === 'heavy' ? 'is-heavy' : 'is-bright'}"
            data-del-circle="${c.id}"
            aria-label="${escapeHtml(c.text)} (${c.kind === 'heavy' ? 'negative part' : 'bright part'}). Click to remove."
          >
            <span>${escapeHtml(c.text)}</span>
          </button>`,
          )
          .join('')}
      </div>

      <div class="row">
        <input id="circle-in" style="flex:1 1 12rem" placeholder="Add a quality, role, hobby, or rough flaw..." />
        <button type="button" class="primary" id="circle-add-bright">+ Bright part</button>
        <button type="button" id="circle-add-heavy">+ Small flaw</button>
      </div>
      <div>
        <button type="button" class="ghost" id="circle-save-png">Save my Circle Map (PNG wallpaper)</button>
      </div>
    </div>
  `;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
