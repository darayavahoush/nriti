/**
 * Atmospheric Canvas Scene Engine for Nriti's 9 mood worlds.
 * GPU-light particles & shooting stars tailored to each mood, with reduced-motion support.
 */

let rafId = null;
let currentTheme = '';
let particles = [];
let ripples = [];
let shootingStars = [];
let canvasEl = null;
let ctx = null;

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
}

function initParticles(theme, w, h) {
  particles = [];
  ripples = [];
  shootingStars = [];

  if (theme === 'monsoon') {
    const count = Math.min(180, Math.floor((w * h) / 6800));
    for (let i = 0; i < count; i++) {
      const depth = 0.4 + Math.random() * 0.9;
      particles.push({
        x: Math.random() * (w + 120) - 60,
        y: Math.random() * h,
        len: 14 + depth * 20,
        speedY: 6.2 + depth * 6.5,
        speedX: -1.3 - depth * 0.8,
        alpha: 0.22 + depth * 0.28,
        width: 0.9 + depth * 0.8,
      });
    }
  } else if (theme === 'kdrama') {
    // Drifting sakura petals + soft evening bokeh
    for (let i = 0; i < 36; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: i % 3 === 0 ? 14 + Math.random() * 28 : 4 + Math.random() * 5,
        vx: (Math.random() - 0.3) * 0.45,
        vy: i % 3 === 0 ? -0.15 - Math.random() * 0.2 : 0.35 + Math.random() * 0.55,
        phase: Math.random() * Math.PI * 2,
        alpha: i % 3 === 0 ? 0.09 + Math.random() * 0.12 : 0.45 + Math.random() * 0.35,
        petal: i % 3 !== 0,
      });
    }
  } else if (theme === 'vicedusk' || theme === 'gta') {
    const count = theme === 'gta' ? 48 : 38;
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: i % 4 === 0 ? 16 + Math.random() * 34 : 1.8 + Math.random() * 3.5,
        vx: (theme === 'gta' ? 0.45 : 0.25) + Math.random() * 0.4,
        vy: -0.18 + (Math.random() - 0.5) * 0.22,
        phase: Math.random() * Math.PI * 2,
        alpha: i % 4 === 0 ? 0.09 + Math.random() * 0.12 : 0.35 + Math.random() * 0.45,
        cyan: i % 2 === 0,
      });
    }
  } else if (theme === 'chaiwood' || theme === 'victorian') {
    for (let i = 0; i < 48; i++) {
      const isLeaf = i % 3 === 0;
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: isLeaf ? 5 + Math.random() * 6 : 1.5 + Math.random() * 2.8,
        vx: isLeaf ? 0.25 + (Math.random() - 0.5) * 0.35 : (Math.random() - 0.5) * 0.22,
        vy: isLeaf ? 0.28 + Math.random() * 0.35 : -0.12 - Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
        alpha: isLeaf ? 0.34 + Math.random() * 0.24 : 0.24 + Math.random() * 0.36,
        isLeaf,
      });
    }
  } else if (theme === 'fantasy') {
    for (let i = 0; i < 52; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: i % 5 === 0 ? 10 + Math.random() * 18 : 1.6 + Math.random() * 2.6,
        vx: (Math.random() - 0.5) * 0.35,
        vy: -0.25 - Math.random() * 0.35,
        phase: Math.random() * Math.PI * 2,
        alpha: i % 5 === 0 ? 0.14 : 0.4 + Math.random() * 0.45,
        gold: i % 2 === 0,
      });
    }
  } else if (theme === 'goth') {
    for (let i = 0; i < 44; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 1.2 + Math.random() * 2.8,
        vx: (Math.random() - 0.5) * 0.22,
        vy: -0.35 - Math.random() * 0.45,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.28 + Math.random() * 0.42,
        crimson: i % 3 !== 0,
      });
    }
  } else if (theme === 'midnight') {
    const starCount = Math.min(125, Math.floor((w * h) / 11000));
    for (let i = 0; i < starCount; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * (h * 0.88),
        r: 0.8 + Math.random() * 1.9,
        phase: Math.random() * Math.PI * 2,
        twinkleSpeed: 0.02 + Math.random() * 0.03,
        warm: i % 4 === 0,
      });
    }
  } else if (theme === 'rdr') {
    for (let i = 0; i < 48; i++) {
      particles.push({
        x: Math.random() * w,
        y: h * (0.35 + Math.random() * 0.65),
        r: 1.4 + Math.random() * 2.8,
        vx: (Math.random() - 0.35) * 0.45,
        vy: -0.45 - Math.random() * 0.75,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.35 + Math.random() * 0.5,
      });
    }
  } else if (theme === 'ghibli') {
    for (let i = 0; i < 40; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        r: 2.2 + Math.random() * 3.4,
        vx: 0.3 + Math.random() * 0.45,
        vy: -0.15 + (Math.random() - 0.5) * 0.3,
        phase: Math.random() * Math.PI * 2,
        alpha: 0.38 + Math.random() * 0.42,
      });
    }
  } else if (theme === 'cyberpunk') {
    const count = Math.min(150, Math.floor((w * h) / 7600));
    for (let i = 0; i < count; i++) {
      const depth = 0.5 + Math.random() * 0.8;
      particles.push({
        x: Math.random() * (w + 100) - 40,
        y: Math.random() * h,
        len: 14 + depth * 18,
        speedY: 7.5 + depth * 5.8,
        speedX: -1.4,
        alpha: 0.24 + depth * 0.26,
        cyan: i % 2 === 0,
      });
    }
  }
}

function maybeSpawnShootingStar(w, h) {
  if (currentTheme !== 'midnight' && currentTheme !== 'fantasy') return;
  if (shootingStars.length < 2 && Math.random() < 0.015) {
    shootingStars.push({
      x: Math.random() * w * 0.85,
      y: Math.random() * h * 0.38,
      vx: 7 + Math.random() * 5,
      vy: 3.5 + Math.random() * 3,
      len: 70 + Math.random() * 65,
      alpha: 0.95,
    });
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
      const tx = p.x + p.speedX * 1.9;
      const ty = p.y + p.len;
      const grad = ctx.createLinearGradient(p.x, p.y, tx, ty);
      grad.addColorStop(0, 'rgba(198, 244, 244, 0)');
      grad.addColorStop(0.55, `rgba(198, 244, 244, ${(p.alpha * 0.48).toFixed(3)})`);
      grad.addColorStop(1, `rgba(225, 252, 252, ${p.alpha.toFixed(3)})`);
      ctx.strokeStyle = grad;
      ctx.lineWidth = p.width;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();

      if (animate) {
        p.x += p.speedX;
        p.y += p.speedY;
        if (p.y > h) {
          if (Math.random() < 0.2 && ripples.length < 20) {
            ripples.push({ x: p.x, y: h - 14 - Math.random() * 44, r: 2, maxR: 15 + Math.random() * 14, alpha: 0.28 });
          }
          p.y = -p.len - Math.random() * 40;
          p.x = Math.random() * (w + 140) - 40;
        }
      }
    }
    for (let i = ripples.length - 1; i >= 0; i--) {
      const rp = ripples[i];
      ctx.strokeStyle = `rgba(210, 246, 246, ${rp.alpha})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(rp.x, rp.y, rp.r, rp.r * 0.34, 0, 0, Math.PI * 2);
      ctx.stroke();
      if (rp.r > 6) {
        ctx.strokeStyle = `rgba(210, 246, 246, ${(rp.alpha * 0.45).toFixed(3)})`;
        ctx.beginPath();
        ctx.ellipse(rp.x, rp.y, rp.r * 0.56, rp.r * 0.19, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (animate) {
        rp.r += 0.42;
        rp.alpha -= 0.007;
        if (rp.alpha <= 0 || rp.r > rp.maxR) ripples.splice(i, 1);
      }
    }
  } else if (currentTheme === 'kdrama') {
    for (const p of particles) {
      p.phase += 0.025;
      if (p.petal) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.phase);
        ctx.fillStyle = `rgba(255, 168, 200, ${p.alpha})`;
        ctx.beginPath();
        ctx.moveTo(0, -p.r);
        ctx.quadraticCurveTo(p.r * 0.9, -p.r * 0.2, p.r * 0.35, p.r * 0.85);
        ctx.lineTo(0, p.r * 0.55);
        ctx.lineTo(-p.r * 0.35, p.r * 0.85);
        ctx.quadraticCurveTo(-p.r * 0.9, -p.r * 0.2, 0, -p.r);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = `rgba(255, 198, 120, ${p.alpha})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (animate) {
        p.x += p.vx + Math.sin(p.phase) * 0.2;
        p.y += p.vy;
        if (p.y > h + 20) p.y = -20;
        if (p.y < -30) p.y = h + 20;
      }
    }
  } else if (currentTheme === 'vicedusk' || currentTheme === 'gta') {
    for (const p of particles) {
      p.phase += 0.035;
      const a = p.alpha * (0.55 + 0.45 * Math.sin(p.phase));
      if (currentTheme === 'gta') {
        ctx.fillStyle = p.cyan ? `rgba(45, 226, 230, ${a})` : `rgba(255, 56, 152, ${a})`;
      } else {
        ctx.fillStyle = `rgba(255, 214, 152, ${a})`;
      }
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      if (animate) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;
        if (p.y > h + 20) p.y = -20;
      }
    }
  } else if (currentTheme === 'chaiwood' || currentTheme === 'victorian') {
    for (const p of particles) {
      p.phase += 0.024;
      const a = p.alpha * (0.55 + 0.45 * Math.sin(p.phase));
      if (p.isLeaf) {
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(Math.sin(p.phase) * 0.65);
        ctx.fillStyle = currentTheme === 'victorian'
          ? `rgba(186, 152, 74, ${a})`
          : `rgba(92, 168, 108, ${a})`;
        ctx.beginPath();
        ctx.moveTo(-p.r, 0);
        ctx.quadraticCurveTo(0, -p.r * 0.85, p.r, 0);
        ctx.quadraticCurveTo(0, p.r * 0.85, -p.r, 0);
        ctx.fill();
        ctx.restore();
      } else {
        ctx.fillStyle = currentTheme === 'victorian'
          ? `rgba(235, 196, 122, ${a})`
          : `rgba(246, 206, 134, ${a})`;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      if (animate) {
        p.x += p.vx + Math.sin(p.phase) * 0.22;
        p.y += p.vy;
        if (p.y < -12) {
          p.y = h + 12;
          p.x = Math.random() * w;
        }
        if (p.y > h + 14) {
          p.y = -12;
          p.x = Math.random() * w;
        }
      }
    }
  } else if (currentTheme === 'fantasy') {
    for (const p of particles) {
      p.phase += 0.04;
      const a = p.alpha * (0.5 + 0.5 * Math.sin(p.phase));
      ctx.fillStyle = p.gold ? `rgba(255, 214, 132, ${a})` : `rgba(230, 178, 255, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      if (animate) {
        p.x += p.vx + Math.sin(p.phase) * 0.25;
        p.y += p.vy;
        if (p.y < -20) {
          p.y = h + 20;
          p.x = Math.random() * w;
        }
      }
    }
  } else if (currentTheme === 'goth') {
    for (const p of particles) {
      p.phase += 0.03;
      const a = p.alpha * (0.5 + 0.5 * Math.sin(p.phase));
      ctx.fillStyle = p.crimson ? `rgba(218, 62, 88, ${a})` : `rgba(220, 224, 240, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      if (animate) {
        p.x += p.vx + Math.sin(p.phase) * 0.2;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
      }
    }
  } else if (currentTheme === 'rdr') {
    for (const p of particles) {
      p.phase += 0.04;
      const a = p.alpha * (0.55 + 0.45 * Math.sin(p.phase));
      const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.8);
      rg.addColorStop(0, `rgba(255, 206, 120, ${a})`);
      rg.addColorStop(0.5, `rgba(255, 130, 50, ${(a * 0.5).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(255, 90, 20, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 2.8, 0, Math.PI * 2);
      ctx.fill();
      if (animate) {
        p.x += p.vx + Math.sin(p.phase) * 0.3;
        p.y += p.vy;
        if (p.y < -12) {
          p.y = h + 10;
          p.x = Math.random() * w;
        }
      }
    }
  } else if (currentTheme === 'ghibli') {
    for (const p of particles) {
      p.phase += 0.025;
      const a = p.alpha * (0.6 + 0.4 * Math.sin(p.phase));
      const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 2.4);
      rg.addColorStop(0, `rgba(255, 253, 232, ${a})`);
      rg.addColorStop(0.6, `rgba(232, 248, 200, ${(a * 0.35).toFixed(3)})`);
      rg.addColorStop(1, 'rgba(255, 250, 226, 0)');
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 2.4, 0, Math.PI * 2);
      ctx.fill();
      if (animate) {
        p.x += p.vx;
        p.y += p.vy + Math.sin(p.phase) * 0.25;
        if (p.x > w + 16) p.x = -12;
        if (p.y < -12) p.y = h + 12;
        if (p.y > h + 12) p.y = -12;
      }
    }
  } else if (currentTheme === 'cyberpunk') {
    ctx.lineCap = 'round';
    ctx.lineWidth = 1.4;
    for (const p of particles) {
      const tx = p.x + p.speedX * 1.6;
      const ty = p.y + p.len;
      const grad = ctx.createLinearGradient(p.x, p.y, tx, ty);
      grad.addColorStop(0, p.cyan ? 'rgba(48, 228, 240, 0)' : 'rgba(255, 162, 76, 0)');
      grad.addColorStop(1, p.cyan ? `rgba(48, 228, 240, ${p.alpha})` : `rgba(255, 162, 76, ${p.alpha})`);
      ctx.strokeStyle = grad;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(tx, ty);
      ctx.stroke();
      if (animate) {
        p.x += p.speedX;
        p.y += p.speedY;
        if (p.y > h) {
          p.y = -p.len;
          p.x = Math.random() * (w + 100) - 20;
        }
      }
    }
  } else if (currentTheme === 'midnight') {
    for (const p of particles) {
      p.phase += p.twinkleSpeed;
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(p.phase));
      ctx.fillStyle = p.warm ? `rgba(246, 198, 108, ${a})` : `rgba(244, 240, 232, ${a})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Shooting stars in Midnight (Starry Night) & Fantasy Romance
  if (animate) {
    maybeSpawnShootingStar(w, h);
    for (let i = shootingStars.length - 1; i >= 0; i--) {
      const s = shootingStars[i];
      const grad = ctx.createLinearGradient(s.x, s.y, s.x - s.len, s.y - s.len * 0.45);
      grad.addColorStop(0, `rgba(255, 248, 220, ${s.alpha})`);
      grad.addColorStop(1, 'rgba(255, 248, 220, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(s.x, s.y);
      ctx.lineTo(s.x - s.len, s.y - s.len * 0.45);
      ctx.stroke();

      ctx.fillStyle = `rgba(255, 250, 230, ${s.alpha})`;
      ctx.beginPath();
      ctx.arc(s.x, s.y, 2.2, 0, Math.PI * 2);
      ctx.fill();

      s.x += s.vx;
      s.y += s.vy;
      s.alpha -= 0.016;
      if (s.alpha <= 0 || s.x > w + 120 || s.y > h + 120) {
        shootingStars.splice(i, 1);
      }
    }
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
