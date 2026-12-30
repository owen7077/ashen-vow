(function () {
  'use strict';

  class AshenAudio {
    constructor() {
      this.ctx = null;
      this.masterGain = null;
      this.ambientGain = null;
      this.sfxGain = null;
      this.layers = {};
      this.steps = [];
      this.room = null;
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

      for (const name of ['abbey', 'choir', 'fire', 'step1', 'step2', 'step3']) {
        this._loadSample(name);
      }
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

    _loadSample(name) {
      // XHR supports packaged file:// assets in the sandboxed renderer.
      const request = new XMLHttpRequest();
      request.open('GET', 'assets/' + name + '.ogg');
      request.responseType = 'arraybuffer';
      request.onload = async () => {
        try {
          const buffer = await this.ctx.decodeAudioData(request.response);
          if (name.startsWith('step')) {
            this.steps.push(buffer);
            return;
          }
          const source = this.ctx.createBufferSource();
          source.buffer = buffer;
          source.loop = true;
          const gain = this.ctx.createGain();
          gain.gain.value = 0;
          source.connect(gain).connect(this.ambientGain);
          source.start();
          this.layers[name] = gain;
          this.setScene(this.room, this.bellTolled);
        } catch (error) {
          console.warn('Không đọc được âm thanh', name, error);
        }
      };
      request.onerror = () => console.warn('Thiếu âm thanh', name);
      request.send();
    }

    setScene(room, bell) {
      this.room = room;
      this.bellTolled = bell;
      const cold = bell || room === 'CHAPEL' || room === 'ROOM_IV';
      const levels = {
        abbey: cold ? 0.12 : 0.82,
        choir: cold ? 0.78 : room === 'LIBRARY' ? 0.35 : 0,
        fire: room === 'NAVE' && !bell ? 0.85 : 0
      };
      for (const [name, gain] of Object.entries(this.layers)) {
        gain.gain.setTargetAtTime(room ? levels[name] : 0, this.ctx.currentTime, 0.45);
      }
    }

    setBellState(bell) {
      this.setScene(this.room, bell);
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
      if (!this.steps.length) return;
      const source = this.ctx.createBufferSource();
      source.buffer = this.steps[this.stepCount++ % this.steps.length];
      source.playbackRate.value = (isStone ? 1 : 0.8) + Math.random() * 0.08;
      source.connect(this.sfxGain);
      source.start();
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
