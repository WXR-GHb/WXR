// src/core/Input.js
// 键盘输入队列。逻辑帧统一消费，避免渲染帧抢断。

export const KEYMAP = {
  // 玩家1
  P1: { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', fire: 'Space' },
  // 玩家2
  P2: { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', fire: 'Enter' },
};

export class Input {
  constructor() {
    this._down = new Set();     // 当前按住
    this._pressed = new Set();  // 本帧按下（边沿）, 消费后清
    this._released = new Set();
    this._touchActive = new Set(); // 触屏按住的键（隐藏时统一释放用，防卡键）
    this._listeners = [];
    this.paused = false;
    this.bind();
  }

  bind() {
    this._onKey = (e, type) => {
      // 阻止方向键/空格滚屏
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
      if (type === 'down' && !this._down.has(e.code)) this._pressed.add(e.code);
      if (type === 'down') this._down.add(e.code);
      if (type === 'up') { this._down.delete(e.code); this._released.add(e.code); }
    };
    this._kd = (e) => this._onKey(e, 'down');
    this._ku = (e) => this._onKey(e, 'up');
    window.addEventListener('keydown', this._kd);
    window.addEventListener('keyup', this._ku);
  }

  // 逻辑帧末调用，清边沿状态
  endFrame() { this._pressed.clear(); this._released.clear(); }

  // 触屏/虚拟按钮注入（与键盘共用同一状态集，逻辑镜像 _onKey 的 down/up）
  touchDown(code) {
    if (!this._down.has(code)) this._pressed.add(code); // 边沿
    this._down.add(code);
    this._touchActive.add(code);
  }
  touchUp(code) {
    this._down.delete(code);
    this._released.add(code);
    this._touchActive.delete(code);
  }
  // 隐藏触屏层时统一释放所有触屏按住的键（按钮收不到 pointerup，避免卡键）
  releaseAllTouch() {
    for (const code of this._touchActive) {
      this._down.delete(code);
      this._released.add(code);
    }
    this._touchActive.clear();
  }

  isDown(code) { return this._down.has(code); }

  // 玩家方向输入 -> {x,y} 归一化
  moveVec(player = 'P1') {
    const m = KEYMAP[player];
    let x = 0, y = 0;
    if (this.isDown(m.left)) x -= 1;
    if (this.isDown(m.right)) x += 1;
    if (this.isDown(m.up)) y -= 1;
    if (this.isDown(m.down)) y += 1;
    // 4 方向优先（取消对角）
    if (x && y) { x = 0; }
    return { x, y };
  }

  isFiring(player = 'P1') {
    const m = KEYMAP[player];
    return this.isDown(m.fire);
  }

  wasPressed(code) { return this._pressed.has(code); }
  anyPressed(...codes) { return codes.some(c => this._pressed.has(c)); }

  destroy() {
    window.removeEventListener('keydown', this._kd);
    window.removeEventListener('keyup', this._ku);
  }
}
