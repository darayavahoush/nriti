/**
 * Always-available Urgent Help dialog (works offline).
 * Shows Tele-MANAS 14416, Emergency 112, trusted person prompt, and who-to-see clarity.
 */
let openDirHandler = null;

export function ensureHelpDialog({ onOpenDirectory } = {}) {
  if (typeof onOpenDirectory === 'function') openDirHandler = onOpenDirectory;
  let dlg = document.getElementById('urgent-help-dialog');
  if (dlg) return dlg;

  dlg = document.createElement('dialog');
  dlg.id = 'urgent-help-dialog';
  dlg.setAttribute('aria-labelledby', 'urgent-help-heading');

  dlg.innerHTML = `
    <div class="stack">
      <h2 id="urgent-help-heading">You deserve a real person now</h2>
      <p id="urgent-custom-msg" class="muted">Crisis support is always free, confidential, and available 24/7—even without internet.</p>
      <a class="call" href="tel:14416">Call Tele-MANAS 14416</a>
      <a class="call" href="tel:112">Emergency 112</a>
      <div class="grid-2">
        <a class="ext-btn" href="tel:9152987821">iCall 9152987821</a>
        <a class="ext-btn" href="tel:+919999666555">Vandrevala 24/7</a>
      </div>
      <div class="card">
        <p><strong>Message someone you trust:</strong></p>
        <p class="muted" style="margin:0">“I’m not okay right now. Can you call me or come sit with me?”</p>
      </div>
      <p class="muted" style="margin:0">
        <strong>Counsellor:</strong> a specific current problem.<br/>
        <strong>Therapist:</strong> deeper or returning patterns.<br/>
        <strong>Psychiatrist:</strong> medical diagnosis &amp; medicines.
      </p>
      <button type="button" id="urgent-open-dir" class="ghost">Browse free NGOs &amp; ₹100+ therapists →</button>
      <form method="dialog">
        <button type="submit" style="width:100%">Close</button>
      </form>
    </div>
  `;
  dlg.querySelector('#urgent-open-dir').onclick = () => {
    dlg.close();
    openDirHandler?.();
  };
  document.body.append(dlg);
  return dlg;
}

export function openHelpDialog(customMessage = '') {
  const dlg = ensureHelpDialog();
  const msgEl = dlg.querySelector('#urgent-custom-msg');
  if (customMessage) {
    msgEl.textContent = customMessage;
  } else {
    msgEl.textContent = 'Crisis support is always free, confidential, and available 24/7—even without internet.';
  }
  if (!dlg.open) dlg.showModal();
}
