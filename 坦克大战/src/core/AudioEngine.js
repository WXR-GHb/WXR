// src/core/AudioEngine.js
// Web Audio 程序化合成音效，无外部资源。

export class AudioEngine {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.settings = { volume: 0.6, muted: false };
    this._bgTimer = 0;
    this._bgOn = false;
  }

  _ensure() {
    if (this.ctx) return;
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    this.ctx = new AC();
    this.master = this.ctx.createGain();
    this.master.gain.value = this.settings.muted ? 0 : this.settings.volume;
    this.master.connect(this.ctx.destination);
  }

  resume() {
    this._ensure();
    if (this.ctx && this.ctx.state === 'suspended') this.ctx.resume();
  }

  setVolume(v) { this.settings.volume = v; if (this.master) this.master.gain.value = this.settings.muted ? 0 : v; }
  setMuted(m) { this.settings.muted = m; if (this.master) this.master.gain.value = m ? 0 : this.settings.volume; }

  // 通用：oscillator + 噪声 + 衰减
  _tone({ freq = 440, type = 'square', dur = 0.1, vol = 0.3, slideTo = null, noise = 0 }) {
    this._ensure();
    if (!this.ctx || this.settings.muted) return;
    const t = this.ctx.currentTime;
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    g.connect(this.master);

    if (noise > 0) {
      const buf = this.ctx.createBuffer(1, this.ctx.sampleRate * dur, this.ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * noise;
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const ng = this.ctx.createGain();
      ng.gain.setValueAtTime(vol * noise, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      src.connect(ng); ng.connect(this.master);
      src.start(t); src.stop(t + dur);
    }

    const osc = this.ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    osc.connect(g);
    osc.start(t); osc.stop(t + dur);
  }

  shoot() { this._tone({ freq: 880, type: 'square', dur: 0.08, vol: 0.18, slideTo: 220, noise: 0.2 }); }
  hit()   { this._tone({ freq: 300, type: 'square', dur: 0.05, vol: 0.2, noise: 0.3 }); }
  explode(){
    this._tone({ freq: 120, type: 'sawtooth', dur: 0.4, vol: 0.35, slideTo: 40, noise: 0.6 });
  }
  pickup(){ this._tone({ freq: 660, type: 'triangle', dur: 0.12, vol: 0.25, slideTo: 1320 }); }
  powerup(){ this._tone({ freq: 440, type: 'sawtooth', dur: 0.3, vol: 0.25, slideTo: 880 }); }
  boss(){ this._tone({ freq: 80, type: 'sawtooth', dur: 0.8, vol: 0.4, slideTo: 50, noise: 0.3 }); }
  uiClick(){ this._tone({ freq: 520, type: 'square', dur: 0.04, vol: 0.12 }); }
  warn(){ this._tone({ freq: 220, type: 'square', dur: 0.2, vol: 0.2, slideTo: 110 }); }

  // 简易背景循环（低保真 bass + 节拍）
  startBg() {
    this._ensure();
    if (!this.ctx || this._bgOn) return;
    this._bgOn = true;
    const step = 0.5;
    const seq = [55, 0, 55, 0, 73, 0, 55, 82];
    let i = 0;
    const tick = () => {
      if (!this._bgOn) return;
      const f = seq[i % seq.length];
      if (f > 0) this._tone({ freq: f, type: 'triangle', dur: step * 0.9, vol: 0.06 });
      i++;
      this._bgTimer = setTimeout(tick, step * 1000);
    };
    tick();
  }
  stopBg() { this._bgOn = false; clearTimeout(this._bgTimer); }
}
