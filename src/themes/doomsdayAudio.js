// Autoplay-safe hybrid Doomsday Sound Engine
// Attempts /themes/doomsday/doom-laugh.mp3 and /themes/doomsday/doomsday-theme.mp3 first,
// seamlessly falling back to procedural Web Audio API Latverian cinematic synthesis if absent.

const LAUGH_URL = "/themes/doomsday/doom-laugh.mp3";
const THEME_URL = "/themes/doomsday/doomsday-theme.mp3";
const TARGET_THEME_VOL = 0.35;

class DoomsdayAudioEngine {
  constructor() {
    this.muted = false;
    this.autoplayBlocked = false;
    this.themePlaying = false;
    this.listeners = new Set();

    this.themeAudio = null;
    this.laughAudio = null;
    this.themeMp3Available = null; // null = unknown, true/false after probe
    this.laughMp3Available = null;

    this.ctx = null;
    this.masterGain = null;
    this.droneNodes = null;
    this.fadeInterval = null;
    this.gestureArmed = false;
    this.pendingHijack = false;
    this.pendingTheme = false;

    this._onGesture = this._onGesture.bind(this);
  }

  subscribe(fn) {
    this.listeners.add(fn);
    fn(this.getState());
    return () => this.listeners.delete(fn);
  }

  getState() {
    return {
      muted: this.muted,
      autoplayBlocked: this.autoplayBlocked,
      playing: this.themePlaying && !this.muted
    };
  }

  _emit() {
    const state = this.getState();
    this.listeners.forEach(fn => {
      try {
        fn(state);
      } catch {
        // ignore
      }
    });
  }

  _ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : 1;
      this.masterGain.connect(this.ctx.destination);
    }
    return this.ctx;
  }

  _armGestureUnlock() {
    if (this.gestureArmed) return;
    this.gestureArmed = true;
    this.autoplayBlocked = true;
    this._emit();
    window.addEventListener("pointerdown", this._onGesture, { once: true, passive: true });
    window.addEventListener("keydown", this._onGesture, { once: true, passive: true });
  }

  _disarmGestureUnlock() {
    if (!this.gestureArmed) return;
    this.gestureArmed = false;
    window.removeEventListener("pointerdown", this._onGesture);
    window.removeEventListener("keydown", this._onGesture);
  }

  async _onGesture() {
    this._disarmGestureUnlock();
    this.autoplayBlocked = false;
    if (this.muted) {
      this._emit();
      return;
    }
    const ctx = this._ensureContext();
    if (ctx && ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // ignore
      }
    }
    if (this.pendingTheme) {
      this.pendingTheme = false;
      this.startTheme();
    }
    if (this.pendingHijack) {
      this.pendingHijack = false;
      this.playHijackStinger();
    }
    this._emit();
  }

  async _probeAudioUrl(url) {
    try {
      const res = await fetch(url, { method: "HEAD" });
      if (!res.ok) return false;
      const ct = res.headers.get("content-type") || "";
      return ct.includes("audio") || ct.includes("octet-stream") || ct.includes("mpeg");
    } catch {
      return false;
    }
  }

  async startTheme() {
    this.themePlaying = true;
    if (this.muted) {
      this._emit();
      return;
    }

    if (this.themeMp3Available === null) {
      this.themeMp3Available = await this._probeAudioUrl(THEME_URL);
    }

    if (this.themeMp3Available) {
      try {
        if (!this.themeAudio) {
          this.themeAudio = new Audio(THEME_URL);
          this.themeAudio.loop = true;
          this.themeAudio.volume = 0.001;
        }
        await this.themeAudio.play();
        this.autoplayBlocked = false;
        this._fadeHtmlAudio(this.themeAudio, TARGET_THEME_VOL, 1400);
        this._emit();
        return;
      } catch {
        this.pendingTheme = true;
        this._armGestureUnlock();
        return;
      }
    }

    // Procedural Web Audio API Latverian Dark Brass Drone fallback
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // blocked by autoplay
      }
    }
    if (ctx.state === "suspended") {
      this.pendingTheme = true;
      this._armGestureUnlock();
      return;
    }
    this.autoplayBlocked = false;
    this._startProceduralDrone(ctx);
    this._emit();
  }

  _startProceduralDrone(ctx) {
    if (this.droneNodes) return;
    const now = ctx.currentTime;

    const droneGain = ctx.createGain();
    droneGain.gain.setValueAtTime(0.0001, now);
    droneGain.gain.exponentialRampToValueAtTime(TARGET_THEME_VOL * 0.42, now + 1.8);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(240, now);
    filter.Q.value = 3.2;

    // Slow ominous LFO sweeping the resonant filter
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    lfo.type = "sine";
    lfo.frequency.value = 0.14;
    lfoGain.gain.value = 95;
    lfo.connect(lfoGain);
    lfoGain.connect(filter.frequency);

    // D1 (36.7Hz), A1 (55Hz), D2 (73.4Hz), F2 (87.3Hz) — dark minor Latverian chord
    const freqs = [36.71, 55.0, 73.42, 87.31];
    const oscs = freqs.map((f, i) => {
      const osc = ctx.createOscillator();
      osc.type = i % 2 === 0 ? "sawtooth" : "triangle";
      osc.frequency.setValueAtTime(f, now);
      osc.detune.setValueAtTime((i - 1.5) * 4.5, now);

      const g = ctx.createGain();
      g.gain.value = i === 0 ? 0.34 : i === 1 ? 0.24 : 0.16;
      osc.connect(g);
      g.connect(filter);
      osc.start(now);
      return osc;
    });

    lfo.start(now);
    filter.connect(droneGain);
    droneGain.connect(this.masterGain);

    this.droneNodes = { oscs, lfo, droneGain, filter };
  }

  async playHijackStinger() {
    if (this.muted) return;

    if (this.laughMp3Available === null) {
      this.laughMp3Available = await this._probeAudioUrl(LAUGH_URL);
    }

    if (this.laughMp3Available) {
      try {
        if (!this.laughAudio) {
          this.laughAudio = new Audio(LAUGH_URL);
        }
        this.laughAudio.currentTime = 0;
        this.laughAudio.volume = 0.72;
        await this.laughAudio.play();
        return;
      } catch {
        this.pendingHijack = true;
        this._armGestureUnlock();
        return;
      }
    }

    // Procedural Web Audio emerald portal tear + sub-bass shockwave + metallic chime
    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        // ignore
      }
    }
    if (ctx.state === "suspended") {
      this.pendingHijack = true;
      this._armGestureUnlock();
      return;
    }

    const now = ctx.currentTime;

    // 1. Sub-bass impact drop
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(125, now);
    sub.frequency.exponentialRampToValueAtTime(32, now + 0.85);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.45, now + 0.04);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 1.15);

    // 2. Emerald arcane portal shimmer (filtered noise sweep)
    const bufferSize = Math.floor(ctx.sampleRate * 0.9);
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.45));
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const band = ctx.createBiquadFilter();
    band.type = "bandpass";
    band.frequency.setValueAtTime(1600, now);
    band.frequency.exponentialRampToValueAtTime(340, now + 0.85);
    band.Q.value = 4.5;

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.24, now);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, now + 0.9);

    noise.connect(band);
    band.connect(noiseGain);
    noiseGain.connect(this.masterGain);
    noise.start(now);

    // 3. Forged iron resonance overtone
    const ring = ctx.createOscillator();
    const ringGain = ctx.createGain();
    ring.type = "triangle";
    ring.frequency.setValueAtTime(293.66, now + 0.05);
    ring.frequency.exponentialRampToValueAtTime(146.83, now + 0.9);
    ringGain.gain.setValueAtTime(0.001, now + 0.05);
    ringGain.gain.linearRampToValueAtTime(0.14, now + 0.12);
    ringGain.gain.exponentialRampToValueAtTime(0.001, now + 1.1);
    ring.connect(ringGain);
    ringGain.connect(this.masterGain);
    ring.start(now + 0.05);
    ring.stop(now + 1.15);
  }

  async playSurgeImpact() {
    if (this.muted) return;

    if (this.laughMp3Available === null) {
      this.laughMp3Available = await this._probeAudioUrl(LAUGH_URL);
    }

    if (this.laughMp3Available) {
      try {
        if (!this.laughAudio) {
          this.laughAudio = new Audio(LAUGH_URL);
        }
        this.laughAudio.currentTime = 0;
        this.laughAudio.volume = 0.65;
        await this.laughAudio.play();
        return;
      } catch {
        // fallback silently if blocked
      }
    }

    const ctx = this._ensureContext();
    if (!ctx) return;
    if (ctx.state === "suspended") {
      try {
        await ctx.resume();
      } catch {
        return;
      }
    }
    if (ctx.state === "suspended") return;

    const now = ctx.currentTime;

    // Punchy arcane sub-bass shockwave thump
    const sub = ctx.createOscillator();
    const subGain = ctx.createGain();
    sub.type = "sine";
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(36, now + 0.42);
    subGain.gain.setValueAtTime(0.001, now);
    subGain.gain.linearRampToValueAtTime(0.42, now + 0.02);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);
    sub.connect(subGain);
    subGain.connect(this.masterGain);
    sub.start(now);
    sub.stop(now + 0.58);

    // Metallic emerald plasma burst shimmer
    const osc = ctx.createOscillator();
    const oscGain = ctx.createGain();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(82, now + 0.38);

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.frequency.setValueAtTime(1100, now);
    filter.frequency.exponentialRampToValueAtTime(280, now + 0.42);
    filter.Q.value = 3.6;

    oscGain.gain.setValueAtTime(0.001, now);
    oscGain.gain.linearRampToValueAtTime(0.16, now + 0.025);
    oscGain.gain.exponentialRampToValueAtTime(0.001, now + 0.48);

    osc.connect(filter);
    filter.connect(oscGain);
    oscGain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.5);
  }

  fadeOutTheme(durationMs = 700) {
    this.themePlaying = false;
    this.pendingTheme = false;
    this._disarmGestureUnlock();

    if (this.themeAudio && !this.themeAudio.paused) {
      this._fadeHtmlAudio(this.themeAudio, 0, durationMs, () => {
        if (this.themeAudio) {
          this.themeAudio.pause();
          this.themeAudio.currentTime = 0;
        }
      });
    }

    if (this.droneNodes && this.ctx) {
      const { oscs, lfo, droneGain } = this.droneNodes;
      const now = this.ctx.currentTime;
      try {
        droneGain.gain.cancelScheduledValues(now);
        droneGain.gain.setValueAtTime(Math.max(droneGain.gain.value, 0.0001), now);
        droneGain.gain.exponentialRampToValueAtTime(0.0001, now + durationMs / 1000);
        setTimeout(() => {
          oscs.forEach(o => {
            try {
              o.stop();
            } catch {
              // ignore
            }
          });
          try {
            lfo.stop();
          } catch {
            // ignore
          }
        }, durationMs + 60);
      } catch {
        // ignore
      }
      this.droneNodes = null;
    }

    this._emit();
  }

  _fadeHtmlAudio(audio, targetVol, durationMs, onDone) {
    if (this.fadeInterval) clearInterval(this.fadeInterval);
    const startVol = audio.volume;
    const steps = 20;
    const stepTime = Math.max(16, Math.floor(durationMs / steps));
    let current = 0;
    this.fadeInterval = setInterval(() => {
      current += 1;
      const t = Math.min(1, current / steps);
      audio.volume = Math.max(0, Math.min(1, startVol + (targetVol - startVol) * t));
      if (t >= 1) {
        clearInterval(this.fadeInterval);
        this.fadeInterval = null;
        if (onDone) onDone();
      }
    }, stepTime);
  }

  toggleMute() {
    this.muted = !this.muted;
    this.autoplayBlocked = false;
    this._disarmGestureUnlock();

    if (this.muted) {
      if (this.themeAudio) this.themeAudio.volume = 0;
      if (this.laughAudio) this.laughAudio.pause();
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.06);
      }
    } else {
      if (this.masterGain && this.ctx) {
        if (this.ctx.state === "suspended") {
          this.ctx.resume().catch(() => {});
        }
        this.masterGain.gain.setTargetAtTime(1, this.ctx.currentTime, 0.08);
      }
      if (this.themeAudio) {
        this.themeAudio.volume = TARGET_THEME_VOL;
        if (this.themePlaying && this.themeAudio.paused) {
          this.themeAudio.play().catch(() => {});
        }
      } else if (this.themePlaying) {
        this.startTheme();
      }
    }
    this._emit();
    return this.muted;
  }
}

export const doomsdayAudio = new DoomsdayAudioEngine();
