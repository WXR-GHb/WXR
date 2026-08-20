// src/core/GameLoop.js
// 固定 60Hz 逻辑步长 + 渲染插值

export class GameLoop {
  constructor(update, render) {
    this.update = update; // (dt in seconds, fixed 1/60)
    this.render = render; // (alpha 0..1)
    this._running = false;
    this._last = 0;
    this._acc = 0;
    this._step = 1000 / 60;
    this._raf = 0;
  }

  start() {
    if (this._running) return;
    this._running = true;
    this._last = performance.now();
    this._acc = 0;
    const tick = (now) => {
      if (!this._running) return;
      this._acc += now - this._last;
      this._last = now;
      if (this._acc > 200) this._acc = 200; // 防切后台暴涨
      let steps = 0;
      while (this._acc >= this._step && steps < 5) {
        this.update(this._step / 1000);
        this._acc -= this._step;
        steps++;
      }
      this.render(steps === 5 ? 0 : this._acc / this._step);
      this._raf = requestAnimationFrame(tick);
    };
    this._raf = requestAnimationFrame(tick);
  }

  stop() {
    this._running = false;
    cancelAnimationFrame(this._raf);
  }
}
