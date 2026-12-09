/**
 * Atmospheric Canvas Scene Engine for Nriti's 5 mood themes.
 * Renders realistic, calm, GPU-light particles tailored to each mood:
 * - monsoon: multi-depth angled raindrops + soft splash ripples
 * - kdrama: warm glowing streetlamp bokeh orbs + gentle evening drift
 * - vicedusk: golden coastal breeze motes over sunset horizon
 * - chaiwood: warm sunlit dust motes floating gently in morning/afternoon light
 * - midnight: twinkling multi-size starfield + soft warm fireflies
 */

let rafId = null;
let currentTheme = '';
let particles = [];
let ripples = [];
let canvasEl = null;
let ctx = null;

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function initParticles(theme, w, h) {
  particles = [];
  ripples = [];

  if (theme === 'monsoon') {
    const count = Math.min(160, Math.floor((w * h) / 7500));
    for (let i = 0; i < count; i++) {
      const depth = 0.4 + Math.random() * 0.8;
      particles.push({
        x: Math.random() * (w + 120) - 60,
        y: Math.random() * h,
        len: 12 + depth * 18,
        speedY: 5.5 + depth * 6.5,
        speedX: -1.1 - depth * 0.7,
        alpha: 0.14 + depth * 0.22,
        width: 0.8 + depth * 0.7,
      });
    }
  } else if (theme === 'kdrama') {
    for (let i = 0; i < 24; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 12 + Math.random() * 38,
        vx: (Math.random() - 0.5) * 0.25,
        vy: -0.12 - Math.random() * 0.25,
        alpha: 0.08 + Math.random() * 0.14,
        warm: i % 2 === 0,
      });
    }
  } else if (theme === 'vicedusk') {
    for (let i = 0; i < 36; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.5 + Math.random() * 3.5,
        vx: 0.2 + Math.random() * 0.35,
        vy: -0.15 + (Math.random() - 0.5) * 0.2,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.25 + Math.random() * 0.35,
      });
    }
  } else if (theme === 'chaiwood') {
    for (let i = 0; i < 42; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.2 + Math.random() * 2.4,
        vx: (Math.random() - 0.5) * 0.16,
        vy: -0.1 - Math.random() * 0.18,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.18 + Math.random() * 0.28,
      });
    }
  } else if (theme === 'midnight') {
    const starCount = Math.min(95, Math.floor((w * h) / 14000));
    for (let i = 0; i < starCount; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * (h * 0.85),
        r: 0.7 + Math.random() * 1.6,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.015 + Math.random() * 0.025,
        warm: i % 5 === 0,
      });
    }
  }
}

function drawFrame(animate = true) {
  if (!canvasEl || !ctx) return;
  const w = canvasEl.width;
  const h = canvasEl.height;
  ctx.clearRect(0, 0, w, h);

  if (currentTheme === 'monsoon') {
    ctx.lineCap = 'round';
    for (const p of particles) {
      ctx.strokeStyle = `rgba(45, 105, 108, ${p.alpha})`;
      ctx.lineWidth = p.width;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.speedX * 1.8, p.y + p.len);
      ctx.stroke();

      if (animate) {
        p.x += p.speedX;
        p.y += p.speedY;
        if (p.y > h) {
          if (Math.random() < 0.22 && ripples.length < 24) {
            ripples.push({ x: p.x, y: h - 10 - Math.random() * 36, r: 2, maxR: 12 + Math.random() * 12, alpha: 0.28 });
          }
          p.y = -p.len - Math.random() * 40;
          p.x = Math.random() * (w + 140) - 40;
        }
      }
    }

    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      ctx.strokeStyle = `rgba(45, 105, 108, ${rp.alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.35, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (animate) {
        rp.r += 0.45;
        rp.alpha -= 0.008;
        if (rp.alpha <= 0 || rp.r > rp.maxR) ripples.splice(i, 1);
      }
    }
  } else if (currentTheme === 'kdrama') {
    for (const p of particles) {
      ctx.fillStyle = p.warm ? `rgba(225, 152, 74, ${p.alpha})` : `rgba(176, 126, 188, ${p.alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      if (animate) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -p.r) {
          p.y = h + p.r;
          p.x = Math.random() * w;
        }
      }
    }
  } else if (currentTheme === 'vicedusk') {
    for (const p of particles) {
      p.phase += 0.03;
      const a = p.alpha * (0.55 + 0.45 * Math.sin(p.phase));
      ctx.fillStyle = `rgba(255, 214, 152, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      if (animate) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x > w + 10) p.x = -10;
        if (p.y < -10) p.y = h + 10;
        if (p.y > h + 10) p.y = -10;
      }
    }
  } else if (currentTheme === 'chaiwood') {
    for (const p of particles) {
      p.phase += 0.025;
      const a = p.alpha * (0.5 + 0.5 * Math.sin(p.phase));
      ctx.fillStyle = `rgba(204, 146, 58, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      if (animate) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -5) {
          p.y = h + 5;
          p.x = Math.random() * w;
        }
      }
    }
  } else if (currentTheme === 'midnight') {
    for (const p of particles) {
      p.phase += p.twinkleSpeed;
      const a = 0.3 + 0.65 * (0.5 + 0.5 * Math.sin(p.phase));
      ctx.fillStyle = p.warm ? `rgba(232, 184, 98, ${a})` : `rgba(241, 233, 216, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  if (animate) {
    rafId = requestAnimationFrame(() => drawFrame(true));
  }
}

export function mountMoodCanvas(container, theme) {
  if (!container) return;

  if (!canvasEl) {
    canvasEl = document.createElement('canvas');
    canvasEl.className = 'mood-canvas';
    container.append(canvasEl);
    ctx = canvasEl.getContext('2d');

    const handleResize = () => {
      if (!canvasEl) return;
      canvasEl.width = window.innerWidth;
      canvasEl.height = window.innerHeight;
      initParticles(currentTheme, canvasEl.width, canvasEl.height);
      if (prefersReducedMotion()) drawFrame(false);
    };
    window.addEventListener('resize', handleResize);
  }

  const themeChanged = currentTheme !== theme;
  currentTheme = theme;

  if (canvasEl.width !== window.innerWidth || canvasEl.height !== window.innerHeight) {
    canvasEl.width = window.innerWidth;
    canvasEl.height = window.innerHeight;
  }

  if (themeChanged || particles.length === 0) {
    initParticles(theme, canvasEl.width, canvasEl.height);
  }

  cancelAnimationFrame(rafId);
  if (prefersReducedMotion()) {
    drawFrame(false);
  } else {
    drawFrame(true);
  }
}
