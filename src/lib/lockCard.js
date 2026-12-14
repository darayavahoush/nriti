/**
 * Generates an offline PNG lock-screen calming card via HTML5 canvas
 * so students can carry grounding steps on their phone without opening the app.
 */

const CARD_PALETTES = {
  monsoon: { bg1: '#0d3538', bg2: '#1a5a5f', accent: '#f4b860', text: '#f6fcfb' },
  kdrama: { bg1: '#25133b', bg2: '#6b3260', accent: '#ff7b93', text: '#fff5fa' },
  vicedusk: { bg1: '#1b1847', bg2: '#b34658', accent: '#ffd166', text: '#fff8f2' },
  chaiwood: { bg1: '#133327', bg2: '#335d40', accent: '#e07a3f', text: '#fff9ed' },
  midnight: { bg1: '#070b18', bg2: '#1b264a', accent: '#f2b459', text: '#f7f1e3' },
  fantasy: { bg1: '#1b0f32', bg2: '#7c386e', accent: '#ffd085', text: '#fdf4ff' },
  goth: { bg1: '#09060b', bg2: '#31101d', accent: '#c93852', text: '#f0e8ea' },
  victorian: { bg1: '#16281c', bg2: '#4a2328', accent: '#dfbe78', text: '#fbf3e0' },
  gta: { bg1: '#120726', bg2: '#a6266b', accent: '#2de2e6', text: '#fdf6ff' },
  rdr: { bg1: '#23130c', bg2: '#6b331d', accent: '#e89d42', text: '#fbf0dc' },
  ghibli: { bg1: '#244e39', bg2: '#4a8594', accent: '#f6c25b', text: '#fffdf2' },
  cyberpunk: { bg1: '#0a1220', bg2: '#1d3354', accent: '#2de2e6', text: '#eefaff' },
};

export function downloadLockScreenCard({
  theme = 'monsoon',
  headline = 'Slow down. You are safe right now.',
  steps = [
    '1. Two quick inhales in through your nose.',
    '2. Long slow exhale out through your mouth.',
    '3. Drop your shoulders. Drink cool water.',
  ],
  footer = 'Helpline if needed anytime: Tele-MANAS 14416 · Emergency 112',
} = {}) {
  const pal = CARD_PALETTES[theme] || CARD_PALETTES.monsoon;
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1920;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;

  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
  grad.addColorStop(0, pal.bg1);
  grad.addColorStop(1, pal.bg2);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Soft celestial glow circle
  ctx.fillStyle = pal.accent;
  ctx.globalAlpha = 0.14;
  ctx.beginPath();
  ctx.arc(540, 520, 310, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Card frame
  ctx.strokeStyle = pal.accent;
  ctx.lineWidth = 4;
  ctx.strokeRect(84, 340, 912, 1140);

  ctx.fillStyle = pal.accent;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('POCKET CALM CARD', 540, 440);

  // Headline wrapped
  ctx.fillStyle = pal.text;
  ctx.font = 'bold 62px Georgia, serif';
  const words = headline.split(' ');
  let line = '';
  let y = 580;
  for (const w of words) {
    const test = line ? `${line} ${w}` : w;
    if (ctx.measureText(test).width > 780) {
      ctx.fillText(line, 540, y);
      line = w;
      y += 78;
    } else {
      line = test;
    }
  }
  if (line) {
    ctx.fillText(line, 540, y);
    y += 110;
  }

  ctx.textAlign = 'left';
  ctx.font = '38px system-ui, -apple-system, sans-serif';
  for (const step of steps) {
    const sWords = step.split(' ');
    let sLine = '';
    for (const sw of sWords) {
      const sTest = sLine ? `${sLine} ${sw}` : sw;
      if (ctx.measureText(sTest).width > 760) {
        ctx.fillText(sLine, 150, y);
        sLine = sw;
        y += 52;
      } else {
        sLine = sTest;
      }
    }
    if (sLine) {
      ctx.fillText(sLine, 150, y);
      y += 74;
    }
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = pal.accent;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(footer, 540, 1410);

  canvas.toBlob((blob) => {
    if (!blob) return;
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nriti-pocket-calm-${theme}.png`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
  }, 'image/png');

  return true;
}

export const REAL_HUMAN_PINGS = [
  {
    label: 'Chai / 5-min company',
    text: 'Hey—having a heavy day. No advice needed, free for chai or sitting quietly for 10 mins?',
  },
  {
    label: 'Exam / stress SOS',
    text: 'Hey, my head is spinning with studies today. Can we catch up for a few minutes later?',
  },
  {
    label: 'Family check-in',
    text: 'Just wanted to hear your voice for 5 minutes today, missing home a bit.',
  },
];
