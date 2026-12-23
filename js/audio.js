/* Гайки, шеф! — синтезированные звуки без внешних файлов */
(function (global) {
  'use strict';

  const SFX = {
    ctx: null,
    master: null,
    enabled: true,
    supported: true,

    init: function () {
      if (this.ctx) return;
      const AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) { this.supported = false; return; }
      try {
        this.ctx = new AC();
        this.master = this.ctx.createGain();
        this.master.gain.value = this.enabled ? 0.32 : 0;
        this.master.connect(this.ctx.destination);
      } catch (e) {
        this.supported = false;
      }
    },

    unlock: function () {
      this.init();
      if (!this.ctx) return;
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(function () {});
      }
    },

    setEnabled: function (on) {
      this.enabled = !!on;
      if (this.master) {
        this.master.gain.setTargetAtTime(this.enabled ? 0.32 : 0, this.ctx.currentTime, 0.02);
      }
    },

    tone: function (o) {
      if (!this.ctx || !this.enabled) return;
      const ctx = this.ctx;
      const t0 = ctx.currentTime + (o.delay || 0);
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = o.type || 'sine';
      osc.frequency.setValueAtTime(o.freq, t0);
      if (o.endFreq) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.endFreq), t0 + (o.dur || 0.1));
      const peak = Math.max(0.0002, o.gain || 0.06);
      const dur = o.dur || 0.1;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(peak, t0 + Math.min(0.015, dur * 0.2));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g).connect(this.master);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },

    noise: function (o) {
      if (!this.ctx || !this.enabled) return;
      const ctx = this.ctx;
      const dur = o.dur || 0.1;
      const t0 = ctx.currentTime + (o.delay || 0);
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const filter = ctx.createBiquadFilter();
      filter.type = o.filter || 'bandpass';
      filter.frequency.value = o.freq || 900;
      filter.Q.value = o.q || 1.2;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(Math.max(0.0002, o.gain || 0.05), t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(filter).connect(g).connect(this.master);
      src.start(t0);
      src.stop(t0 + dur + 0.01);
    },

    play: function (name, opts) {
      if (!this.supported) return;
      this.unlock();
      if (!this.ctx || !this.enabled) return;
      opts = opts || {};
      switch (name) {
        case 'ui':
          this.tone({ freq: 560, dur: 0.045, type: 'square', gain: 0.025 });
          break;
        case 'pick':
          this.tone({ freq: 620, endFreq: 840, dur: 0.06, type: 'triangle', gain: 0.06 });
          break;
        case 'drop':
          this.tone({ freq: 230, endFreq: 150, dur: 0.09, type: 'sine', gain: 0.09 });
          this.noise({ dur: 0.035, gain: 0.03, freq: 500 });
          break;
        case 'bad':
          this.tone({ freq: 150, endFreq: 95, dur: 0.16, type: 'sawtooth', gain: 0.045 });
          break;
        case 'ship': {
          const combo = Math.min(4, opts.combo || 1);
          const base = 500 + combo * 45;
          this.tone({ freq: base, dur: 0.1, type: 'triangle', gain: 0.065 });
          this.tone({ freq: base * 1.26, dur: 0.1, type: 'triangle', gain: 0.06, delay: 0.06 });
          this.tone({ freq: base * 1.5, dur: 0.16, type: 'triangle', gain: 0.06, delay: 0.12 });
          this.noise({ dur: 0.22, gain: 0.025, freq: 1800, q: 0.7, delay: 0.02 });
          break;
        }
        case 'combo':
          this.tone({ freq: 880, dur: 0.08, type: 'square', gain: 0.035 });
          this.tone({ freq: 1174, dur: 0.12, type: 'square', gain: 0.03, delay: 0.07 });
          break;
        case 'coin':
          this.tone({ freq: 1046, dur: 0.055, type: 'square', gain: 0.03 });
          this.tone({ freq: 1568, dur: 0.09, type: 'square', gain: 0.025, delay: 0.05 });
          break;
        case 'hint':
          this.tone({ freq: 700, dur: 0.07, type: 'sine', gain: 0.05 });
          this.tone({ freq: 980, dur: 0.12, type: 'sine', gain: 0.045, delay: 0.07 });
          break;
        case 'undo':
          this.tone({ freq: 420, endFreq: 280, dur: 0.12, type: 'triangle', gain: 0.06 });
          break;
        case 'extra':
          this.tone({ freq: 300, endFreq: 560, dur: 0.16, type: 'triangle', gain: 0.07 });
          this.noise({ dur: 0.12, gain: 0.03, freq: 1200 });
          break;
        case 'star':
          this.tone({ freq: 880, dur: 0.12, type: 'triangle', gain: 0.05 });
          this.tone({ freq: 1320, dur: 0.2, type: 'triangle', gain: 0.045, delay: 0.09 });
          break;
        case 'win': {
          const notes = [523, 659, 784, 1046, 1318];
          for (let i = 0; i < notes.length; i++) {
            this.tone({ freq: notes[i], dur: 0.24, type: 'triangle', gain: 0.06, delay: i * 0.11 });
          }
          this.noise({ dur: 0.4, gain: 0.02, freq: 2400, q: 0.6, delay: 0.05 });
          break;
        }
        case 'fail':
          this.tone({ freq: 330, endFreq: 220, dur: 0.2, type: 'sawtooth', gain: 0.04 });
          this.tone({ freq: 247, endFreq: 165, dur: 0.35, type: 'sawtooth', gain: 0.04, delay: 0.16 });
          break;
        default:
          this.tone({ freq: 600, dur: 0.05, type: 'sine', gain: 0.04 });
      }
    }
  };

  global.GSSfx = SFX;
})(typeof window !== 'undefined' ? window : globalThis);
