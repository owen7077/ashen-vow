(function () {
  'use strict';

  /**
   * 100% Offline Procedural Dark-Fantasy Web Audio Synthesizer.
   * Generates bronze abbey bell harmonics, wind/rain filtered noise, dark ambient drone,
   * wooden/stone footsteps, parchment rustle, and eerie whisper chimes — zero external audio files.
   */
  class AshenAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.ambientGain = null;
      this.sfxGain = null;
      this.windNode = null;
      this.droneInterval = null;
      this.stepCount = 0;
      this.bellTolled = false;

      this.volumes = {
        master: 0.75,
        ambient: 0.65,
        sfx: 0.80
      };
    }

    ensureStarted() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume().catch(() => {});
        return;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return;

      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.ambientGain = this.ctx.createGain();
      this.sfxGain = this.ctx.createGain();

      this.ambientGain.connect(this.masterGain);
      this.sfxGain.connect(this.masterGain);
      this.masterGain.connect(this.ctx.destination);
      this._applyVolumes();

      this._startWindBed();
      this._startDarkDrone();
    }

    setVolumes({ masterVolume, ambientVolume, sfxVolume }) {
      if (masterVolume !== undefined) this.volumes.master = masterVolume;
      if (ambientVolume !== undefined) this.volumes.ambient = ambientVolume;
      if (sfxVolume !== undefined) this.volumes.sfx = sfxVolume;
      this._applyVolumes();
    }

    _applyVolumes() {
      if (!this.ctx) return;
      const now = this.ctx.currentTime;
      this.masterGain.gain.setTargetAtTime(this.volumes.master, now, 0.05);
      this.ambientGain.gain.setTargetAtTime(this.volumes.ambient, now, 0.08);
      this.sfxGain.gain.setTargetAtTime(this.volumes.sfx, now, 0.05);
    }

    setBellState(tolled) {
      this.bellTolled = Boolean(tolled);
    }

    _startWindBed() {
      if (!this.ctx || this.windNode) return;
      const len = this.ctx.sampleRate * 3;
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      let last = 0;
      for (let i = 0; i < len; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.02 * white) / 1.02;
        data[i] = last * 2.4;
      }

      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      src.loop = true;

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 320;
      filter.Q.value = 1.6;

      const gain = this.ctx.createGain();
      gain.gain.value = 0.06;

      src.connect(filter).connect(gain).connect(this.ambientGain);
      src.start();
      this.windNode = { src, filter, gain };
    }

    _startDarkDrone() {
      if (this.droneInterval) return;
      const playNote = () => {
        if (!this.ctx || this.ctx.state !== 'running') return;
        const base = this.bellTolled ? 55.0 : 65.41; // A1 (colder) vs C2
        const ratios = [1, 1.189, 1.498, 0.891];
        const freq = base * ratios[this.stepCount++ % ratios.length];
        this._tone(freq, 7.2, 0.05, 'sine', this.ambientGain, 0);
        this._tone(freq * 1.5, 5.4, 0.022, 'triangle', this.ambientGain, 0.8);
      };
      playNote();
      this.droneInterval = setInterval(playNote, 6200);
    }

    _tone(hz, duration, vol, type, dest, offset = 0) {
      if (!this.ctx) return;
      const t0 = this.ctx.currentTime + offset;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(hz, t0);
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(vol, t0 + Math.min(0.4, duration * 0.14));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + duration);
      osc.connect(g).connect(dest);
      osc.start(t0);
      osc.stop(t0 + duration + 0.05);
    }

    playFootstep(isStone = true) {
      if (!this.ctx) return;
      const t0 = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = isStone ? 'triangle' : 'sine';
      const base = isStone ? 140 : 95;
      osc.frequency.setValueAtTime(base + Math.random() * 28, t0);
      osc.frequency.exponentialRampToValueAtTime(42, t0 + 0.06);
      g.gain.setValueAtTime(0.055, t0);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.07);
      osc.connect(g).connect(this.sfxGain);
      osc.start(t0);
      osc.stop(t0 + 0.08);
    }

    playPaper() {
      if (!this.ctx) return;
      this._tone(520, 0.09, 0.03, 'triangle', this.sfxGain, 0);
      this._tone(680, 0.08, 0.02, 'sine', this.sfxGain, 0.03);
    }

    playUiClick() {
      if (!this.ctx) return;
      this._tone(240, 0.07, 0.04, 'triangle', this.sfxGain, 0);
    }

    playLockFail() {
      if (!this.ctx) return;
      this._tone(130, 0.18, 0.09, 'sawtooth', this.sfxGain, 0);
      this._tone(98, 0.22, 0.07, 'sawtooth', this.sfxGain, 0.09);
    }

    playLockSuccess() {
      if (!this.ctx) return;
      this._tone(330, 0.25, 0.07, 'triangle', this.sfxGain, 0);
      this._tone(440, 0.45, 0.06, 'sine', this.sfxGain, 0.12);
    }

    playBellToll() {
      this.ensureStarted();
      if (!this.ctx) return;
      // Deep underground bronze bell with minor-third inharmonic overtones
      const partials = [
        [110.0, 5.8, 0.26, 'sine'],
        [55.0, 6.2, 0.20, 'sine'],
        [130.8, 4.6, 0.14, 'triangle'],
        [220.0, 3.8, 0.10, 'sine'],
        [311.1, 2.9, 0.07, 'sine'],
        [466.2, 2.1, 0.04, 'sine']
      ];
      for (const [hz, dur, vol, type] of partials) {
        this._tone(hz, dur, vol, type, this.sfxGain, 0);
      }
    }
  }

  window.AshenAudio = new AshenAudio();
})();
