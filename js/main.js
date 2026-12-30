'use strict';


  /* ------------------------------------------------------------------ */
  /*  Update                                                             */
  /* ------------------------------------------------------------------ */

  function update(dt) {
    elapsed += dt;
    updateBackground(dt);

    if (mode === 'playing' || mode === 'over') {
      if (mode === 'playing' && player) {
        const targetCam = Math.max(0, player.x - viewW * ANCHOR_X);
        cameraX += (targetCam - cameraX) * (1 - Math.exp(-dt * 5.5));
      }

      if (player && player.grounded) {
        if (mode === 'playing' && charging) {
          charge = clamp((performance.now() - chargeStartTime) / 1000 / CHARGE_TIME, 0, 1);
          if (charge >= 1 && !chargeFullPinged) {
            chargeFullPinged = true;
            sfx.full();
            spawnChargeRing();
            if (!reduceMotion) shake = Math.max(shake, 1.2);
          }
          chargeEmit += dt * (16 + 26 * charge);
          while (chargeEmit >= 1) {
            chargeEmit -= 1;
            spawnChargeSpark();
          }
        } else if (mode !== 'playing') {
          charging = false;
        }
        landSquash = Math.max(0, landSquash - dt * 5.8);
      } else if (player) {
        if (mode === 'playing' || !overlayReady) {
          // Fixed sub-steps keep the jump timing and collisions stable on slow frames.
          let remaining = dt;
          let steps = 0;
          while (remaining > 0.0001 && steps < 10) {
            const step = Math.min(remaining, 1 / 60);
            remaining -= step;
            steps += 1;

            const prevY = player.y;
            player.vy += GRAVITY * step;
            player.x += player.vx * step;
            player.y += player.vy * step;

            trailTimer -= step;
            if (trailTimer <= 0) {
              trailTimer += 0.026;
              spawnTrailMote();
            }

            if (mode === 'playing') {
              const hit = landingPlatform(prevY, player.y, player.x, player.vy);
              if (hit) {
                handleLanding(hit);
                break;
              }
              if (player.y > 195) {
                triggerGameOver();
                break;
              }
            }
          }
        }
      }
    }

    updateEffects(dt);
    shake *= Math.exp(-dt * 8);
    if (shake < 0.05) shake = 0;
    flash *= Math.exp(-dt * 7);
    if (flash < 0.004) flash = 0;
  }

  /* ------------------------------------------------------------------ */
  /*  Render                                                             */
  /* ------------------------------------------------------------------ */

  function render() {
    const t = elapsed;
    ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
    ctx.clearRect(0, 0, viewW, viewH);

    drawSky();
    drawAurora(t);
    drawStars(t);
    drawShootingStar();
    drawMoon(t);
    drawBackClouds(t);
    drawWorld(t);
    drawFrontClouds(t);
    drawFireflies(t);

    if (flash > 0.002) {
      ctx.fillStyle = 'rgba(255, 224, 170, ' + flash + ')';
      ctx.fillRect(0, 0, viewW, viewH);
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Frame loop                                                         */
  /* ------------------------------------------------------------------ */

  function frame(now) {
    const dt = Math.min(0.12, Math.max(0, (now - lastTime) / 1000 || 0));
    lastTime = now;
    update(dt);
    render();
    requestAnimationFrame(frame);
  }

  /* ------------------------------------------------------------------ */
  /*  Input                                                              */
  /* ------------------------------------------------------------------ */

  function isOnControl(target) {
    return target instanceof Element && !!target.closest('button, a, input, textarea, select');
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (mode !== 'playing') return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (activePointerId !== null) return;
    activePointerId = e.pointerId;
    try {
      canvas.setPointerCapture(e.pointerId);
    } catch (err) {
      /* Pointer capture is optional. */
    }
    e.preventDefault();
    startCharge();
  });

  function endPointer(e) {
    if (activePointerId === null || e.pointerId !== activePointerId) return;
    activePointerId = null;
    try {
      if (canvas.hasPointerCapture(e.pointerId)) canvas.releasePointerCapture(e.pointerId);
    } catch (err) {
      /* Ignore. */
    }
    if (e.type === 'pointercancel') cancelCharge();
    else releaseCharge();
  }

  window.addEventListener('pointerup', endPointer);
  window.addEventListener('pointercancel', endPointer);

  window.addEventListener('keydown', (e) => {
    const onControl = isOnControl(e.target);

    if (e.code === 'Space') {
      if (onControl) return;
      e.preventDefault();
      if (e.repeat) return;
      if (mode === 'playing') startCharge();
      else if (mode === 'start') startGame();
      else if (mode === 'over' && overlayReady) startGame();
    } else if (e.code === 'Enter') {
      if (onControl) return;
      if (mode === 'start' || (mode === 'over' && overlayReady)) {
        e.preventDefault();
        startGame();
      }
    } else if (e.code === 'KeyM') {
      if (!onControl) toggleSound();
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code !== 'Space') return;
    if (isOnControl(e.target)) return;
    if (mode === 'playing') {
      e.preventDefault();
      releaseCharge();
    }
  });

  window.addEventListener('blur', () => {
    if (charging) {
      activePointerId = null;
      cancelCharge();
    }
  });

  startButton.addEventListener('click', startGame);
  retryButton.addEventListener('click', () => {
    if (mode === 'over' && overlayReady) startGame();
  });
  soundButton.addEventListener('click', () => {
    toggleSound();
    soundButton.blur();
  });

  let lastViewW = 0;

  function handleResize() {
    resizeCanvas();
    if (mode === 'start' && player && Math.abs(viewW - lastViewW) > 0.5) {
      resetRun();
    }
    lastViewW = viewW;
  }

  window.addEventListener('resize', handleResize);
  window.addEventListener('orientationchange', () => {
    setTimeout(handleResize, 120);
  });

  /* ------------------------------------------------------------------ */
  /*  Start                                                              */
  /* ------------------------------------------------------------------ */

  resizeCanvas();
  lastViewW = viewW;
  resetRun();
  updateSoundButton();
  lastTime = performance.now();
  requestAnimationFrame(frame);
