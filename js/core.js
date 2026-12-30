'use strict';

  /* ------------------------------------------------------------------ */
  /*  Constants and small helpers                                        */
  /* ------------------------------------------------------------------ */

  const TAU = Math.PI * 2;
  const CHARGE_TIME = 0.9;
  const GRAVITY = 1500;
  const VY_MIN = 390;
  const VY_RANGE = 400;
  const VX_MIN = 150;
  const VX_RANGE = 200;
  const ANCHOR_X = 0.3;
  const BASE_RATIO = 0.635;
  const WORLD_Y_MIN = -52;
  const WORLD_Y_MAX = 50;
  const FEET_OFFSET = -4;
  const STAR_TILE = 1800;
  const BEST_KEY = 'lantern-leap-best-v1';
  const SOUND_KEY = 'lantern-leap-sound-v1';
  const INK = '#3a2049';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const rand = (lo, hi) => lo + Math.random() * (hi - lo);
  const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  function mulberry32(seed) {
    let a = seed;
    return function () {
      a |= 0;
      a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ------------------------------------------------------------------ */
  /*  DOM                                                                */
  /* ------------------------------------------------------------------ */

  const stage = document.getElementById('stage');
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const startScreen = document.getElementById('startScreen');
  const overScreen = document.getElementById('overScreen');
  const startButton = document.getElementById('startButton');
  const retryButton = document.getElementById('retryButton');
  const soundButton = document.getElementById('soundButton');
  const scoreEl = document.getElementById('score');
  const hudBestEl = document.getElementById('hudBest');
  const streakEl = document.getElementById('streak');
  const streakTextEl = document.getElementById('streakText');
  const startBestEl = document.getElementById('startBest');
  const playHint = document.getElementById('playHint');
  const toastEl = document.getElementById('toast');
  const overTitle = document.getElementById('overTitle');
  const finalScore = document.getElementById('finalScore');
  const finalLanterns = document.getElementById('finalLanterns');
  const finalStreak = document.getElementById('finalStreak');
  const finalBest = document.getElementById('finalBest');
  const resultNote = document.getElementById('resultNote');

  /* ------------------------------------------------------------------ */
  /*  View                                                               */
  /* ------------------------------------------------------------------ */

  let cssW = 0;
  let cssH = 0;
  let dpr = 1;
  let scale = 1;
  let viewW = 700;
  let viewH = 760;
  let baseScreenY = 480;

  function resizeCanvas() {
    cssW = Math.max(1, stage.clientWidth);
    cssH = Math.max(1, stage.clientHeight);
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    scale = Math.min(cssW / 620, cssH / 760);
    if (!Number.isFinite(scale) || scale <= 0) scale = 1;
    viewW = cssW / scale;
    viewH = cssH / scale;
    baseScreenY = viewH * BASE_RATIO;
    canvas.width = Math.round(cssW * dpr);
    canvas.height = Math.round(cssH * dpr);
    canvas.style.width = cssW + 'px';
    canvas.style.height = cssH + 'px';
  }

  /* ------------------------------------------------------------------ */
  /*  Sound                                                              */
  /* ------------------------------------------------------------------ */

  let audioCtx = null;
  let soundOn = loadSoundPref();

  function loadSoundPref() {
    try {
      return localStorage.getItem(SOUND_KEY) !== 'off';
    } catch (err) {
      return true;
    }
  }

  function ensureAudio() {
    if (!soundOn) return null;
    try {
      if (!audioCtx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return null;
        audioCtx = new AC();
      }
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().catch(() => {});
      }
      return audioCtx;
    } catch (err) {
      return null;
    }
  }

  function tone(freq, opts) {
    const o = opts || {};
    const c = ensureAudio();
    if (!c) return;
    try {
      const t0 = c.currentTime + (o.delay || 0);
      const dur = o.dur || 0.2;
      const gainPeak = o.gain || 0.04;
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      if (o.slideTo) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.slideTo), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, gainPeak), t0 + 0.014);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.04);
    } catch (err) {
      /* Sound is optional. */
    }
  }

  const sfx = {
    start() {
      [392, 587.33, 783.99].forEach((f, i) => {
        tone(f, { type: 'sine', dur: 0.5, gain: 0.035, delay: i * 0.07 });
      });
    },
    jump(c) {
      tone(220 + c * 140, { type: 'sine', dur: 0.22, gain: 0.045, slideTo: 420 + c * 240 });
      tone(1320 + c * 260, { type: 'triangle', dur: 0.13, gain: 0.011, slideTo: 900 });
    },
    full() {
      tone(1318.5, { type: 'sine', dur: 0.16, gain: 0.022 });
    },
    land(perfect, streak) {
      if (perfect) {
        const notes = streak >= 4
          ? [783.99, 987.77, 1174.66, 1567.98]
          : streak >= 2
            ? [783.99, 987.77, 1174.66]
            : [783.99, 987.77];
        tone(329.63, { type: 'sine', dur: 0.18, gain: 0.035 });
        notes.forEach((f, i) => {
          tone(f, { type: 'sine', dur: 0.34, gain: 0.03, delay: 0.045 + i * 0.055 });
        });
      } else {
        tone(220, { type: 'sine', dur: 0.16, gain: 0.035 });
        tone(659.25, { type: 'sine', dur: 0.24, gain: 0.018, delay: 0.025 });
      }
    },
    retry() {
      tone(196, { type: 'sine', dur: 0.2, gain: 0.026, slideTo: 164.81 });
      tone(392, { type: 'triangle', dur: 0.16, gain: 0.012, slideTo: 329.63 });
    },
    over() {
      [440, 392, 329.63, 261.63].forEach((f, i) => {
        tone(f, { type: 'sine', dur: 0.55, gain: 0.03, delay: i * 0.12 });
      });
    }
  };

  function updateSoundButton() {
    soundButton.setAttribute('aria-pressed', String(soundOn));
    soundButton.setAttribute('aria-label', soundOn ? 'Mute sound' : 'Turn sound on');
  }

  function toggleSound() {
    soundOn = !soundOn;
    try {
      localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off');
    } catch (err) {
      /* Ignore storage errors. */
    }
    updateSoundButton();
    if (soundOn) {
      ensureAudio();
      tone(659.25, { type: 'sine', dur: 0.16, gain: 0.035 });
    }
  }

  /* ------------------------------------------------------------------ */
  /*  Best score                                                         */
  /* ------------------------------------------------------------------ */

  function loadBest() {
    try {
      const v = parseInt(localStorage.getItem(BEST_KEY) || '0', 10);
      return Number.isFinite(v) ? Math.max(0, v) : 0;
    } catch (err) {
      return 0;
    }
  }

  function saveBest(v) {
    try {
      localStorage.setItem(BEST_KEY, String(v));
    } catch (err) {
      /* Ignore storage errors. */
    }
  }

  let persistedBest = loadBest();
  let bestAtRunStart = persistedBest;

  /* ------------------------------------------------------------------ */
  /*  Game state                                                         */
  /* ------------------------------------------------------------------ */

  let mode = 'start'; // 'start' | 'playing' | 'over'
  let platforms = [];
  let currentPlatform = null;
  let targetPlatform = null;
  let nextPlatformId = 0;
  let player = null;
  let cameraX = 0;

  let charging = false;
  let charge = 0;
  let chargeStartTime = 0;
  let chargeFullPinged = false;
  let chargeEmit = 0;
  let landSquash = 0;
  let hintDismissed = false;
  let activePointerId = null;

  let score = 0;
  let lanterns = 0;
  let perfectStreak = 0;
  let bestStreak = 0;

  let particles = [];
  let floaters = [];
  let trail = [];
  let trailTimer = 0;

  let elapsed = 0;
  let lastTime = 0;
  let shake = 0;
  let flash = 0;

  let overlayReady = false;
  let overTimer = null;
  let toastTimer = null;
  let pendingResult = null;
