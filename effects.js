/**
 * QuizTáo — International Broadcast & Luxury UI Motion Engine (effects.js)
 * Zero-build Vanilla JS module integrating:
 *  1. 3-Layer Depth-of-Field Bokeh & Golden Dust HTML5 Canvas (offscreen sprite cached)
 *  2. SVG Film Grain Overlay (eliminates gradient banding)
 *  3. Interactive Cursor Spotlight (--mx, --my) & Tactile Micro-interactions
 *  4. Procedural Web Audio API Sound Designer (with Header Mute Toggle)
 *  5. Broadcast Choreography via GSAP, GSAP Flip, Canvas Confetti & Lucide Icons
 */
(function (global) {
  'use strict';

  const REDUCED_MOTION =
    typeof window !== 'undefined' &&
    window.matchMedia &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const PALETTE = {
    gold: '#E6C27A',
    goldBright: '#FFF1CC',
    emerald: '#28734E',
    emeraldDeep: '#174C3D',
    alabaster: '#F5F2EB',
    crimson: '#C74449',
  };

  /* =========================================================================
   * 1. PROCEDURAL LUXURY WEB AUDIO ENGINE (Zero external audio files needed)
   * ========================================================================= */
  class SoundEngine {
    constructor() {
      this.ctx = null;
      this.muted = localStorage.getItem('quiztao_muted') === 'true';
      this._bindUnlock();
    }

    _bindUnlock() {
      const unlock = () => {
        if (!this.ctx) {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          if (AudioCtx) this.ctx = new AudioCtx();
        }
        if (this.ctx && this.ctx.state === 'suspended') {
          this.ctx.resume().catch(() => {});
        }
        window.removeEventListener('pointerdown', unlock);
        window.removeEventListener('keydown', unlock);
      };
      window.addEventListener('pointerdown', unlock, { passive: true });
      window.addEventListener('keydown', unlock, { passive: true });
    }

    _ready() {
      if (this.muted) return false;
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return false;
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return this.ctx.state === 'running';
    }

    setMuted(flag) {
      this.muted = Boolean(flag);
      localStorage.setItem('quiztao_muted', String(this.muted));
      this._syncButtonUI();
    }

    toggle() {
      this.setMuted(!this.muted);
      if (!this.muted) this.click();
      return !this.muted;
    }

    _tone(freq, { type = 'sine', start = 0, duration = 0.25, gain = 0.08, slideTo = null } = {}) {
      if (!this._ready()) return;
      const now = this.ctx.currentTime + start;
      const osc = this.ctx.createOscillator();
      const env = this.ctx.createGain();

      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      if (slideTo) {
        osc.frequency.exponentialRampToValueAtTime(slideTo, now + duration);
      }

      env.gain.setValueAtTime(0.0001, now);
      env.gain.exponentialRampToValueAtTime(gain, now + 0.015);
      env.gain.exponentialRampToValueAtTime(0.0001, now + duration);

      osc.connect(env);
      env.connect(this.ctx.destination);

      osc.start(now);
      osc.stop(now + duration + 0.02);
    }

    hover() {
      this._tone(1280, { type: 'sine', duration: 0.035, gain: 0.012, slideTo: 920 });
    }

    click() {
      this._tone(540, { type: 'triangle', duration: 0.065, gain: 0.045, slideTo: 240 });
    }

    join() {
      // Warm champagne celesta arpeggio (D5 - F#5 - A5 - E6)
      [587.33, 739.99, 880.0, 1318.51].forEach((f, idx) => {
        this._tone(f, { type: 'sine', start: idx * 0.055, duration: 0.42, gain: 0.05 });
      });
    }

    tick(secondsLeft) {
      if (secondsLeft <= 3 && secondsLeft > 0) {
        this._tone(987.77, { type: 'triangle', duration: 0.09, gain: 0.055, slideTo: 780 });
      } else if (secondsLeft <= 5 && secondsLeft > 0) {
        this._tone(783.99, { type: 'sine', duration: 0.07, gain: 0.035 });
      }
    }

    correct() {
      // Rich major 9th harmonic chime
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      notes.forEach((freq, i) => {
        this._tone(freq, {
          type: i === 0 ? 'triangle' : 'sine',
          start: i * 0.048,
          duration: 0.55,
          gain: 0.065 - i * 0.007,
        });
      });
    }

    wrong() {
      // Muted warm marimba descent (never harsh)
      this._tone(246.94, { type: 'triangle', start: 0, duration: 0.22, gain: 0.055, slideTo: 220 });
      this._tone(196.0, { type: 'sine', start: 0.11, duration: 0.34, gain: 0.06, slideTo: 164.81 });
    }

    fanfare() {
      // Broadcast podium celebration chord progression
      const seq = [
        { f: 523.25, t: 0.0, d: 0.4 },
        { f: 659.25, t: 0.08, d: 0.4 },
        { f: 783.99, t: 0.16, d: 0.45 },
        { f: 1046.5, t: 0.26, d: 0.85 },
        { f: 1318.51, t: 0.34, d: 0.9 },
        { f: 1567.98, t: 0.42, d: 1.05 },
      ];
      seq.forEach((n) => {
        this._tone(n.f, { type: 'sine', start: n.t, duration: n.d, gain: 0.065 });
      });
    }

    mountToggle() {
      const headerRight = document.querySelector('.header-right');
      if (!headerRight || document.getElementById('qt-sound-toggle')) return;

      const btn = document.createElement('button');
      btn.id = 'qt-sound-toggle';
      btn.type = 'button';
      btn.className = 'qt-sound-btn';
      btn.setAttribute('aria-label', 'Bật hoặc tắt âm thanh');
      btn.title = 'Âm thanh hiệu ứng';
      btn.style.cssText = [
        'display:inline-flex',
        'align-items:center',
        'justify-content:center',
        'width:52px',
        'height:52px',
        'border-radius:999px',
        'border:1px solid rgba(230,194,122,0.28)',
        'background:rgba(255,255,255,0.06)',
        'color:#F5F2EB',
        'cursor:pointer',
        'transition:transform .2s ease,border-color .2s ease,background .2s ease',
      ].join(';');

      btn.addEventListener('click', () => this.toggle());
      const avatar = headerRight.querySelector('.header-avatar');
      if (avatar) {
        headerRight.insertBefore(btn, avatar);
      } else {
        headerRight.appendChild(btn);
      }
      this._syncButtonUI();
    }

    _syncButtonUI() {
      const btn = document.getElementById('qt-sound-toggle');
      if (!btn) return;
      const iconName = this.muted ? 'volume-x' : 'volume-2';
      btn.style.opacity = this.muted ? '0.6' : '1';
      btn.innerHTML = `<i data-lucide="${iconName}" style="width:16px;height:16px;"></i>`;
      refreshIcons(btn);
    }
  }

  class MusicEngine {
    constructor() {
      this.ctx = null;
      this.master = null;
      this.timer = null;
      this.index = 0;
      this.playing = false;
      this.melody = [
        [523.25, 392.00], [659.25, 523.25], [783.99, 587.33], [659.25, 523.25],
        [587.33, 440.00], [523.25, 392.00], [440.00, 349.23], [392.00, 329.63],
        [523.25, 392.00], [587.33, 440.00], [659.25, 523.25], [783.99, 587.33],
        [880.00, 659.25], [783.99, 587.33], [659.25, 523.25], [523.25, 392.00],
      ];
    }

    mountToggle() {
      const button = document.getElementById('musicToggle');
      if (!button) return;
      button.addEventListener('click', () => {
        this.toggle().catch((error) => {
          button.title = 'Không thể bật nhạc trên trình duyệt này.';
          button.setAttribute('aria-label', 'Không thể bật nhạc Giáng sinh');
          console.error('Không thể khởi động nhạc Giáng sinh:', error);
        });
      });
    }

    async toggle() {
      if (this.playing) {
        this.stop();
        return false;
      }

      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) throw new Error('Web Audio API không được hỗ trợ.');
      if (!this.ctx) {
        this.ctx = new AudioContext();
        this.master = this.ctx.createGain();
        this.master.gain.value = 0;
        this.master.connect(this.ctx.destination);
      }
      if (this.ctx.state === 'suspended') await this.ctx.resume();
      this.master.gain.setTargetAtTime(0.25, this.ctx.currentTime, 0.08);
      this.index = 0;
      this.playing = true;
      this.syncToggle();
      this.playNext();
      return true;
    }

    stop() {
      this.playing = false;
      window.clearTimeout(this.timer);
      this.timer = null;
      if (this.ctx && this.master) {
        this.master.gain.setTargetAtTime(0, this.ctx.currentTime, 0.04);
      }
      this.syncToggle();
    }

    playNext() {
      if (!this.playing || !this.ctx) return;
      const [lead, harmony] = this.melody[this.index];
      this.playNote(lead, 0.36, 0.09);
      this.playNote(harmony, 0.42, 0.035);
      this.index = (this.index + 1) % this.melody.length;
      this.timer = window.setTimeout(() => this.playNext(), 420);
    }

    playNote(frequency, duration, volume) {
      const oscillator = this.ctx.createOscillator();
      const envelope = this.ctx.createGain();
      const start = this.ctx.currentTime;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      envelope.gain.setValueAtTime(0.0001, start);
      envelope.gain.exponentialRampToValueAtTime(volume, start + 0.018);
      envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(envelope);
      envelope.connect(this.master);
      oscillator.start(start);
      oscillator.stop(start + duration + 0.03);
    }

    syncToggle() {
      const button = document.getElementById('musicToggle');
      if (!button) return;
      button.classList.toggle('music-active', this.playing);
      button.setAttribute('aria-pressed', String(this.playing));
      button.setAttribute('aria-label', this.playing ? 'Tắt nhạc Giáng sinh' : 'Bật nhạc Giáng sinh');
      button.title = this.playing ? 'Tắt nhạc Giáng sinh' : 'Bật nhạc Giáng sinh';
    }
  }

  /* =========================================================================
   * 2. SVG FILM GRAIN OVERLAY (Cinema Texture, Zero Banding)
   * ========================================================================= */
  function mountFilmGrain() {
    if (document.getElementById('qt-film-grain')) return;
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    svg.id = 'qt-film-grain';
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = [
      'position:fixed',
      'inset:0',
      'width:100vw',
      'height:100vh',
      'pointer-events:none',
      'z-index:9998',
      'opacity:0.032',
      'mix-blend-mode:overlay',
    ].join(';');

    svg.innerHTML = `
      <filter id="qt-noise-filter">
        <feTurbulence type="fractalNoise" baseFrequency="0.82" numOctaves="3" stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width="100%" height="100%" filter="url(#qt-noise-filter)" />
    `;
    document.body.appendChild(svg);
  }

  /* =========================================================================
   * 3. 3-LAYER DEPTH-OF-FIELD BOKEH & GOLDEN DUST CANVAS
   * ========================================================================= */
  class BokehAtmosphere {
    constructor() {
      this.canvas = null;
      this.ctx = null;
      this.particles = [];
      this.sprites = {};
      this.rafId = null;
      this.width = 0;
      this.height = 0;
      this.pointerX = 0;
      this.pointerY = 0;
      this.targetPointerX = 0;
      this.targetPointerY = 0;
    }

    init() {
      if (REDUCED_MOTION || document.getElementById('qt-bokeh-canvas')) return;

      const canvas = document.createElement('canvas');
      canvas.id = 'qt-bokeh-canvas';
      canvas.setAttribute('aria-hidden', 'true');
      canvas.style.cssText = [
        'position:fixed',
        'inset:0',
        'width:100vw',
        'height:100vh',
        'pointer-events:none',
        'z-index:0',
      ].join(';');

      document.body.prepend(canvas);
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d', { alpha: true });

      this._buildSprites();
      this._resize();
      this._spawnParticles();

      window.addEventListener('resize', () => this._resize(), { passive: true });
      window.addEventListener(
        'pointermove',
        (e) => {
          this.targetPointerX = (e.clientX / Math.max(1, this.width) - 0.5) * 2;
          this.targetPointerY = (e.clientY / Math.max(1, this.height) - 0.5) * 2;
        },
        { passive: true }
      );
      document.addEventListener('visibilitychange', () => {
        if (document.hidden) {
          cancelAnimationFrame(this.rafId);
        } else {
          this._loop();
        }
      });

      this._loop();
    }

    _makeBokehSprite(size, innerColor, outerColor) {
      const c = document.createElement('canvas');
      c.width = size;
      c.height = size;
      const g = c.getContext('2d');
      const half = size / 2;
      const grad = g.createRadialGradient(half, half, size * 0.04, half, half, half);
      grad.addColorStop(0, innerColor);
      grad.addColorStop(0.55, outerColor);
      grad.addColorStop(1, 'rgba(0,0,0,0)');
      g.fillStyle = grad;
      g.fillRect(0, 0, size, size);
      return c;
    }

    _buildSprites() {
      this.sprites.goldSoft = this._makeBokehSprite(
        128,
        'rgba(255, 241, 204, 0.34)',
        'rgba(230, 194, 122, 0.10)'
      );
      this.sprites.emeraldSoft = this._makeBokehSprite(
        128,
        'rgba(104, 195, 146, 0.22)',
        'rgba(40, 115, 78, 0.06)'
      );
      this.sprites.spark = this._makeBokehSprite(
        32,
        'rgba(255, 248, 228, 0.95)',
        'rgba(230, 194, 122, 0.28)'
      );
    }

    _resize() {
      if (!this.canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      this.width = window.innerWidth;
      this.height = window.innerHeight;
      this.canvas.width = Math.floor(this.width * dpr);
      this.canvas.height = Math.floor(this.height * dpr);
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    _spawnParticles() {
      const isMobile = this.width < 768;
      const counts = isMobile ? { far: 26, mid: 14, near: 6 } : { far: 48, mid: 24, near: 10 };
      this.particles = [];

      // Layer 0: Distant fine golden dust
      for (let i = 0; i < counts.far; i++) {
        this.particles.push({
          layer: 0,
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          size: 2.5 + Math.random() * 3.5,
          vy: 0.12 + Math.random() * 0.22,
          vx: (Math.random() - 0.5) * 0.14,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.25 + Math.random() * 0.45,
          sprite: this.sprites.spark,
          parallax: 6,
        });
      }

      // Layer 1: Midground crisp warm embers
      for (let i = 0; i < counts.mid; i++) {
        this.particles.push({
          layer: 1,
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          size: 6 + Math.random() * 8,
          vy: 0.26 + Math.random() * 0.34,
          vx: (Math.random() - 0.5) * 0.24,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.45 + Math.random() * 0.4,
          sprite: this.sprites.spark,
          parallax: 16,
        });
      }

      // Layer 2: Foreground out-of-focus lens bokeh orbs
      for (let i = 0; i < counts.near; i++) {
        this.particles.push({
          layer: 2,
          x: Math.random() * this.width,
          y: Math.random() * this.height,
          size: 56 + Math.random() * 78,
          vy: 0.18 + Math.random() * 0.25,
          vx: (Math.random() - 0.5) * 0.18,
          phase: Math.random() * Math.PI * 2,
          alpha: 0.22 + Math.random() * 0.24,
          sprite: i % 3 === 0 ? this.sprites.emeraldSoft : this.sprites.goldSoft,
          parallax: 32,
        });
      }
    }

    _loop() {
      const ctx = this.ctx;
      if (!ctx) return;

      this.pointerX += (this.targetPointerX - this.pointerX) * 0.04;
      this.pointerY += (this.targetPointerY - this.pointerY) * 0.04;

      ctx.clearRect(0, 0, this.width, this.height);
      ctx.globalCompositeOperation = 'screen';

      for (let i = 0; i < this.particles.length; i++) {
        const p = this.particles[i];
        p.phase += 0.015;
        p.y += p.vy;
        p.x += p.vx + Math.sin(p.phase) * 0.18;

        if (p.y - p.size > this.height) {
          p.y = -p.size;
          p.x = Math.random() * this.width;
        }
        if (p.x < -p.size) p.x = this.width + p.size;
        if (p.x > this.width + p.size) p.x = -p.size;

        const twinkle = 0.78 + Math.sin(p.phase * 1.4) * 0.22;
        const drawX = p.x - this.pointerX * p.parallax - p.size / 2;
        const drawY = p.y - this.pointerY * p.parallax - p.size / 2;

        ctx.globalAlpha = Math.max(0, Math.min(1, p.alpha * twinkle));
        ctx.drawImage(p.sprite, drawX, drawY, p.size, p.size);
      }

      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = 'source-over';
      this.rafId = requestAnimationFrame(() => this._loop());
    }
  }

  /* =========================================================================
   * 4. INTERACTIVE CURSOR SPOTLIGHT & TACTILE PRESS PHYSICS
   * ========================================================================= */
  const SPOTLIGHT_SELECTOR = [
    '.player-join-card',
    '.host-card',
    '.game-panel',
    '.players-panel',
    '.room-code-box',
    '.live-answer',
    '.set-list-panel',
    '.editor-panel',
    '.host-login-card',
  ].join(',');

  function initSpotlight() {
    document.addEventListener(
      'pointermove',
      (e) => {
        const target = e.target.closest(SPOTLIGHT_SELECTOR);
        if (!target) return;
        const rect = target.getBoundingClientRect();
        target.style.setProperty('--mx', `${(e.clientX - rect.left).toFixed(1)}px`);
        target.style.setProperty('--my', `${(e.clientY - rect.top).toFixed(1)}px`);
      },
      { passive: true }
    );

    // Subtle hover tick on interactive buttons & answers
    document.addEventListener(
      'pointerenter',
      (e) => {
        if (e.target.matches && e.target.matches('button.live-answer:not(:disabled), .primary-button:not(:disabled)')) {
          sound.hover();
        }
      },
      true
    );
  }

  /* =========================================================================
   * 5. BROADCAST MOTION CHOREOGRAPHY (GSAP, Flip, Confetti, Lucide)
   * ========================================================================= */
  function refreshIcons(root) {
    if (window.lucide && typeof window.lucide.createIcons === 'function') {
      try {
        window.lucide.createIcons(root ? { nodes: [root] } : undefined);
      } catch {
        window.lucide.createIcons();
      }
    }
  }

  function transitionScreen(el) {
    if (!el || REDUCED_MOTION || !window.gsap) return;
    window.gsap.fromTo(
      el,
      { opacity: 0, y: 18 },
      { opacity: 1, y: 0, duration: 0.55, ease: 'power3.out', clearProps: 'transform' }
    );
  }

  function animateQuestionEnter(panelEl = document.getElementById('questionPanel')) {
    if (!panelEl) return;
    refreshIcons(panelEl);
    if (REDUCED_MOTION || !window.gsap) return;

    const tl = window.gsap.timeline({ defaults: { ease: 'power3.out' } });
    const meta = panelEl.querySelector('.question-meta');
    const title = panelEl.querySelector('.live-question');
    const img = panelEl.querySelector('.question-image');
    const answers = panelEl.querySelectorAll('.live-answer');

    if (meta) tl.fromTo(meta, { opacity: 0, y: -8 }, { opacity: 1, y: 0, duration: 0.32 });
    if (title) tl.fromTo(title, { opacity: 0, y: 14 }, { opacity: 1, y: 0, duration: 0.42 }, '-=0.18');
    if (img) {
      tl.fromTo(img, { opacity: 0, scale: 0.96 }, { opacity: 1, scale: 1, duration: 0.5 }, '-=0.25');
      window.gsap.to(img, { scale: 1.035, duration: 10, ease: 'none' });
    }
    if (answers.length) {
      tl.fromTo(
        answers,
        { opacity: 0, y: 18, scale: 0.985 },
        { opacity: 1, y: 0, scale: 1, duration: 0.42, stagger: 0.055, clearProps: 'transform' },
        '-=0.24'
      );
    }
  }

  function animateAnswerSelect(btn) {
    sound.click();
    if (!btn || REDUCED_MOTION || !window.gsap) return;
    window.gsap.fromTo(
      btn,
      { scale: 0.97 },
      { scale: 1, duration: 0.35, ease: 'back.out(2.2)', clearProps: 'transform' }
    );
  }

  function animateQuestionReveal({ isCorrect = null, panelEl = document.getElementById('questionPanel') } = {}) {
    if (!panelEl) return;
    refreshIcons(panelEl);

    if (isCorrect === true) {
      sound.correct();
      fireCelebration({ intense: false });
    } else if (isCorrect === false) {
      sound.wrong();
    }

    if (REDUCED_MOTION || !window.gsap) return;
    const rightEl = panelEl.querySelector('.right-answer');
    if (rightEl) {
      window.gsap.fromTo(
        rightEl,
        { scale: 0.985 },
        { scale: 1, duration: 0.45, ease: 'elastic.out(1, 0.6)', clearProps: 'transform' }
      );
    }
  }

  // Live Leaderboard FLIP State Tracker
  let _flipState = null;

  function captureLeaderboard(scoreboardEl = document.getElementById('scoreboard')) {
    if (!scoreboardEl || REDUCED_MOTION || !window.gsap || !window.Flip) return;
    if (!window.gsap.plugins || !window.gsap.plugins.flip) {
      window.gsap.registerPlugin(window.Flip);
    }
    const rows = scoreboardEl.querySelectorAll('.score-row');
    if (!rows.length) return;
    // Assign stable FLIP IDs based on player name
    rows.forEach((row) => {
      const nameNode = row.querySelector('.score-name strong');
      if (nameNode && !row.dataset.flipId) {
        row.dataset.flipId = nameNode.textContent.trim();
      }
    });
    _flipState = window.Flip.getState(rows);
  }

  function animateLeaderboard(scoreboardEl = document.getElementById('scoreboard')) {
    if (!scoreboardEl) return;
    refreshIcons(scoreboardEl);
    if (!_flipState || REDUCED_MOTION || !window.Flip) {
      _flipState = null;
      return;
    }
    const rows = scoreboardEl.querySelectorAll('.score-row');
    rows.forEach((row) => {
      const nameNode = row.querySelector('.score-name strong');
      if (nameNode && !row.dataset.flipId) {
        row.dataset.flipId = nameNode.textContent.trim();
      }
    });
    window.Flip.from(_flipState, {
      duration: 0.55,
      ease: 'power3.inOut',
      stagger: 0.03,
      absolute: false,
      onEnter: (els) =>
        window.gsap.fromTo(els, { opacity: 0, x: 16 }, { opacity: 1, x: 0, duration: 0.35 }),
    });
    _flipState = null;
  }

  function animateFinishPodium(resultPanelEl = document.getElementById('resultPanel'), celebrate = true) {
    if (!resultPanelEl) return;
    refreshIcons(resultPanelEl);
    if (celebrate) {
      sound.fanfare();
      fireCelebration({ intense: true });
    }
    if (REDUCED_MOTION || !window.gsap) return;
    const card = resultPanelEl.querySelector('.finish-card, .final-board');
    if (card) {
      window.gsap.fromTo(
        card,
        { opacity: 0, y: 24, scale: 0.97 },
        { opacity: 1, y: 0, scale: 1, duration: 0.65, ease: 'power3.out', clearProps: 'transform' }
      );
    }
    const rows = resultPanelEl.querySelectorAll('.final-table tbody tr');
    if (rows.length) {
      window.gsap.fromTo(
        rows,
        { opacity: 0, y: 14 },
        { opacity: 1, y: 0, duration: 0.45, stagger: 0.06, delay: 0.15, ease: 'power2.out' }
      );
    }
  }

  function fireCelebration({ intense = false } = {}) {
    if (REDUCED_MOTION || typeof window.confetti !== 'function') return;
    const colors = [PALETTE.gold, PALETTE.goldBright, PALETTE.emerald, PALETTE.alabaster];

    if (!intense) {
      window.confetti({
        particleCount: 42,
        spread: 64,
        startVelocity: 32,
        decay: 0.92,
        scalar: 0.9,
        origin: { y: 0.65 },
        colors,
      });
      return;
    }

    // Dual-cannon luxury gold & emerald celebration
    const end = Date.now() + 1800;
    (function frame() {
      window.confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0.08, y: 0.68 },
        colors,
      });
      window.confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 0.92, y: 0.68 },
        colors,
      });
      if (Date.now() < end) requestAnimationFrame(frame);
    })();
  }

  /* =========================================================================
   * 6. INITIALIZATION & GLOBAL EXPORT
   * ========================================================================= */
  const sound = new SoundEngine();
  const music = new MusicEngine();
  const bokeh = new BokehAtmosphere();

  function boot() {
    mountFilmGrain();
    bokeh.init();
    initSpotlight();
    sound.mountToggle();
    music.mountToggle();
    refreshIcons();

    if (window.gsap && window.Flip) {
      window.gsap.registerPlugin(window.Flip);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }

  global.QuizEffects = {
    sound,
    music,
    refreshIcons,
    transitionScreen,
    animateQuestionEnter,
    animateAnswerSelect,
    animateQuestionReveal,
    captureLeaderboard,
    animateLeaderboard,
    animateFinishPodium,
    fireCelebration,
  };
})(window);