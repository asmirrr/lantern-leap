'use strict';


  /* ------------------------------------------------------------------ */
  /*  Physics and level layout                                           */
  /* ------------------------------------------------------------------ */

  function landingTime(vy, dy) {
    const disc = vy * vy + 2 * GRAVITY * dy;
    if (disc < 0) return null;
    return (vy + Math.sqrt(disc)) / GRAVITY;
  }

  function dxForCharge(c, dy) {
    const vy = VY_MIN + VY_RANGE * c;
    const t = landingTime(vy, dy);
    if (t === null) return -Infinity;
    return (VX_MIN + VX_RANGE * c) * t;
  }

  function solveChargeForDistance(dist, dy) {
    if (dxForCharge(1, dy) < dist) return 1;
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 28; i++) {
      const mid = (lo + hi) / 2;
      if (dxForCharge(mid, dy) < dist) lo = mid;
      else hi = mid;
    }
    return (lo + hi) / 2;
  }

  function perfectWindow(w) {
    return Math.max(13, w * 0.125);
  }

  function spawnNext(prev, fromX) {
    const index = prev.index + 1;
    const d = clamp((index - 1) / 28, 0, 1);
    const eased = d * d * (3 - 2 * d);

    const w = clamp(150 - 42 * eased + rand(-6, 6), 106, 156);
    const gapMin = 52 + 22 * eased;
    const gapMax = 96 + 96 * eased;
    const halfSum = (prev.w + w) / 2;

    let dy = rand(-(20 + 28 * eased), 20 + 28 * eased);
    if (prev.y + dy < WORLD_Y_MIN) dy = WORLD_Y_MIN - prev.y;
    if (prev.y + dy > WORLD_Y_MAX) dy = WORLD_Y_MAX - prev.y;

    const minD = halfSum + gapMin;
    const maxD = Math.max(minD + 8, dxForCharge(1, dy) - 10);
    let dist = halfSum + rand(gapMin, gapMax);
    dist = clamp(dist, minD, maxD);

    const ideal = solveChargeForDistance(dist, dy);
    return {
      id: nextPlatformId++,
      index,
      x: fromX + dist,
      y: prev.y + dy,
      w,
      idealCharge: ideal
    };
  }

  function createStartPlatform() {
    const startRatio = viewW < 900 ? 0.5 : 0.66;
    return {
      id: nextPlatformId++,
      index: 0,
      x: viewW * startRatio,
      y: 0,
      w: 168,
      idealCharge: 0
    };
  }

  function landingPlatform(prevY, y, x, vy) {
    if (vy <= 0) return null;
    const candidates = [currentPlatform, targetPlatform];
    for (let i = 0; i < candidates.length; i++) {
      const p = candidates[i];
      if (!p) continue;
      if (prevY <= p.y + 0.001 && y >= p.y - 0.001) {
        const left = p.x - p.w / 2 + 4;
        const right = p.x + p.w / 2 - 4;
        if (x >= left && x <= right) return p;
      }
    }
    return null;
  }

  function computePreview(c) {
    const vx = VX_MIN + VX_RANGE * c;
    let vy = -(VY_MIN + VY_RANGE * c);
    let x = player.x;
    let y = player.y;
    const dt = 1 / 60;
    const dots = [];
    for (let i = 0; i < 150; i++) {
      const prevY = y;
      vy += GRAVITY * dt;
      x += vx * dt;
      y += vy * dt;
      if (i % 3 === 0) dots.push({ x, y });
      if (vy > 0) {
        const hit = landingPlatform(prevY, y, x, vy);
        if (hit) return { dots, landing: { x, y: hit.y, platform: hit } };
      }
      if (y > 160) break;
    }
    if (dots.length === 0 || dots[dots.length - 1].y !== y) dots.push({ x, y });
    return { dots, landing: null };
  }

  /* ------------------------------------------------------------------ */
  /*  Particles, trail, floaters                                         */
  /* ------------------------------------------------------------------ */

  function addParticle(opts) {
    const life = opts.life === undefined ? 0.6 : opts.life;
    particles.push(Object.assign({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      g: 0,
      drag: 0.985,
      size: 3,
      color: '#ffe3ad',
      shape: 'circle',
      rot: Math.random() * TAU,
      vr: 0,
      baseAlpha: 1,
      grow: 0,
      lineWidth: 2
    }, opts, { life, maxLife: life }));
    if (particles.length > 380) particles.splice(0, particles.length - 380);
  }

  function addTrailMote(opts) {
    const life = opts.life === undefined ? 0.5 : opts.life;
    trail.push(Object.assign({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      g: 0,
      size: 3,
      color: '#ffe3ad',
      shape: 'star',
      rot: Math.random() * TAU,
      vr: 0
    }, opts, { life, maxLife: life }));
    if (trail.length > 80) trail.shift();
  }

  function addFloater(x, y, text, sub, gold) {
    floaters.push({
      x,
      y,
      text,
      sub: sub || '',
      gold: !!gold,
      life: 1.18,
      maxLife: 1.18
    });
  }

  function spawnPuffs(x, y, count, power, color, alpha) {
    for (let i = 0; i < count; i++) {
      addParticle({
        x: x + rand(-14, 14),
        y: y + rand(-2, 4),
        vx: rand(-58, 58) * power,
        vy: rand(-38, -4) * power,
        g: -12,
        drag: 0.93,
        size: rand(6, 12),
        color: color || '#ffd291',
        shape: 'puff',
        life: rand(0.45, 0.82),
        baseAlpha: alpha === undefined ? 0.26 : alpha
      });
    }
  }

  function spawnSparks(x, y, count, speed, color) {
    for (let i = 0; i < count; i++) {
      const angle = rand(-Math.PI * 0.92, -Math.PI * 0.08);
      const v = rand(0.35, 1) * speed;
      addParticle({
        x: x + rand(-8, 8),
        y,
        vx: Math.cos(angle) * v,
        vy: Math.sin(angle) * v,
        g: 260,
        drag: 0.988,
        size: rand(1.4, 3.2),
        color: color || pick(['#ffe8b8', '#ffd18a', '#fff4de']),
        shape: Math.random() > 0.55 ? 'star' : 'circle',
        life: rand(0.38, 0.72),
        baseAlpha: 0.95,
        vr: rand(-5, 5)
      });
    }
  }

  function spawnChargeRing() {
    addParticle({
      x: player.x,
      y: player.y - 2,
      size: 18,
      grow: 96,
      color: '#ffe9b8',
      shape: 'ring',
      lineWidth: 2.2,
      life: 0.36,
      baseAlpha: 0.7
    });
  }

  function spawnChargeSpark() {
    const p = currentPlatform;
    if (!p) return;
    const sx = player.x + rand(-p.w * 0.47, p.w * 0.47);
    const sy = player.y - rand(0, 9);
    addParticle({
      x: sx,
      y: sy,
      vx: (player.x - sx) * 1.3,
      vy: -rand(36, 88),
      g: -38,
      drag: 0.965,
      size: rand(1.1, 2.5),
      color: Math.random() > 0.42 ? '#ffe2a6' : '#fff8dd',
      shape: Math.random() > 0.62 ? 'star' : 'circle',
      life: rand(0.35, 0.72),
      baseAlpha: 0.9,
      vr: rand(-4, 4)
    });
  }

  function spawnTrailMote() {
    const colors = ['#ffe8b8', '#ffd18a', '#fff4de', '#ffb977'];
    addTrailMote({
      x: player.x + rand(-7, 3),
      y: player.y - 30 + rand(-9, 9),
      vx: -player.vx * 0.08 + rand(-12, 12),
      vy: rand(-10, 14),
      g: 0,
      size: rand(1.9, 4.6),
      color: pick(colors),
      shape: Math.random() > 0.45 ? 'star' : 'circle',
      rot: rand(0, TAU),
      vr: rand(-4, 4),
      life: rand(0.34, 0.64)
    });
  }

  function updateEffects(dt) {
    for (let i = particles.length - 1; i >= 0; i--) {
      const p = particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        particles.splice(i, 1);
        continue;
      }
      p.vy += p.g * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      const drag = Math.pow(p.drag, dt * 60);
      p.vx *= drag;
      p.vy *= drag;
      p.rot += p.vr * dt;
      if (p.grow) p.size += p.grow * dt;
    }

    for (let i = trail.length - 1; i >= 0; i--) {
      const t = trail[i];
      t.life -= dt;
      if (t.life <= 0) {
        trail.splice(i, 1);
        continue;
      }
      t.vy += t.g * dt;
      t.x += t.vx * dt;
      t.y += t.vy * dt;
      t.rot += t.vr * dt;
    }

    for (let i = floaters.length - 1; i >= 0; i--) {
      const f = floaters[i];
      f.life -= dt;
      if (f.life <= 0) {
        floaters.splice(i, 1);
        continue;
      }
      f.y -= 34 * dt;
    }
  }

  /* ------------------------------------------------------------------ */
  /*  UI helpers                                                         */
  /* ------------------------------------------------------------------ */

  function updateHud() {
    scoreEl.textContent = String(score);
    hudBestEl.textContent = String(persistedBest);
  }

  function updateStreak() {
    if (perfectStreak >= 2) {
      streakTextEl.textContent = 'Perfect ×' + perfectStreak;
      streakEl.hidden = false;
    } else {
      streakEl.hidden = true;
    }
  }

  function updateStartBest() {
    if (persistedBest > 0) {
      startBestEl.textContent = '';
      startBestEl.append('Personal best · ');
      const strong = document.createElement('strong');
      strong.textContent = persistedBest + (persistedBest === 1 ? ' pt' : ' pts');
      startBestEl.append(strong);
    } else {
      startBestEl.textContent = 'No leaps yet — the sky is yours.';
    }
  }

  function bumpScore() {
    if (reduceMotion || typeof scoreEl.animate !== 'function') return;
    scoreEl.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.28)' },
        { transform: 'scale(1)' }
      ],
      { duration: 280, easing: 'ease-out' }
    );
  }

  function showToast(text) {
    toastEl.textContent = text;
    toastEl.classList.add('is-visible');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
      toastTimer = null;
    }, 1900);
  }

  function hideToast() {
    if (toastTimer) {
      clearTimeout(toastTimer);
      toastTimer = null;
    }
    toastEl.classList.remove('is-visible');
  }

  /* ------------------------------------------------------------------ */
  /*  Game flow                                                          */
  /* ------------------------------------------------------------------ */

  function resetRun() {
    if (overTimer) {
      clearTimeout(overTimer);
      overTimer = null;
    }
    overlayReady = false;
    pendingResult = null;
    platforms = [];
    nextPlatformId = 0;
    particles = [];
    floaters = [];
    trail = [];
    trailTimer = 0;

    cameraX = 0;
    charging = false;
    charge = 0;
    chargeStartTime = 0;
    chargeFullPinged = false;
    chargeEmit = 0;
    landSquash = 0;
    shake = 0;
    flash = 0;
    activePointerId = null;

    score = 0;
    lanterns = 0;
    perfectStreak = 0;
    bestStreak = 0;
    hintDismissed = false;
    bestAtRunStart = persistedBest;

    currentPlatform = createStartPlatform();
    platforms.push(currentPlatform);
    player = {
      x: currentPlatform.x,
      y: currentPlatform.y,
      vx: 0,
      vy: 0,
      grounded: true
    };
    targetPlatform = spawnNext(currentPlatform, currentPlatform.x);
    platforms.push(targetPlatform);

    playHint.classList.remove('is-hidden');
    updateHud();
    updateStreak();
    updateStartBest();
    hideToast();
  }

  function startGame() {
    if (mode === 'playing') return;
    ensureAudio();
    if (overTimer) {
      clearTimeout(overTimer);
      overTimer = null;
    }
    resetRun();
    mode = 'playing';
    document.body.dataset.state = 'playing';
    startScreen.hidden = true;
    overScreen.hidden = true;
    overlayReady = false;
    sfx.start();
  }

  function titleForScore(s) {
    if (s <= 0) return 'The clouds caught you';
    if (s <= 4) return 'A lovely start';
    if (s <= 14) return 'You found your wings';
    if (s <= 29) return 'Sky high!';
    return 'Lantern legend';
  }

  function triggerGameOver() {
    if (mode !== 'playing') return;
    mode = 'over';
    charging = false;
    charge = 0;
    chargeStartTime = 0;
    chargeFullPinged = false;
    chargeEmit = 0;
    sfx.over();

    const isNewBest = score > bestAtRunStart;
    if (score > persistedBest) {
      persistedBest = score;
      saveBest(persistedBest);
    }
    updateHud();
    updateStreak();

    pendingResult = {
      score,
      lanterns,
      bestStreak,
      isNewBest: isNewBest && score > 0,
      finalBest: Math.max(persistedBest, score)
    };

    document.body.dataset.state = 'over';
    playHint.classList.add('is-hidden');

    if (overTimer) clearTimeout(overTimer);
    overTimer = setTimeout(() => {
      overTimer = null;
      if (mode !== 'over') return;
      showOverScreen();
    }, reduceMotion ? 150 : 430);
  }

  function showOverScreen() {
    if (!pendingResult) return;
    finalScore.textContent = String(pendingResult.score);
    finalLanterns.textContent = String(pendingResult.lanterns);
    finalStreak.textContent = pendingResult.bestStreak > 0 ? pendingResult.bestStreak + '×' : '—';
    finalBest.textContent = String(pendingResult.finalBest);
    resultNote.hidden = !pendingResult.isNewBest;
    overTitle.textContent = titleForScore(pendingResult.score);
    overlayReady = true;
    overScreen.hidden = false;
  }

  function handleLanding(plat) {
    player.y = plat.y;
    player.vx = 0;
    player.vy = 0;
    player.grounded = true;
    landSquash = 1;
    trailTimer = 0;
    if (!reduceMotion) shake = Math.max(shake, 2.0);

    spawnPuffs(player.x, plat.y - 2, 6, 1, '#ffd291', 0.24);
    spawnSparks(player.x, plat.y - 2, 5, 150);

    if (plat === targetPlatform) {
      const isPerfect = Math.abs(player.x - plat.x) <= perfectWindow(plat.w);
      currentPlatform = plat;
      lanterns += 1;

      let gained = 1;
      if (isPerfect) {
        gained = 2;
        perfectStreak += 1;
        bestStreak = Math.max(bestStreak, perfectStreak);
      } else {
        perfectStreak = 0;
      }
      score += gained;

      if (score > persistedBest) {
        persistedBest = score;
        saveBest(persistedBest);
      }

      sfx.land(isPerfect, perfectStreak);
      updateHud();
      updateStreak();
      bumpScore();

      const sub = isPerfect
        ? (perfectStreak >= 2 ? 'Perfect ×' + perfectStreak : 'Perfect!')
        : '';
      addFloater(plat.x, plat.y - 94, '+' + gained, sub, isPerfect);

      if (isPerfect) {
        addParticle({
          x: player.x,
          y: plat.y - 3,
          size: 12,
          grow: 190,
          color: '#ffe7ae',
          shape: 'ring',
          lineWidth: 2.4,
          life: 0.5,
          baseAlpha: 0.75
        });
        spawnSparks(plat.x, plat.y - 8, 22, 260, '#ffe5a8');
        if (!reduceMotion) {
          flash = Math.max(flash, 0.14 + Math.min(0.12, perfectStreak * 0.02));
          shake = Math.max(shake, 3.2);
        }
      }

      targetPlatform = spawnNext(plat, player.x);
      platforms.push(targetPlatform);
      prunePlatforms();
    } else {
      perfectStreak = 0;
      updateStreak();
      sfx.land(false, 0);
      addFloater(player.x, plat.y - 86, 'Oops', 'Try a little more charge', false);
      showToast('Hold a little longer to reach the next lantern.');
    }
  }

  function prunePlatforms() {
    platforms = platforms.filter((p) => {
      return p === currentPlatform || p === targetPlatform || p.x > cameraX - 460;
    });
  }

  function startCharge() {
    if (mode !== 'playing' || !player || !player.grounded || charging) return;
    ensureAudio();
    charging = true;
    charge = 0;
    chargeStartTime = performance.now();
    chargeFullPinged = false;
    chargeEmit = 0;
    landSquash = 0;
  }

  function cancelCharge() {
    charging = false;
    charge = 0;
    chargeStartTime = 0;
    chargeFullPinged = false;
    chargeEmit = 0;
  }

  function releaseCharge() {
    if (!charging) return;
    if (mode !== 'playing' || !player || !player.grounded) {
      cancelCharge();
      return;
    }
    if (chargeStartTime) {
      charge = clamp((performance.now() - chargeStartTime) / 1000 / CHARGE_TIME, 0, 1);
    }
    const c = clamp(charge, 0, 1);
    charging = false;
    charge = 0;
    chargeStartTime = 0;
    chargeFullPinged = false;
    chargeEmit = 0;

    player.vx = VX_MIN + VX_RANGE * c;
    player.vy = -(VY_MIN + VY_RANGE * c);
    player.grounded = false;
    landSquash = 0;

    sfx.jump(c);
    spawnPuffs(player.x - 8, player.y - 3, 5, 0.55, '#ffd7a0', 0.24);
    for (let i = 0; i < 5; i++) {
      addParticle({
        x: player.x - 6 + rand(-8, 8),
        y: player.y - 2,
        vx: rand(-95, -15),
        vy: rand(-45, 18),
        g: 120,
        drag: 0.97,
        size: rand(1.3, 2.6),
        color: pick(['#ffe8bc', '#ffd08a']),
        shape: 'circle',
        life: rand(0.3, 0.55),
        baseAlpha: 0.85
      });
    }

    if (!hintDismissed) {
      hintDismissed = true;
      playHint.classList.add('is-hidden');
    }
  }
