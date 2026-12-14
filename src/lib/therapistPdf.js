/**
 * Builds a clean therapist session-prep text summary and genuine multi-page .pdf file
 * completely client-side (zero server upload; works offline).
 */

export function buildClinicalSummaryText({
  state,
  includeScores = true,
  includeExercises = true,
  includeChat = true,
} = {}) {
  const dateStr = new Date().toISOString().slice(0, 10);
  const name = state.user?.nickname || 'Student';
  const therapist = state.myTherapist || {};
  const lines = [
    `NRITI THERAPIST SESSION PREP & ACTIVITY REPORT (${dateStr})`,
    `Prepared voluntarily by: ${name} (18+ pilot user)`,
  ];

  if (therapist.name) {
    lines.push(`For session with: ${therapist.name}${therapist.clinic ? ` (${therapist.clinic})` : ''}`);
  }
  lines.push('');

  const moods = Array.isArray(state.moodLogs) ? state.moodLogs.slice(0, 6) : [];
  if (moods.length > 0) {
    lines.push('RECENT MOOD CHECK-INS:');
    for (const m of moods) {
      const when = m.ts ? new Date(m.ts).toLocaleDateString() : '';
      lines.push(`  • ${when ? `[${when}] ` : ''}${m.mood || m.label || 'Check-in'}${m.note ? ` — ${m.note}` : ''}`);
    }
    lines.push('');
  }

  if (includeScores) {
    const scores = Array.isArray(state.lastTestScores) ? state.lastTestScores.slice(0, 5) : [];
    lines.push('SELF-CHECK SCREENINGS (NON-DIAGNOSTIC):');
    if (scores.length > 0) {
      for (const s of scores) {
        const when = s.ts ? new Date(s.ts).toLocaleDateString() : '';
        lines.push(`  • ${String(s.testId || 'Check').toUpperCase()}: ${s.total}/${s.max} (${String(s.band || '').replace(/_/g, ' ')})${when ? ` on ${when}` : ''}`);
      }
    } else {
      lines.push('  • No self-check screenings saved on this device yet.');
    }
    lines.push('');
  }

  if (includeExercises) {
    const abc = Array.isArray(state.abcEntries) ? state.abcEntries.slice(0, 4) : [];
    const therapy = Array.isArray(state.therapyLogs) ? state.therapyLogs.slice(0, 8) : [];
    const paper = Array.isArray(state.paperEntries) ? state.paperEntries.slice(0, 4) : [];

    lines.push('CBT / DBT / ACT / GROUNDING EXERCISES PRACTICED:');
    if (abc.length === 0 && therapy.length === 0 && paper.length === 0) {
      lines.push('  • No structured exercises logged yet.');
    } else {
      for (const a of abc) {
        lines.push(`  • CBT ABC Check — Event: ${a.a || '-'} | Thought: ${a.b || '-'} | Reframe: ${a.d || '-'}`);
      }
      for (const t of therapy) {
        const when = t.ts ? new Date(t.ts).toLocaleDateString() : '';
        lines.push(`  • ${t.technique || 'Exercise'}${when ? ` (${when})` : ''}: ${t.summary || ''}`);
      }
      for (const p of paper) {
        lines.push(`  • Pen & Paper (${p.title || 'Reflection'}): ${p.reflection || p.shiftMood || 'Completed offline sheet'}`);
      }
    }
    lines.push('');
  }

  if (includeChat) {
    const userMsgs = (state.messages || [])
      .filter((m) => m && m.sender === 'user' && typeof m.text === 'string')
      .slice(-6);
    lines.push('RECENT THOUGHTS SHARED IN NRITI:');
    if (userMsgs.length > 0) {
      userMsgs.forEach((m, i) => {
        lines.push(`  ${i + 1}. "${m.text.slice(0, 180)}"`);
      });
    } else {
      lines.push('  • (User prefers to share directly during the session.)');
    }
    lines.push('');
  }

  lines.push('QUESTIONS / TOPICS TO COVER IN SESSION:');
  lines.push('  • [What felt heaviest this week / what support would help most]');
  lines.push('');
  lines.push('Disclaimer: Nriti is an AI self-support tool, not a clinician. Screenings are non-diagnostic.');
  return lines.join('\n');
}

function wrapCanvasLines(ctx, text, maxWidth) {
  const out = [];
  for (const rawLine of String(text || '').split('\n')) {
    if (!rawLine.trim()) {
      out.push('');
      continue;
    }
    const words = rawLine.split(' ');
    let cur = '';
    for (const w of words) {
      const test = cur ? `${cur} ${w}` : w;
      if (ctx.measureText(test).width > maxWidth && cur) {
        out.push(cur);
        cur = w;
      } else {
        cur = test;
      }
    }
    if (cur) out.push(cur);
  }
  return out;
}

function buildPdfBytesFromJpegPages(pages) {
  const enc = new TextEncoder();
  const parts = [];
  let offset = 0;
  const xref = [0];

  const pushStr = (s) => {
    const b = enc.encode(s);
    parts.push(b);
    offset += b.length;
  };
  const pushBytes = (b) => {
    parts.push(b);
    offset += b.length;
  };

  pushStr('%PDF-1.4\n%\xFF\xFF\xFF\xFF\n');

  const n = pages.length;
  // Object map:
  // 1 = Catalog, 2 = Pages, per page i (0..n-1): Page=(3+3i), Content=(4+3i), Image=(5+3i)
  xref[1] = offset;
  pushStr('1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n');

  const kids = pages.map((_, i) => `${3 + 3 * i} 0 R`).join(' ');
  xref[2] = offset;
  pushStr(`2 0 obj\n<< /Type /Pages /Kids [ ${kids} ] /Count ${n} >>\nendobj\n`);

  const pageW = 595; // A4 portrait points
  const pageH = 842;

  pages.forEach((pg, i) => {
    const pageObj = 3 + 3 * i;
    const contentObj = 4 + 3 * i;
    const imgObj = 5 + 3 * i;

    xref[pageObj] = offset;
    pushStr(
      `${pageObj} 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pageW} ${pageH}] /Resources << /XObject << /Im${i} ${imgObj} 0 R >> >> /Contents ${contentObj} 0 R >>\nendobj\n`,
    );

    const streamCmd = `q\n${pageW} 0 0 ${pageH} 0 0 cm\n/Im${i} Do\nQ\n`;
    xref[contentObj] = offset;
    pushStr(`${contentObj} 0 obj\n<< /Length ${streamCmd.length} >>\nstream\n${streamCmd}endstream\nendobj\n`);

    xref[imgObj] = offset;
    pushStr(
      `${imgObj} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${pg.width} /Height ${pg.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${pg.jpegBytes.length} >>\nstream\n`,
    );
    pushBytes(pg.jpegBytes);
    pushStr('\nendstream\nendobj\n');
  });

  const xrefPos = offset;
  const totalObjs = 3 + 3 * n;
  pushStr(`xref\n0 ${totalObjs}\n`);
  pushStr('0000000000 65535 f \n');
  for (let id = 1; id < totalObjs; id++) {
    pushStr(`${String(xref[id]).padStart(10, '0')} 00000 n \n`);
  }
  pushStr(`trailer\n<< /Size ${totalObjs} /Root 1 0 R >>\nstartxref\n${xrefPos}\n%%EOF`);

  const merged = new Uint8Array(offset);
  let cursor = 0;
  for (const chunk of parts) {
    merged.set(chunk, cursor);
    cursor += chunk.length;
  }
  return merged;
}

/**
 * Generates and downloads a real multi-page .pdf clinical prep sheet cleanly offline.
 */
export function downloadTherapistPdf({ state, summaryText }) {
  const text = summaryText || buildClinicalSummaryText({ state });
  const w = 1190;
  const h = 1684;
  const marginX = 90;
  const maxTextW = w - marginX * 2;
  const lineHeight = 32;

  const measureCanvas = document.createElement('canvas');
  const mctx = measureCanvas.getContext('2d');
  if (!mctx) return false;
  mctx.font = '22px "Atkinson Hyperlegible", system-ui, -apple-system, sans-serif';
  const wrapped = wrapCanvasLines(mctx, text, maxTextW);

  const linesPerPage = 40;
  const pageChunks = [];
  for (let i = 0; i < wrapped.length; i += linesPerPage) {
    pageChunks.push(wrapped.slice(i, i + linesPerPage));
  }
  if (pageChunks.length === 0) pageChunks.push(['No summary items selected.']);

  const jpegPages = pageChunks.map((lines, pageIdx) => {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');

    // Warm editorial paper & subtle double lithograph rule
    ctx.fillStyle = '#fbf7ee';
    ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = '#196b65';
    ctx.lineWidth = 4;
    ctx.strokeRect(42, 42, w - 84, h - 84);
    ctx.strokeStyle = '#c87e28';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(52, 52, w - 104, h - 104);

    // Header
    ctx.fillStyle = '#14233c';
    ctx.font = '700 34px Georgia, serif';
    ctx.fillText('Nriti — Session Prep & Wellbeing Summary', marginX, 128);
    ctx.fillStyle = '#4f5d73';
    ctx.font = '20px system-ui, sans-serif';
    ctx.fillText(`Generated ${new Date().toLocaleDateString()} · Page ${pageIdx + 1} of ${pageChunks.length}`, marginX, 166);

    ctx.strokeStyle = '#c87e28';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(marginX, 188);
    ctx.lineTo(w - marginX, 188);
    ctx.stroke();

    let y = 240;
    for (const ln of lines) {
      const isHeading = /^[A-Z0-9\s/()&-]+:$/.test(ln.trim()) || ln.startsWith('NRITI THERAPIST');
      ctx.fillStyle = isHeading ? '#196b65' : '#14233c';
      ctx.font = isHeading ? '700 23px system-ui, sans-serif' : '22px system-ui, sans-serif';
      ctx.fillText(ln, marginX, y);
      y += lineHeight;
    }

    ctx.fillStyle = '#4f5d73';
    ctx.font = '18px system-ui, sans-serif';
    ctx.fillText('24/7 Free Crisis Support: Tele-MANAS 14416 · Emergency 112 · Non-diagnostic summary', marginX, h - 78);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    const base64 = dataUrl.split(',')[1];
    const bin = atob(base64);
    const bytes = new Uint8Array(bin.length);
    for (let k = 0; k < bin.length; k++) bytes[k] = bin.charCodeAt(k);
    return { width: w, height: h, jpegBytes: bytes };
  });

  const pdfBytes = buildPdfBytesFromJpegPages(jpegPages);
  const blob = new Blob([pdfBytes], { type: 'application/pdf' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `nriti-therapist-report-${new Date().toISOString().slice(0, 10)}.pdf`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1500);
  return true;
}
