'use strict';


  /* ------------------------------------------------------------------ */
  /*  Background data                                                    */
  /* ------------------------------------------------------------------ */

  const bgRand = mulberry32(20261229);
  const stars = Array.from({ length: 175 }, () => ({
    x: bgRand() * STAR_TILE,
    yf: Math.pow(bgRand(), 0.86) * 0.96,
    r: 0.5 + Math.pow(bgRand(), 2) * 1.7,
    phase: bgRand() * TAU,
    twinkle: 0.6 + bgRand() * 1.8,
    factor: 0.015 + bgRand() * 0.09,
    warm: bgRand() > 0.72,
    big: bgRand() > 0.9
  }));

  const fireflies = Array.from({ length: 16 }, () => ({
    x: bgRand(),
    off: -150 + bgRand() * 280,
    phase: bgRand() * TAU,
    speed: 0.4 + bgRand() * 0.8,
    drift: 0.4 + bgRand() * 0.9,
    size: 1.2 + bgRand() * 1.6
  }));

  const shooting = { star: null, next: 3.2 };

  function updateBackground(dt) {
    if (reduceMotion) return;
    if (shooting.star) {
      const s = shooting.star;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.life -= dt;
      if (s.life <= 0) {
        shooting.star = null;
        shooting.next = rand(4.5, 9.5);
      }
    } else {
      shooting.next -= dt;
      if (shooting.next <= 0) {
        shooting.star = {
          x: rand(viewW * 0.12, viewW * 0.78),
          y: rand(baseScreenY * 0.08, baseScreenY * 0.38),
          vx: rand(280, 430),
          vy: rand(90, 165),
          life: rand(0.62, 0.92),
          maxLife: 0.92
        };
      }
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Drawing helpers                                                    */
  /* ------------------------------------------------------------------ */

  function roundRectPath(x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.arcTo(x + w, y, x + w, y + h, rr);
    ctx.arcTo(x + w, y + h, x, y + h, rr);
    ctx.arcTo(x, y + h, x, y, rr);
    ctx.arcTo(x, y, x + w, y, rr);
    ctx.closePath();
  }

  function starPath(cx, cy, outer, inner, points, rot) {
    const n = points || 4;
    const r0 = rot || 0;
    ctx.beginPath();
    for (let i = 0; i < n * 2; i++) {
      const angle = r0 - Math.PI / 2 + (i * Math.PI) / n;
      const r = i % 2 === 0 ? outer : inner;
      const px = cx + Math.cos(angle) * r;
      const py = cy + Math.sin(angle) * r;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }

  /* ------------------------------------------------------------------ */
  /*  Background drawing                                                 */
  /* ------------------------------------------------------------------ */

  function drawSky() {
    const g = ctx.createLinearGradient(0, 0, 0, viewH);
    g.addColorStop(0, '#050817');
    g.addColorStop(0.32, '#0c1336');
    g.addColorStop(0.54, '#211a4f');
    g.addColorStop(0.66, '#42275f');
    g.addColorStop(0.8, '#241743');
    g.addColorStop(1, '#0b0a23');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, viewW, viewH);

    const glow = ctx.createRadialGradient(
      viewW * 0.76, baseScreenY + 30, 10,
      viewW * 0.76, baseScreenY + 30, Math.max(viewW * 0.55, 380)
    );
    glow.addColorStop(0, 'rgba(255, 142, 99, 0.15)');
    glow.addColorStop(0.45, 'rgba(255, 120, 110, 0.055)');
    glow.addColorStop(1, 'rgba(255, 110, 100, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, viewW, viewH);
  }

  function drawAurora(t) {
    const tm = reduceMotion ? 0 : t;
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    const bands = [
      { y: baseScreenY * 0.27, amp: 34, col: '116,232,214', alpha: 0.10, freq: 0.0042, speed: 0.045, phase: 0.4, height: 140 },
      { y: baseScreenY * 0.37, amp: 28, col: '154,124,255', alpha: 0.10, freq: 0.0034, speed: -0.035, phase: 2.1, height: 125 },
      { y: baseScreenY * 0.19, amp: 22, col: '255,130,170', alpha: 0.055, freq: 0.005, speed: 0.03, phase: 4.0, height: 95 }
    ];

    for (let b = 0; b < bands.length; b++) {
      const band = bands[b];
      const top = band.y - band.height * 0.6;
      const bot = band.y + band.height * 0.6;
      const grad = ctx.createLinearGradient(0, top, 0, bot);
      grad.addColorStop(0, 'rgba(' + band.col + ',0)');
      grad.addColorStop(0.5, 'rgba(' + band.col + ',' + band.alpha + ')');
      grad.addColorStop(1, 'rgba(' + band.col + ',0)');
      ctx.fillStyle = grad;

      ctx.beginPath();
      for (let x = -24; x <= viewW + 24; x += 24) {
        const y = band.y
          + Math.sin(x * band.freq + tm * band.speed + band.phase) * band.amp
          + Math.sin(x * band.freq * 2.4 - tm * band.speed * 0.7 + band.phase) * band.amp * 0.35;
        if (x === -24) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      for (let x = viewW + 24; x >= -24; x -= 24) {
        const y = band.y + band.height * 0.9
          + Math.sin(x * band.freq * 1.15 + tm * band.speed * 0.8 + band.phase + 1.1) * band.amp * 0.7
          + Math.sin(x * band.freq * 2.6 + tm * band.speed * 0.4) * band.amp * 0.3;
        ctx.lineTo(x, y);
      }
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawStars(t) {
    const maxY = baseScreenY - 26;
    const tm = reduceMotion ? 0 : t;
    for (let i = 0; i < stars.length; i++) {
      const s = stars[i];
      const y = 14 + s.yf * (maxY - 14);
      if (y > maxY) continue;
      let x = (s.x - cameraX * s.factor) % STAR_TILE;
      if (x < 0) x += STAR_TILE;

      for (let xx = x - STAR_TILE; xx < viewW + 6; xx += STAR_TILE) {
        if (xx < -8) continue;
        const tw = reduceMotion ? 0.8 : 0.56 + 0.44 * Math.sin(tm * s.twinkle + s.phase);
        ctx.globalAlpha = clamp(tw * (0.35 + 0.55 * (1 - s.yf * 0.5)), 0, 1);
        ctx.fillStyle = s.warm ? '#ffe4b0' : '#dfe8ff';
        if (s.big) {
          ctx.globalAlpha *= 0.25;
          ctx.beginPath();
          ctx.arc(xx, y, s.r * 3.4, 0, TAU);
          ctx.fill();
          ctx.globalAlpha = clamp(tw * 0.92, 0, 1);
          starPath(xx, y, s.r * 2.7, s.r * 0.62, 4, tm * 0.04 + s.phase);
          ctx.fill();
        } else {
          ctx.beginPath();
          ctx.arc(xx, y, s.r, 0, TAU);
          ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;
  }

  function drawShootingStar() {
    const s = shooting.star;
    if (!s) return;
    const alpha = clamp(s.life * 2.4, 0, 1);
    const tailX = s.x - s.vx * 0.26;
    const tailY = s.y - s.vy * 0.26;
    const grad = ctx.createLinearGradient(tailX, tailY, s.x, s.y);
    grad.addColorStop(0, 'rgba(255, 238, 210, 0)');
    grad.addColorStop(0.7, 'rgba(255, 238, 210, ' + (alpha * 0.55) + ')');
    grad.addColorStop(1, 'rgba(255, 250, 232, ' + alpha + ')');
    ctx.save();
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(tailX, tailY);
    ctx.lineTo(s.x, s.y);
    ctx.stroke();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#fff6dd';
    ctx.beginPath();
    ctx.arc(s.x, s.y, 2.2, 0, TAU);
    ctx.fill();
    ctx.restore();
  }

  function drawMoon(t) {
    const mx = viewW - clamp(viewW * 0.14, 110, 200);
    const my = Math.min(baseScreenY * 0.3, 255);
    const mr = clamp(viewW * 0.062, 52, 80);
    const tm = reduceMotion ? 0 : t;

    const glow = ctx.createRadialGradient(mx, my, mr * 0.4, mx, my, mr * 3.2);
    glow.addColorStop(0, 'rgba(255, 207, 140, 0.22)');
    glow.addColorStop(0.4, 'rgba(255, 168, 112, 0.08)');
    glow.addColorStop(1, 'rgba(255, 150, 100, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(mx, my, mr * 3.2, 0, TAU);
    ctx.fill();

    ctx.save();
    ctx.beginPath();
    ctx.arc(mx, my, mr, 0, TAU);
    ctx.clip();
    const disc = ctx.createLinearGradient(mx - mr, my - mr, mx + mr, my + mr);
    disc.addColorStop(0, '#fff8e6');
    disc.addColorStop(0.5, '#ffe3ae');
    disc.addColorStop(1, '#f4ad6d');
    ctx.fillStyle = disc;
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);

    const shade = ctx.createRadialGradient(mx - mr * 0.35, my - mr * 0.3, mr * 0.15, mx, my, mr * 1.2);
    shade.addColorStop(0, 'rgba(255, 255, 240, 0.22)');
    shade.addColorStop(0.6, 'rgba(255, 220, 170, 0)');
    shade.addColorStop(1, 'rgba(163, 85, 80, 0.24)');
    ctx.fillStyle = shade;
    ctx.fillRect(mx - mr, my - mr, mr * 2, mr * 2);

    ctx.fillStyle = 'rgba(176, 100, 80, 0.13)';
    const craters = [
      [-0.32, -0.16, 0.22],
      [0.24, 0.08, 0.17],
      [-0.06, 0.36, 0.14],
      [0.33, -0.34, 0.09],
      [-0.46, 0.3, 0.08],
      [0.1, -0.18, 0.065]
    ];
    for (let i = 0; i < craters.length; i++) {
      const c = craters[i];
      ctx.beginPath();
      ctx.arc(mx + c[0] * mr, my + c[1] * mr, c[2] * mr, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    ctx.save();
    ctx.strokeStyle = 'rgba(255, 232, 190, 0.13)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.arc(mx, my, mr + 12, 0, TAU);
    ctx.stroke();
    ctx.globalAlpha = 0.7;
    ctx.fillStyle = '#fff2cf';
    starPath(mx - mr * 1.75, my - mr * 0.3, 4.6, 1.2, 4, tm * 0.1);
    ctx.fill();
    starPath(mx + mr * 0.4, my - mr * 1.62, 3.2, 0.9, 4, 0.4 - tm * 0.08);
    ctx.fill();
    ctx.restore();
  }

  function drawCloudRidge(layer, t) {
    const tm = reduceMotion ? 0 : t;
    const topY = baseScreenY + layer.y;
    ctx.save();
    ctx.globalAlpha = layer.alpha;
    ctx.fillStyle = layer.color;

    // soft puffs that break up the silhouette
    const spacing = layer.spacing;
    const shift = ((cameraX * layer.parallax + tm * layer.speed) % spacing + spacing) % spacing;
    for (let bx = -spacing * 1.2; bx < viewW + spacing * 1.5; bx += spacing) {
      const px = bx - shift + spacing * 0.3;
      const py = topY - layer.ry * 0.35 + Math.sin(bx * 0.011 + layer.phase) * layer.amp * 0.22;
      ctx.beginPath();
      ctx.ellipse(px, py, layer.rx, layer.ry, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(px + layer.rx * 0.72, py + layer.ry * 0.25, layer.rx * 0.62, layer.ry * 0.68, 0, 0, TAU);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(px - layer.rx * 0.66, py + layer.ry * 0.35, layer.rx * 0.54, layer.ry * 0.58, 0, 0, TAU);
      ctx.fill();
    }

    // rolling body of cloud
    ctx.beginPath();
    ctx.moveTo(-24, topY + layer.amp);
    for (let x = -24; x <= viewW + 24; x += 18) {
      const wx = x + cameraX * layer.parallax + tm * layer.speed;
      const yy = topY
        + Math.sin(wx * 0.008 + layer.phase) * layer.amp
        + Math.sin(wx * 0.019 + layer.phase * 1.7) * layer.amp * 0.35;
      ctx.lineTo(x, yy);
    }
    ctx.lineTo(viewW + 24, viewH + 20);
    ctx.lineTo(-24, viewH + 20);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  const backCloudLayers = [
    { y: 112, amp: 12, color: '#3a2b6b', alpha: 0.5, rx: 70, ry: 13, spacing: 150, parallax: 0.12, speed: 4, phase: 0.6 },
    { y: 146, amp: 16, color: '#261d52', alpha: 0.82, rx: 92, ry: 17, spacing: 210, parallax: 0.22, speed: 6, phase: 2.4 }
  ];
  const frontCloudLayer = {
    y: 224, amp: 22, color: '#100d2c', alpha: 1, rx: 120, ry: 24, spacing: 260, parallax: 0.36, speed: 9, phase: 4.2
  };

  function drawBackClouds(t) {
    for (let i = 0; i < backCloudLayers.length; i++) {
      drawCloudRidge(backCloudLayers[i], t);
    }
  }

  function drawFrontClouds(t) {
    drawCloudRidge(frontCloudLayer, t);
    const fade = ctx.createLinearGradient(0, baseScreenY + 250, 0, viewH);
    fade.addColorStop(0, 'rgba(6, 7, 22, 0)');
    fade.addColorStop(0.65, 'rgba(6, 7, 22, 0.55)');
    fade.addColorStop(1, 'rgba(6, 7, 22, 0.94)');
    ctx.fillStyle = fade;
    ctx.fillRect(0, Math.max(0, baseScreenY + 250), viewW, viewH - Math.max(0, baseScreenY + 250));
  }

  function drawFireflies(t) {
    const tm = reduceMotion ? 0 : t;
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < fireflies.length; i++) {
      const f = fireflies[i];
      let x = f.x * viewW + Math.sin(tm * f.speed + f.phase) * 30 + tm * 3;
      x = ((x % (viewW + 80)) + viewW + 80) % (viewW + 80) - 40;
      const y = baseScreenY + f.off + Math.sin(tm * f.drift + f.phase * 1.7) * 22;
      if (y > viewH + 12 || y < -12) continue;
      const glow = 0.45 + 0.55 * Math.sin(tm * f.speed * 2.1 + f.phase);
      ctx.globalAlpha = 0.1 + glow * 0.16;
      ctx.fillStyle = '#ffc471';
      ctx.beginPath();
      ctx.arc(x, y, f.size * 3.4, 0, TAU);
      ctx.fill();
      ctx.globalAlpha = 0.48 + glow * 0.46;
      ctx.fillStyle = '#fff0c2';
      ctx.beginPath();
      ctx.arc(x, y, f.size * 0.92, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }

  /* ------------------------------------------------------------------ */
  /*  World drawing                                                      */
  /* ------------------------------------------------------------------ */

  function drawLantern(p, isTarget, t) {
    const x = p.x - cameraX;
    const y = baseScreenY + p.y;
    const w = p.w;
    const tm = reduceMotion ? 0 : t;
    const pulse = 0.5 + 0.5 * Math.sin(tm * 2.1 + p.index * 1.37);

    if (x < -w * 1.5 || x > viewW + w * 1.5) return;

    // warm halo
    const glowR = w * 1.14 + pulse * 6;
    const glow = ctx.createRadialGradient(x, y + 30, 4, x, y + 30, glowR);
    glow.addColorStop(0, isTarget ? 'rgba(255, 190, 112, 0.33)' : 'rgba(255, 170, 95, 0.23)');
    glow.addColorStop(0.45, 'rgba(255, 140, 80, 0.09)');
    glow.addColorStop(1, 'rgba(255, 120, 70, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y + 30, glowR, 0, TAU);
    ctx.fill();

    // lantern body
    const topY = y + 2;
    const bodyH = 58;
    const bottomY = topY + bodyH;
    const bw = w * 0.44;

    ctx.beginPath();
    ctx.moveTo(x - bw, topY);
    ctx.bezierCurveTo(x - w * 0.53, topY + 10, x - w * 0.52, topY + 31, x - w * 0.36, topY + 45);
    ctx.bezierCurveTo(x - w * 0.30, topY + 51, x - w * 0.26, topY + 55, x - w * 0.20, bottomY);
    ctx.quadraticCurveTo(x, bottomY + 7, x + w * 0.20, bottomY);
    ctx.bezierCurveTo(x + w * 0.26, topY + 55, x + w * 0.30, topY + 51, x + w * 0.36, topY + 45);
    ctx.bezierCurveTo(x + w * 0.52, topY + 31, x + w * 0.53, topY + 10, x + bw, topY);
    ctx.closePath();

    const bodyGrad = ctx.createLinearGradient(0, topY, 0, bottomY + 5);
    bodyGrad.addColorStop(0, '#ffecb8');
    bodyGrad.addColorStop(0.34, '#ffc374');
    bodyGrad.addColorStop(0.72, '#ff9657');
    bodyGrad.addColorStop(1, '#d85348');
    ctx.fillStyle = bodyGrad;
    ctx.fill();

    ctx.save();
    ctx.clip();
    const inner = ctx.createRadialGradient(x, topY + 36, 2, x, topY + 36, w * 0.42);
    inner.addColorStop(0, 'rgba(255, 250, 220, 0.95)');
    inner.addColorStop(0.55, 'rgba(255, 226, 160, 0.35)');
    inner.addColorStop(1, 'rgba(255, 200, 120, 0)');
    ctx.fillStyle = inner;
    ctx.fillRect(x - w * 0.6, topY - 4, w * 1.2, bodyH + 16);

    ctx.lineWidth = 1.2;
    ctx.strokeStyle = 'rgba(120, 48, 48, 0.22)';
    const ribs = [-0.25, 0, 0.25];
    for (let i = 0; i < ribs.length; i++) {
      const k = ribs[i];
      ctx.beginPath();
      ctx.moveTo(x + k * w * 0.85, topY);
      ctx.quadraticCurveTo(x + k * w * 1.42, topY + 28, x + k * w * 0.55, bottomY + 5);
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(120, 48, 48, 0.13)';
    for (let i = 0; i < 2; i++) {
      const yy = topY + 20 + i * 20;
      ctx.beginPath();
      ctx.moveTo(x - w * 0.56, yy);
      ctx.quadraticCurveTo(x, yy + 7, x + w * 0.56, yy);
      ctx.stroke();
    }
    ctx.restore();

    // bottom cap
    roundRectPath(x - w * 0.28, bottomY - 2, w * 0.56, 6, 2.5);
    ctx.fillStyle = '#4a2849';
    ctx.fill();

    // tassel
    const sway = Math.sin(tm * 1.7 + p.index * 1.1) * 0.16;
    ctx.save();
    ctx.translate(x, bottomY + 3);
    ctx.rotate(sway);
    ctx.strokeStyle = 'rgba(90, 48, 72, 0.82)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(0, 12);
    ctx.stroke();
    ctx.fillStyle = '#ffd587';
    ctx.beginPath();
    ctx.arc(0, 13, 2.8, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = '#f27b5f';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 1.8, 16);
      ctx.lineTo(i * 3, 25);
      ctx.stroke();
    }
    ctx.restore();

    // lacquered rim / platform top
    const rimX = x - w / 2 + 5;
    const rimY = y - 4;
    const rimW = w - 10;
    const rimH = 10;
    roundRectPath(rimX, rimY, rimW, rimH, 5);
    const rimGrad = ctx.createLinearGradient(0, rimY, 0, rimY + rimH);
    rimGrad.addColorStop(0, '#5c3363');
    rimGrad.addColorStop(0.5, '#3a2148');
    rimGrad.addColorStop(1, '#231435');
    ctx.fillStyle = rimGrad;
    ctx.fill();
    ctx.strokeStyle = 'rgba(255, 196, 130, 0.22)';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(rimX + 7, rimY + 1.9);
    ctx.lineTo(rimX + rimW - 7, rimY + 1.9);
    ctx.strokeStyle = 'rgba(255, 226, 176, 0.44)';
    ctx.lineWidth = 1.4;
    ctx.lineCap = 'round';
    ctx.stroke();

    // tiny glint on the next lantern
    if (isTarget && mode === 'playing' && !charging) {
      const tw = 0.55 + 0.45 * Math.sin(tm * 3 + p.index);
      ctx.save();
      ctx.globalAlpha = tw;
      ctx.fillStyle = '#fff0c2';
      starPath(x, rimY - 21, 5.6, 1.6, 4, tm * 0.55);
      ctx.fill();
      ctx.restore();
    }
  }

  function drawPreview(t) {
    const preview = computePreview(charge);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < preview.dots.length; i++) {
      const d = preview.dots[i];
      const frac = i / Math.max(1, preview.dots.length - 1);
      ctx.globalAlpha = (1 - frac) * 0.74 + 0.12;
      ctx.fillStyle = '#ffe6b0';
      ctx.beginPath();
      ctx.arc(d.x - cameraX, baseScreenY + d.y, 2.7 - frac * 1.0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();

    if (preview.landing) {
      const landing = preview.landing;
      const p = landing.platform;
      const lx = landing.x - cameraX;
      const ly = baseScreenY + landing.y - 2;
      const good = Math.abs(landing.x - p.x) <= perfectWindow(p.w);
      const pulse = 0.5 + 0.5 * Math.sin(t * 7);

      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      if (good) {
        ctx.strokeStyle = 'rgba(255, 242, 198, 0.9)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 15 + pulse * 2.5, 6 + pulse * 1.2, 0, 0, TAU);
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255, 214, 138, 0.42)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 23 + pulse * 3, 9 + pulse * 1.3, 0, 0, TAU);
        ctx.stroke();
      } else {
        ctx.strokeStyle = 'rgba(255, 230, 180, 0.62)';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.ellipse(lx, ly, 12, 5, 0, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawTrail() {
    for (let i = 0; i < trail.length; i++) {
      const m = trail[i];
      const a = clamp(m.life / m.maxLife, 0, 1);
      const x = m.x - cameraX;
      const y = baseScreenY + m.y;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = a * 0.8;
      ctx.fillStyle = m.color;
      if (m.shape === 'star') {
        starPath(x, y, m.size * (0.6 + 0.4 * a), m.size * 0.3, 4, m.rot);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(x, y, m.size * 0.6, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawLumi(t) {
    if (!player) return;
    const px = player.x - cameraX;
    const py = baseScreenY + player.y + FEET_OFFSET;
    const tm = reduceMotion ? 0 : t;
    const grounded = player.grounded;
    const c = mode === 'playing' && charging ? charge : 0;
    const land = landSquash;

    // soft contact shadow on the rim
    if (grounded) {
      ctx.save();
      ctx.globalAlpha = 0.32;
      ctx.fillStyle = '#170d2d';
      ctx.beginPath();
      ctx.ellipse(px, py + 2, 24 * (1 - 0.15 * c), 5.5, 0, 0, TAU);
      ctx.fill();
      ctx.restore();
    }

    // halo around the little fox
    const halo = ctx.createRadialGradient(px, py - 32, 4, px, py - 32, 80);
    halo.addColorStop(0, grounded ? 'rgba(255, 205, 130, 0.24)' : 'rgba(255, 190, 120, 0.3)');
    halo.addColorStop(0.45, 'rgba(255, 170, 105, 0.085)');
    halo.addColorStop(1, 'rgba(255, 160, 100, 0)');
    ctx.fillStyle = halo;
    ctx.beginPath();
    ctx.arc(px, py - 32, 80, 0, TAU);
    ctx.fill();

    let rot = 0;
    let scx = 1;
    let scy = 1;
    if (grounded) {
      scx = 1 + c * 0.14 + land * 0.14;
      scy = 1 - c * 0.18 - land * 0.16;
      if (c === 0 && land === 0) scy += Math.sin(tm * 2.2) * 0.012;
    } else {
      rot = clamp(player.vy / 2800, -0.16, 0.2);
      const stretch = clamp(player.vy / 6000, -0.05, 0.06);
      scx = 1 - stretch * 0.6;
      scy = 1 + stretch;
    }

    const blinking = grounded && !charging && (tm % 3.4) > 3.27;
    const effort = c > 0.12;
    const ink = INK;

    ctx.save();
    ctx.translate(px, py);
    ctx.rotate(rot);
    ctx.scale(scx, scy);
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';

    // tail
    const tailWave = Math.sin(tm * (grounded ? 3.2 : 7)) * (grounded ? 0.14 : 0.22) - (grounded ? -0.08 : 0.22);
    ctx.save();
    ctx.translate(-10, -15);
    ctx.rotate(tailWave);
    const tailGrad = ctx.createLinearGradient(-40, 0, 0, 0);
    tailGrad.addColorStop(0, '#ffb06e');
    tailGrad.addColorStop(0.6, '#ff9457');
    tailGrad.addColorStop(1, '#ffc07f');
    ctx.strokeStyle = ink;
    ctx.lineWidth = 16;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-27, 6, -31, -22);
    ctx.stroke();
    ctx.strokeStyle = tailGrad;
    ctx.lineWidth = 11.6;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-27, 6, -31, -22);
    ctx.stroke();
    ctx.fillStyle = '#fff0d4';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(-31, -23, 7.5, 6.2, -0.5, 0, TAU);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // scarf tails behind the body
    const wind = grounded ? (charging ? 0.4 : 1) : 1.7;
    const reach = grounded ? 34 : 46;
    const sw1 = Math.sin(tm * 7.2) * 3.2 * wind;
    const sw2 = Math.cos(tm * 6.1 + 0.7) * 2.6 * wind;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8.4;
    ctx.beginPath();
    ctx.moveTo(-7, -26);
    ctx.bezierCurveTo(-7 - reach * 0.4, -27 + sw1 * 0.3, -7 - reach * 0.75, -20 - sw1, -7 - reach, -24 + sw1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, -23);
    ctx.bezierCurveTo(-7 - reach * 0.3, -16 - sw2 * 0.4, -7 - reach * 0.6, -13 + sw2, -7 - reach * 0.82, -11 + sw2);
    ctx.stroke();
    ctx.strokeStyle = '#ff6c6b';
    ctx.lineWidth = 5.6;
    ctx.beginPath();
    ctx.moveTo(-7, -26);
    ctx.bezierCurveTo(-7 - reach * 0.4, -27 + sw1 * 0.3, -7 - reach * 0.75, -20 - sw1, -7 - reach, -24 + sw1);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(-7, -23);
    ctx.bezierCurveTo(-7 - reach * 0.3, -16 - sw2 * 0.4, -7 - reach * 0.6, -13 + sw2, -7 - reach * 0.82, -11 + sw2);
    ctx.stroke();

    // paws
    const pawY = grounded ? -1 : -4;
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(-8.5, pawY, 6.4, 3.9, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(7.5, pawY - (grounded ? 0 : 1), 6.4, 3.9, 0, 0, TAU);
    ctx.fill();

    // body
    const bodyGrad = ctx.createLinearGradient(0, -36, 0, 0);
    bodyGrad.addColorStop(0, '#ffcf8c');
    bodyGrad.addColorStop(0.55, '#ffa965');
    bodyGrad.addColorStop(1, '#f38a55');
    ctx.fillStyle = bodyGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.ellipse(0, -18, 15, 17, 0, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // belly
    ctx.fillStyle = 'rgba(255, 241, 214, 0.96)';
    ctx.beginPath();
    ctx.ellipse(4, -16, 9, 11.5, 0, 0, TAU);
    ctx.fill();

    // scarf band around the neck
    ctx.strokeStyle = ink;
    ctx.lineWidth = 8.6;
    ctx.beginPath();
    ctx.moveTo(-9, -26);
    ctx.quadraticCurveTo(1, -21, 11, -25);
    ctx.stroke();
    ctx.strokeStyle = '#ff6c6b';
    ctx.lineWidth = 5.8;
    ctx.beginPath();
    ctx.moveTo(-9, -26);
    ctx.quadraticCurveTo(1, -21, 11, -25);
    ctx.stroke();

    // ears
    const earGrad = ctx.createLinearGradient(0, -70, 0, -50);
    earGrad.addColorStop(0, '#3a2049');
    earGrad.addColorStop(0.36, '#6c3658');
    earGrad.addColorStop(1, '#ff9a5a');
    ctx.fillStyle = earGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(-13, -51);
    ctx.quadraticCurveTo(-17, -61, -15, -69);
    ctx.quadraticCurveTo(-6, -66, 1, -57);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(7, -57);
    ctx.quadraticCurveTo(14, -68, 20, -68);
    ctx.quadraticCurveTo(21, -59, 19, -51);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = 'rgba(255, 218, 180, 0.86)';
    ctx.beginPath();
    ctx.moveTo(-11, -54);
    ctx.lineTo(-12.5, -63);
    ctx.lineTo(-5.5, -58);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(11, -56);
    ctx.lineTo(16, -63.5);
    ctx.lineTo(17, -56);
    ctx.closePath();
    ctx.fill();

    // head
    const headGrad = ctx.createLinearGradient(0, -61, 0, -23);
    headGrad.addColorStop(0, '#ffd898');
    headGrad.addColorStop(0.6, '#ffad68');
    headGrad.addColorStop(1, '#ff9a59');
    ctx.fillStyle = headGrad;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(2, -42, 18.5, 0, TAU);
    ctx.fill();
    ctx.stroke();

    // muzzle and cheeks
    ctx.fillStyle = '#fff3da';
    ctx.beginPath();
    ctx.ellipse(11, -34.5, 10.5, 8, 0, 0, TAU);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 126, 115, 0.28)';
    ctx.beginPath();
    ctx.ellipse(-1, -35.5, 4.2, 2.9, 0, 0, TAU);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(18.6, -32.6, 2.8, 2.1, 0, 0, TAU);
    ctx.fill();

    // eyes
    const eyes = [
      { x: 3.2, y: -43.4 },
      { x: 13.8, y: -43.4 }
    ];
    ctx.fillStyle = ink;
    ctx.strokeStyle = ink;
    ctx.lineWidth = 1.8;
    for (let i = 0; i < eyes.length; i++) {
      const e = eyes[i];
      if (blinking) {
        ctx.beginPath();
        ctx.moveTo(e.x - 2.4, e.y);
        ctx.quadraticCurveTo(e.x, e.y + 1.5, e.x + 2.4, e.y);
        ctx.stroke();
      } else {
        ctx.beginPath();
        ctx.ellipse(e.x, e.y, 2.45, effort ? 1.85 : 2.75, 0, 0, TAU);
        ctx.fill();
        ctx.fillStyle = '#fff9ea';
        ctx.beginPath();
        ctx.arc(e.x + 0.8, e.y - 0.95, 0.86, 0, TAU);
        ctx.fill();
        ctx.fillStyle = ink;
      }
    }

    // nose and tiny smile
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(17.2, -37.2, 2.4, 1.9, 0, 0, TAU);
    ctx.fill();
    ctx.strokeStyle = 'rgba(58, 32, 73, 0.62)';
    ctx.lineWidth = 1.25;
    ctx.beginPath();
    ctx.moveTo(17.2, -35.2);
    ctx.quadraticCurveTo(15.3, -32.7, 13.4, -34.9);
    ctx.stroke();

    ctx.restore();

    // charge ring around the feet
    if (grounded && c > 0) {
      ctx.save();
      ctx.translate(px, py + 3);
      ctx.lineCap = 'round';
      ctx.lineWidth = 3.2;
      ctx.strokeStyle = 'rgba(255, 238, 206, 0.18)';
      ctx.beginPath();
      ctx.arc(0, 0, 27, 0, TAU);
      ctx.stroke();
      const activeColor = c >= 0.995 ? '#fff5cf' : '#ffcf7d';
      ctx.strokeStyle = activeColor;
      ctx.shadowColor = 'rgba(255, 190, 110, 0.7)';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(0, 0, 27, -Math.PI / 2, -Math.PI / 2 + TAU * c);
      ctx.stroke();
      ctx.shadowBlur = 0;
      const ang = -Math.PI / 2 + TAU * c;
      ctx.fillStyle = '#fff5cf';
      ctx.beginPath();
      ctx.arc(Math.cos(ang) * 27, Math.sin(ang) * 27, 3.4, 0, TAU);
      ctx.fill();
      if (c >= 0.995 && !reduceMotion) {
        ctx.globalAlpha = 0.35 + 0.25 * Math.sin(elapsed * 10);
        ctx.strokeStyle = '#ffeec4';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.arc(0, 0, 33, 0, TAU);
        ctx.stroke();
      }
      ctx.restore();
    }
  }

  function drawParticles() {
    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      const a = clamp(p.life / p.maxLife, 0, 1) * p.baseAlpha;
      if (a <= 0) continue;
      const x = p.x - cameraX;
      const y = baseScreenY + p.y;
      ctx.save();
      ctx.globalAlpha = a;
      if (p.shape === 'puff') {
        const grow = 1 + (1 - p.life / p.maxLife) * 0.7;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, p.size * grow, 0, TAU);
        ctx.fill();
      } else if (p.shape === 'ring') {
        ctx.strokeStyle = p.color;
        ctx.lineWidth = p.lineWidth;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, TAU);
        ctx.stroke();
      } else if (p.shape === 'star') {
        ctx.fillStyle = p.color;
        starPath(x, y, p.size, p.size * 0.34, 4, p.rot + elapsed * 1.5);
        ctx.fill();
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(x, y, p.size, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function drawFloaters() {
    for (let i = 0; i < floaters.length; i++) {
      const f = floaters[i];
      const lifeRatio = clamp(f.life / f.maxLife, 0, 1);
      const age = 1 - lifeRatio;
      const alpha = clamp(lifeRatio * 2.6, 0, 1);
      const pop = 1 + 0.16 * Math.max(0, 1 - age * 8);
      const x = f.x - cameraX;
      const y = baseScreenY + f.y;

      ctx.save();
      ctx.translate(x, y);
      ctx.scale(pop, pop);
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = alpha;
      ctx.lineJoin = 'round';

      if (f.sub) {
        ctx.font = '700 12px "Outfit", sans-serif';
        ctx.lineWidth = 4;
        ctx.strokeStyle = 'rgba(26, 15, 51, 0.6)';
        ctx.strokeText(f.sub, 0, -27);
        ctx.fillStyle = f.gold ? '#ffe4aa' : '#fff2da';
        ctx.fillText(f.sub, 0, -27);
      }

      ctx.font = '700 32px "Outfit", sans-serif';
      ctx.lineWidth = 6;
      ctx.strokeStyle = 'rgba(26, 15, 51, 0.62)';
      ctx.strokeText(f.text, 0, 0);
      ctx.fillStyle = f.gold ? '#ffdfa0' : '#fff5e4';
      ctx.fillText(f.text, 0, 0);
      ctx.restore();
    }
  }

  function drawWorld(t) {
    const sx = reduceMotion ? 0 : (Math.random() * 2 - 1) * shake;
    const sy = reduceMotion ? 0 : (Math.random() * 2 - 1) * shake;

    ctx.save();
    ctx.translate(sx, sy);

    for (let i = 0; i < platforms.length; i++) {
      drawLantern(platforms[i], platforms[i] === targetPlatform, t);
    }

    if (mode === 'playing' && charging && player && player.grounded) {
      drawPreview(t);
    }

    drawTrail();

    if (player && (mode !== 'over' || player.y < 540)) {
      drawLumi(t);
    }

    drawParticles();
    drawFloaters();
    ctx.restore();
  }
