(function () {
  'use strict';

  /* ------------------------------------------------------------------- */
  /* 1. PROCEDURAL WEB AUDIO ENGINE (HARDWARE SFX + P3 CHIME)            */
  /* ------------------------------------------------------------------- */
  class ProceduralSoundEngine {
    constructor() {
      this.enabled = false;
      this.ctx = null;
      this.lastTickTime = 0;
    }

    ensureContext() {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) {
          this.ctx = new AudioCtx();
        }
      }
      if (this.ctx && this.ctx.state === 'suspended') {
        this.ctx.resume();
      }
    }

    toggle() {
      this.enabled = !this.enabled;
      if (this.enabled) {
        this.ensureContext();
        this.playSwitchSnap(true);
      }
      return this.enabled;
    }

    // Tactile toggle / drawer click
    playSwitchSnap(high = true) {
      if (!this.enabled) return;
      this.ensureContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(high ? 1450 : 980, now);
      osc.frequency.exponentialRampToValueAtTime(160, now + 0.024);

      gain.gain.setValueAtTime(0.14, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.025);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.028);
    }

    // Glassy Persona-style harmonic chime untuk transisi Day <-> Dark Hour
    playDarkHourChime(toDarkHour = true) {
      if (!this.enabled) return;
      this.ensureContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const notes = toDarkHour ? [587.33, 830.61] : [659.25, 987.77];

      notes.forEach((freq, i) => {
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + i * 0.045);

        gain.gain.setValueAtTime(0.08, now + i * 0.045);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.045 + 0.32);

        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.start(now + i * 0.045);
        osc.stop(now + i * 0.045 + 0.35);
      });
    }

    // Hover detent tick for Artifact Index rows
    playEncoderTick(normalizedVal = 0.5) {
      if (!this.enabled) return;
      this.ensureContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      if (now - this.lastTickTime < 0.028) return;
      this.lastTickTime = now;

      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      const baseFreq = 720 + normalizedVal * 680;
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(240, now + 0.015);

      gain.gain.setValueAtTime(0.075, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.016);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.018);
    }

    // Sub-bass radial shockwave thump
    playShockwave() {
      if (!this.enabled) return;
      this.ensureContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(135, now);
      osc.frequency.exponentialRampToValueAtTime(34, now + 0.28);

      gain.gain.setValueAtTime(0.24, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.3);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.32);
    }

    // Telemetry chirp for artifact diagnostic pulse
    playTelemetryChirp(step = 0) {
      if (!this.enabled) return;
      this.ensureContext();
      if (!this.ctx) return;

      const now = this.ctx.currentTime;
      const freqs = [660, 880, 1100, 1320];
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();

      osc.type = 'square';
      osc.frequency.setValueAtTime(freqs[step % freqs.length], now);

      gain.gain.setValueAtTime(0.055, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.065);

      osc.connect(gain);
      gain.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + 0.07);
    }
  }

  const sound = new ProceduralSoundEngine();

  /* ------------------------------------------------------------------- */
  /* 2. GLOBAL THEME, REAL-TIME CLOCK & POINTER STATE                    */
  /* ------------------------------------------------------------------- */
  const state = {
    nightMode: false,
    timePhase: 'afternoon',
    manualOverride: false,
    forcedHour: null,
    pointerX: window.innerWidth * 0.5,
    pointerY: window.innerHeight * 0.4,
    pointerActive: false,
    scrollVelocity: 0,
  };

  function getTimeProfile(hour) {
    if (hour === 0) {
      return { key: 'dark-hour', label: 'DARK HOUR', nightMode: true, btnLabel: 'DARK HOUR' };
    }
    if (hour >= 1 && hour < 5) {
      return { key: 'late-night', label: 'LATE NIGHT', nightMode: true, btnLabel: 'NIGHT' };
    }
    if (hour >= 5 && hour < 12) {
      return { key: 'morning', label: 'MORNING', nightMode: false, btnLabel: 'MORNING' };
    }
    if (hour >= 12 && hour < 15) {
      return { key: 'afternoon', label: 'AFTERNOON', nightMode: false, btnLabel: 'DAY' };
    }
    if (hour >= 15 && hour < 18) {
      return { key: 'dusk', label: 'AFTER SCHOOL', nightMode: false, btnLabel: 'DUSK' };
    }
    return { key: 'evening', label: 'EVENING', nightMode: true, btnLabel: 'EVENING' };
  }

  // Seluruh properti "orange" mengembalikan biru (#1D56C9 / #164299 / #00C2FF)
  function getThemeColors() {
    if (state.timePhase === 'dark-hour') {
      return {
        ink: '#F8F0E5',
        grid: 'rgba(0, 230, 118, 0.16)',
        orange: '#00C2FF',
        signal: '#00E676',
        p3: '#00E676',
      };
    }
    if (state.nightMode) {
      return {
        ink: '#F8F0E5',
        grid: 'rgba(248, 240, 229, 0.14)',
        orange: '#00C2FF',
        signal: '#00C2FF',
        p3: '#00C2FF',
      };
    }
    if (state.timePhase === 'dusk') {
      return {
        ink: '#082052',
        grid: 'rgba(8, 32, 82, 0.16)',
        orange: '#164299',
        signal: '#164299',
        p3: '#082052',
      };
    }
    return {
      ink: '#082052',
      grid: 'rgba(8, 32, 82, 0.15)',
      orange: '#1D56C9',
      signal: '#1D56C9',
      p3: '#082052',
    };
  }

  // Fase bulan dunia nyata (siklus sinodik ~29,53 hari)
  const MOON_SHAPES = [
    { name: 'NEW MOON', svg: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1.2" opacity="0.45"/>' },
    { name: 'WAXING CRESCENT', svg: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1" opacity="0.3"/><path d="M8 2 A6 6 0 0 1 8 14 A3.5 6 0 0 0 8 2Z"/>' },
    { name: 'FIRST QUARTER', svg: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1" opacity="0.3"/><path d="M8 2 A6 6 0 0 1 8 14 Z"/>' },
    { name: 'WAXING GIBBOUS', svg: '<path d="M8 2 A6 6 0 0 1 8 14 A3.5 6 0 0 1 8 2Z"/>' },
    { name: 'FULL MOON', svg: '<circle cx="8" cy="8" r="6"/>' },
    { name: 'WANING GIBBOUS', svg: '<path d="M8 2 A6 6 0 0 0 8 14 A3.5 6 0 0 0 8 2Z"/>' },
    { name: 'LAST QUARTER', svg: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1" opacity="0.3"/><path d="M8 2 A6 6 0 0 0 8 14 Z"/>' },
    { name: 'WANING CRESCENT', svg: '<circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" stroke-width="1" opacity="0.3"/><path d="M8 2 A6 6 0 0 0 8 14 A3.5 6 0 0 1 8 2Z"/>' },
  ];

  function updateMoonPhase(nowDate) {
    const moonIcon = document.getElementById('moon-phase-icon');
    if (!moonIcon) return;

    const synodicDays = 29.53058867;
    const refNewMoon = Date.UTC(2000, 0, 6, 18, 14, 0);
    const daysSince = (nowDate.getTime() - refNewMoon) / 86400000;
    const phase = (((daysSince % synodicDays) + synodicDays) % synodicDays) / synodicDays;
    const idx = Math.floor(phase * 8 + 0.5) % 8;

    moonIcon.innerHTML = MOON_SHAPES[idx].svg;
    if (moonIcon.parentElement) {
      moonIcon.parentElement.title = `Moon Phase: ${MOON_SHAPES[idx].name}`;
    }
  }

  // Header Controls
  const sfxToggleBtn = document.getElementById('sfx-toggle-btn');
  const sfxLed = document.getElementById('sfx-led');
  const sfxLabel = document.getElementById('sfx-label');

  if (sfxToggleBtn) {
    sfxToggleBtn.addEventListener('click', () => {
      const isOn = sound.toggle();
      sfxToggleBtn.setAttribute('aria-pressed', String(isOn));
      if (sfxLed) sfxLed.classList.toggle('on-signal', isOn);
      if (sfxLabel) sfxLabel.textContent = isOn ? 'SFX: ON' : 'SFX: OFF';
    });
  }

  const themeToggleBtn = document.getElementById('theme-toggle-btn');
  const themeLed = document.getElementById('theme-led');
  const themeLabel = document.getElementById('theme-label');
  const hourReadout = document.getElementById('p3-hour-readout');

  const PHASE_CLASSES = ['time-dark-hour', 'time-late-night', 'time-morning', 'time-afternoon', 'time-dusk', 'time-evening'];

  function applyPhaseVisuals(profile, silent = false) {
    const prevNight = state.nightMode;
    const prevPhase = state.timePhase;

    state.nightMode = profile.nightMode;
    state.timePhase = profile.key;

    const root = document.documentElement;
    root.classList.remove(...PHASE_CLASSES);
    root.classList.add(`time-${profile.key}`);
    root.classList.toggle('night-mode', profile.nightMode);

    if (themeToggleBtn) {
      themeToggleBtn.setAttribute('aria-pressed', String(profile.nightMode));
      themeToggleBtn.title = state.manualOverride
        ? 'Mode manual aktif — klik untuk kembali ke jam asli'
        : 'Otomatis mengikuti jam lokal — klik untuk pratinjau mode lain';
    }

    if (themeLed) themeLed.classList.add('on-signal');
    if (themeLabel) {
      themeLabel.textContent = state.manualOverride ? `${profile.btnLabel} [M]` : profile.btnLabel;
    }

    if (!silent && (prevNight !== profile.nightMode || prevPhase !== profile.key)) {
      sound.playSwitchSnap(profile.nightMode);
      sound.playDarkHourChime(profile.nightMode);
    }
  }

  function syncWithRealTime(silent = false) {
    const now = new Date();
    const hour = state.forcedHour !== null ? state.forcedHour : now.getHours();
    const hh = String(hour).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    const ss = String(now.getSeconds()).padStart(2, '0');
    const realProfile = getTimeProfile(hour);

    if (!state.manualOverride) {
      applyPhaseVisuals(realProfile, silent);
    }

    if (hourReadout) {
      const displayLabel = state.manualOverride
        ? (state.timePhase === 'dark-hour' ? 'DARK HOUR' : 'DAY')
        : realProfile.label;
      hourReadout.textContent = `${hh}:${mm}:${ss} // ${displayLabel}`;
    }

    updateMoonPhase(now);
  }

  if (themeToggleBtn) {
    themeToggleBtn.addEventListener('click', () => {
      if (state.manualOverride) {
        state.manualOverride = false;
        state.forcedHour = null;
        syncWithRealTime(false);
      } else {
        state.manualOverride = true;
        const previewProfile = state.nightMode
          ? { key: 'afternoon', label: 'DAY', nightMode: false, btnLabel: 'DAY' }
          : { key: 'dark-hour', label: 'DARK HOUR', nightMode: true, btnLabel: 'DARK' };
        applyPhaseVisuals(previewProfile, false);
        syncWithRealTime(true);
      }
    });
  }

  syncWithRealTime(true);
  setInterval(() => syncWithRealTime(false), 1000);

  // Helper pengujian jam di DevTools Console
  window.previewHour = (h) => {
    const clamped = ((Number(h) % 24) + 24) % 24;
    state.manualOverride = false;
    state.forcedHour = Math.floor(clamped);
    syncWithRealTime(false);
  };
  window.resetRealTime = () => {
    state.manualOverride = false;
    state.forcedHour = null;
    syncWithRealTime(false);
  };

  function updatePointerCoords(x, y) {
    state.pointerX = x;
    state.pointerY = y;
    state.pointerActive = true;
  }

  window.addEventListener('pointermove', (e) => {
    updatePointerCoords(e.clientX, e.clientY);
  }, { passive: true });

  window.addEventListener('touchmove', (e) => {
    if (e.touches && e.touches.length > 0) {
      updatePointerCoords(e.touches[0].clientX, e.touches[0].clientY);
    }
  }, { passive: true });

  /* ------------------------------------------------------------------- */
  /* 3. SECTION 01: HERO ORBITAL PARTICLE, RETICLE & SHOCKWAVE CANVAS    */
  /* ------------------------------------------------------------------- */
  const heroCanvas = document.getElementById('hero-canvas');
  const heroCtx = heroCanvas ? heroCanvas.getContext('2d') : null;

  let heroWidth = 0;
  let heroHeight = 0;
  let orbitalParticles = [];
  const shockwaves = [];

  function initHeroSimulation() {
    if (!heroCanvas || !heroCtx) return;

    const rect = heroCanvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    heroWidth = rect.width;
    heroHeight = rect.height;

    heroCanvas.width = Math.floor(heroWidth * dpr);
    heroCanvas.height = Math.floor(heroHeight * dpr);
    heroCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const particleCount = heroWidth < 640 ? 60 : 105;
    orbitalParticles = [];

    for (let i = 0; i < particleCount; i++) {
      const angle = Math.random() * Math.PI * 2;
      const dist = 40 + Math.random() * Math.min(heroWidth, heroHeight) * 0.42;
      orbitalParticles.push({
        x: heroWidth * 0.5 + Math.cos(angle) * dist,
        y: heroHeight * 0.5 + Math.sin(angle) * dist,
        vx: -Math.sin(angle) * (1.2 + Math.random() * 1.4),
        vy: Math.cos(angle) * (1.2 + Math.random() * 1.4),
        mass: 0.7 + Math.random() * 1.3,
        trail: [],
      });
    }
  }

  function triggerHeroShockwave(x, y) {
    if (!heroCanvas) return;

    const rect = heroCanvas.getBoundingClientRect();
    const sx = typeof x === 'number' ? x - rect.left : heroWidth * 0.5;
    const sy = typeof y === 'number' ? y - rect.top : heroHeight * 0.48;

    shockwaves.push({
      x: sx,
      y: sy,
      radius: 8,
      maxRadius: Math.max(heroWidth, heroHeight) * 0.9,
      speed: 14,
    });

    for (let i = 0; i < orbitalParticles.length; i++) {
      const p = orbitalParticles[i];
      const dx = p.x - sx;
      const dy = p.y - sy;
      const dist = Math.hypot(dx, dy) || 1;
      if (dist < 320) {
        const force = (1 - dist / 320) * 14;
        p.vx += (dx / dist) * force;
        p.vy += (dy / dist) * force;
      }
    }

    sound.playShockwave();
  }

  if (heroCanvas) {
    heroCanvas.addEventListener('pointerdown', (e) => {
      updatePointerCoords(e.clientX, e.clientY);
      triggerHeroShockwave(e.clientX, e.clientY);
    });
  }

  const shockwaveBtn = document.getElementById('trigger-shockwave-btn');
  if (shockwaveBtn) {
    shockwaveBtn.addEventListener('click', () => triggerHeroShockwave());
  }

  function renderHeroCanvas(timeSec) {
    if (!heroCanvas || !heroCtx) return;

    const colors = getThemeColors();
    heroCtx.clearRect(0, 0, heroWidth, heroHeight);

    const rect = heroCanvas.getBoundingClientRect();
    const localPx = state.pointerX - rect.left;
    const localPy = state.pointerY - rect.top;
    const pointerInside =
      state.pointerActive &&
      localPx >= -80 &&
      localPx <= heroWidth + 80 &&
      localPy >= -80 &&
      localPy <= heroHeight + 80;

    for (let s = shockwaves.length - 1; s >= 0; s--) {
      shockwaves[s].radius += shockwaves[s].speed;
      if (shockwaves[s].radius > shockwaves[s].maxRadius) {
        shockwaves.splice(s, 1);
      }
    }

    const attractorX = pointerInside ? localPx : heroWidth * 0.5 + Math.cos(timeSec * 0.6) * 110;
    const attractorY = pointerInside ? localPy : heroHeight * 0.48 + Math.sin(timeSec * 0.8) * 70;

    // Crosshair at gravity well
    heroCtx.strokeStyle = colors.orange;
    heroCtx.lineWidth = 1;
    heroCtx.beginPath();
    heroCtx.moveTo(attractorX - 14, attractorY);
    heroCtx.lineTo(attractorX + 14, attractorY);
    heroCtx.moveTo(attractorX, attractorY - 14);
    heroCtx.lineTo(attractorX, attractorY + 14);
    heroCtx.stroke();

    for (let i = 0; i < orbitalParticles.length; i++) {
      const p = orbitalParticles[i];
      const dx = attractorX - p.x;
      const dy = attractorY - p.y;
      const dist = Math.hypot(dx, dy) || 1;
      const clampedDist = Math.max(dist, 42);

      const pull = (190 / (clampedDist * clampedDist)) * p.mass;
      p.vx += (dx / dist) * pull - (dy / dist) * 0.025;
      p.vy += (dy / dist) * pull + (dx / dist) * 0.025;

      p.vx *= 0.988;
      p.vy *= 0.988;
      p.x += p.vx;
      p.y += p.vy;

      if (p.x < -30) p.x = heroWidth + 30;
      if (p.x > heroWidth + 30) p.x = -30;
      if (p.y < -30) p.y = heroHeight + 30;
      if (p.y > heroHeight + 30) p.y = -30;

      p.trail.push({ x: p.x, y: p.y });
      if (p.trail.length > 10) p.trail.shift();

      if (p.trail.length > 1) {
        heroCtx.strokeStyle = colors.grid;
        heroCtx.lineWidth = 1;
        heroCtx.beginPath();
        heroCtx.moveTo(p.trail[0].x, p.trail[0].y);
        for (let t = 1; t < p.trail.length; t++) {
          heroCtx.lineTo(p.trail[t].x, p.trail[t].y);
        }
        heroCtx.stroke();
      }

      for (let j = i + 1; j < orbitalParticles.length; j++) {
        const p2 = orbitalParticles[j];
        const pDist = Math.hypot(p.x - p2.x, p.y - p2.y);
        if (pDist < 95) {
          heroCtx.strokeStyle = pDist < 48 ? colors.orange : colors.grid;
          heroCtx.lineWidth = 1;
          heroCtx.beginPath();
          heroCtx.moveTo(p.x, p.y);
          heroCtx.lineTo(p2.x, p2.y);
          heroCtx.stroke();
        }
      }

      heroCtx.fillStyle = dist < 130 ? colors.signal : colors.ink;
      if (i % 3 === 0) {
        heroCtx.save();
        heroCtx.translate(p.x, p.y);
        heroCtx.rotate(Math.PI / 4);
        heroCtx.fillRect(-2.5, -2.5, 5, 5);
        heroCtx.restore();
      } else {
        heroCtx.fillRect(p.x - 2, p.y - 2, 4, 4);
      }
    }

    for (let s = 0; s < shockwaves.length; s++) {
      const sw = shockwaves[s];
      const alpha = Math.max(0, 1 - sw.radius / sw.maxRadius);
      heroCtx.save();
      heroCtx.strokeStyle = colors.orange;
      heroCtx.globalAlpha = alpha * 0.75;
      heroCtx.lineWidth = 1.5;
      heroCtx.beginPath();
      heroCtx.arc(sw.x, sw.y, sw.radius, 0, Math.PI * 2);
      heroCtx.stroke();
      heroCtx.restore();
    }
  }

  /* ------------------------------------------------------------------- */
  /* 4. SECTION 02: VELOCITY-SKEWED KINETIC MARQUEE                      */
  /* ------------------------------------------------------------------- */
  const marqueeTrack = document.getElementById('kinetic-marquee-track');
  let marqueeOffset = 0;
  let currentSkew = 0;
  let lastScrollY = window.scrollY;
  let lastScrollTime = performance.now();

  window.addEventListener('scroll', () => {
    const now = performance.now();
    const currentY = window.scrollY;
    const dt = Math.max(now - lastScrollTime, 8);
    const dy = currentY - lastScrollY;

    const instantVel = (dy / dt) * 1000;
    state.scrollVelocity = state.scrollVelocity * 0.4 + instantVel * 0.6;

    lastScrollY = currentY;
    lastScrollTime = now;
  }, { passive: true });

  function updateMarquee() {
    if (!marqueeTrack) return;

    state.scrollVelocity *= 0.9;
    if (Math.abs(state.scrollVelocity) < 1) {
      state.scrollVelocity = 0;
    }

    const speedBoost = Math.min(Math.abs(state.scrollVelocity) * 0.012, 14);
    const direction = state.scrollVelocity < -20 ? -1 : 1;
    marqueeOffset -= (0.85 + speedBoost) * direction;

    const halfWidth = marqueeTrack.scrollWidth * 0.5;
    if (halfWidth > 0) {
      if (marqueeOffset <= -halfWidth) marqueeOffset += halfWidth;
      if (marqueeOffset >= 0) marqueeOffset -= halfWidth;
    }

    const targetSkew = Math.max(-14, Math.min(14, state.scrollVelocity * 0.0055));
    currentSkew += (targetSkew - currentSkew) * 0.14;

    marqueeTrack.style.transform = `translate3d(${marqueeOffset.toFixed(2)}px, 0, 0) skewX(${currentSkew.toFixed(2)}deg)`;
  }

  /* ------------------------------------------------------------------- */
  /* 5. SECTION 03: ARTIFACT INDEX, FLOATING PREVIEW & INLINE DRAWERS    */
  /* ------------------------------------------------------------------- */
  const floatingPreview = document.getElementById('floating-preview');
  const floatingPreviewTitle = document.getElementById('floating-preview-title');
  const floatingCanvas = document.getElementById('floating-preview-canvas');
  const floatingCtx = floatingCanvas ? floatingCanvas.getContext('2d') : null;

  const artifactTitles = {
    0: '01 // GNN_CRYPTO_AML',
    1: '02 // HIMA_BIOS_BRAND',
  };

  const previewSpring = {
    active: false,
    index: 0,
    x: 0,
    y: 0,
    pulseBoost: { 0: 0, 1: 0 },
  };

  function drawArtifactProcedural(ctx, w, h, index, timeSec, boost = 0) {
    const colors = getThemeColors();
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = colors.grid;
    ctx.lineWidth = 1;
    const step = 24;
    for (let gx = 0; gx < w; gx += step) {
      ctx.beginPath();
      ctx.moveTo(gx, 0);
      ctx.lineTo(gx, h);
      ctx.stroke();
    }
    for (let gy = 0; gy < h; gy += step) {
      ctx.beginPath();
      ctx.moveTo(0, gy);
      ctx.lineTo(w, gy);
      ctx.stroke();
    }

    if (index === 0) {
      const cx = w * 0.5;
      const cy = h * 0.5;
      const hubOffset = Math.sin(timeSec * 2.2) * 10;
      const leftHub = { x: cx - 64, y: cy + hubOffset };
      const rightHub = { x: cx + 64, y: cy - hubOffset };
      const mules = [];
      const muleCount = 6;

      for (let m = 0; m < muleCount; m++) {
        const frac = m / (muleCount - 1) - 0.5;
        mules.push({
          x: cx + Math.sin(timeSec * 3 + m) * 8,
          y: cy + frac * (h - 46),
        });
      }

      mules.forEach((m, idx) => {
        const isFlagged = boost > 0.15 || idx % 2 === 0;
        ctx.strokeStyle = isFlagged ? colors.orange : colors.ink;
        ctx.lineWidth = isFlagged ? 1.4 : 1;
        ctx.beginPath();
        ctx.moveTo(leftHub.x, leftHub.y);
        ctx.lineTo(m.x, m.y);
        ctx.lineTo(rightHub.x, rightHub.y);
        ctx.stroke();

        const prog = (timeSec * (1.1 + idx * 0.15) + idx * 0.2) % 1;
        const px = prog < 0.5
          ? leftHub.x + (m.x - leftHub.x) * (prog * 2)
          : m.x + (rightHub.x - m.x) * ((prog - 0.5) * 2);
        const py = prog < 0.5
          ? leftHub.y + (m.y - leftHub.y) * (prog * 2)
          : m.y + (rightHub.y - m.y) * ((prog - 0.5) * 2);

        ctx.fillStyle = colors.signal;
        ctx.fillRect(px - 2, py - 2, 4, 4);

        ctx.fillStyle = colors.ink;
        ctx.fillRect(m.x - 3, m.y - 3, 6, 6);
      });

      ctx.fillStyle = colors.orange;
      ctx.fillRect(leftHub.x - 5, leftHub.y - 5, 10, 10);
      ctx.fillStyle = colors.signal;
      ctx.fillRect(rightHub.x - 5, rightHub.y - 5, 10, 10);
    } else if (index === 1) {
      const colsG = 4;
      const rowsG = 2;
      const pad = 22;
      const cellW = (w - pad * 2) / colsG;
      const cellH = (h - pad * 2) / rowsG;
      const phaseShift = Math.floor(timeSec * 1.8 + boost * 4);

      for (let r = 0; r < rowsG; r++) {
        for (let c = 0; c < colsG; c++) {
          const x = pad + c * cellW + 4;
          const y = pad + r * cellH + 4;
          const bw = cellW - 8;
          const bh = cellH - 8;
          const mode = (r * colsG + c + phaseShift) % 4;

          ctx.strokeStyle = colors.ink;
          ctx.lineWidth = 1.2;
          ctx.strokeRect(x, y, bw, bh);

          if (mode === 0) {
            ctx.fillStyle = colors.orange;
            ctx.beginPath();
            ctx.arc(x + bw * 0.5, y + bh * 0.5, Math.min(bw, bh) * 0.28, 0, Math.PI * 2);
            ctx.fill();
          } else if (mode === 1) {
            ctx.fillStyle = colors.signal;
            ctx.fillRect(x + 8, y + 8, bw - 16, bh - 16);
          } else if (mode === 2) {
            ctx.strokeStyle = colors.orange;
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + bw, y + bh);
            ctx.moveTo(x + bw, y);
            ctx.lineTo(x, y + bh);
            ctx.stroke();
          } else {
            ctx.fillStyle = colors.ink;
            ctx.font = '700 11px "JetBrains Mono", monospace';
            ctx.fillText('BIOS', x + 8, y + bh * 0.55);
          }
        }
      }
    }
  }

  const isTouchDevice = () => window.matchMedia('(hover: none)').matches;

  document.querySelectorAll('.artifact-item').forEach((item) => {
    const idx = Number(item.dataset.artifactIndex);
    const rowBtn = item.querySelector('.artifact-row');
    const drawer = item.querySelector('.artifact-drawer');
    const expandTag = item.querySelector('.artifact-expand-tag');

    if (!rowBtn || !drawer) return;

    rowBtn.addEventListener('pointerenter', (e) => {
      if (isTouchDevice() || e.pointerType === 'touch' || !floatingPreview) return;
      previewSpring.active = true;
      previewSpring.index = idx;
      previewSpring.x = e.clientX + 24;
      previewSpring.y = e.clientY - 84;
      if (floatingPreviewTitle) {
        floatingPreviewTitle.textContent = artifactTitles[idx] || '';
      }
      floatingPreview.classList.add('is-visible');
      sound.playEncoderTick(idx * 0.5);
    });

    rowBtn.addEventListener('pointerleave', () => {
      previewSpring.active = false;
      if (floatingPreview) {
        floatingPreview.classList.remove('is-visible');
      }
    });

    rowBtn.addEventListener('click', () => {
      const isOpen = !drawer.classList.contains('hidden');
      drawer.classList.toggle('hidden', isOpen);
      rowBtn.setAttribute('aria-expanded', String(!isOpen));
      if (expandTag) {
        expandTag.textContent = isOpen ? '[+ INSPECT]' : '[- CLOSE]';
      }
      sound.playSwitchSnap(!isOpen);
    });
  });

  document.querySelectorAll('.drawer-pulse-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const idx = Number(btn.dataset.pulseIndex);
      previewSpring.pulseBoost[idx] = 1.0;
      if (idx === 1) {
        sound.playTelemetryChirp(0);
        setTimeout(() => sound.playTelemetryChirp(2), 70);
      } else {
        sound.playShockwave();
      }
    });
  });

  function updateFloatingPreview(timeSec) {
    Object.keys(previewSpring.pulseBoost).forEach((key) => {
      previewSpring.pulseBoost[key] *= 0.94;
    });

    if (!previewSpring.active || !floatingPreview || !floatingCtx) return;

    const cardW = 288;
    const cardH = 198;
    let targetX = state.pointerX + 26;
    let targetY = state.pointerY - cardH * 0.5;

    if (targetX + cardW > window.innerWidth - 16) {
      targetX = state.pointerX - cardW - 26;
    }
    targetY = Math.max(64, Math.min(window.innerHeight - cardH - 16, targetY));

    const prevX = previewSpring.x;
    previewSpring.x += (targetX - previewSpring.x) * 0.16;
    previewSpring.y += (targetY - previewSpring.y) * 0.16;
    const velX = previewSpring.x - prevX;
    const tiltDeg = Math.max(-7, Math.min(7, velX * 0.35));

    floatingPreview.style.transform = `translate3d(${previewSpring.x.toFixed(1)}px, ${previewSpring.y.toFixed(1)}px, 0) rotate(${tiltDeg.toFixed(2)}deg)`;
    drawArtifactProcedural(
      floatingCtx,
      286,
      168,
      previewSpring.index,
      timeSec,
      previewSpring.pulseBoost[previewSpring.index] || 0
    );
  }

  /* ------------------------------------------------------------------- */
  /* 6. INITIALIZATION & MASTER RENDER LOOP                              */
  /* ------------------------------------------------------------------- */
  initHeroSimulation();
  window.addEventListener('resize', initHeroSimulation, { passive: true });

  function animate(now) {
    const timeSec = now * 0.001;
    renderHeroCanvas(timeSec);
    updateMarquee();
    updateFloatingPreview(timeSec);
    requestAnimationFrame(animate);
  }

  requestAnimationFrame(animate);
})();