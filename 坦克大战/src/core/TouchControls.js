// src/core/TouchControls.js
// 移动端虚拟按键：与键盘共用 Input 的同一套按键状态集合。
// 仅触屏设备显示；按游戏状态自动显隐；Pointer Events 多指独立 + 捕获。
// 按住的键由 Input._touchActive 跟踪，隐藏层时由 Input.releaseAllTouch() 统一释放，防卡键。

export class TouchControls {
  constructor(app) {
    this.app = app;
    this.input = app.input;
    this.root = document.getElementById('touch');
    if (!this.root) return;

    // 触屏检测：给 body 加标记类，CSS 据此显隐 #touch
    const isTouch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    if (isTouch) document.body.classList.add('touch-enabled');

    this._bind();
  }

  // 按游戏状态显隐：仅游戏中显示，暂停/菜单/结果时隐藏不挡 modal 按钮
  sync(state) {
    if (!this.root) return;
    const show = state === 'playing';
    this.root.classList.toggle('hidden', !show);
    if (!show) this._releaseAll();
  }

  // 隐藏层时按钮收不到 pointerup，交由 Input 统一释放所有触屏按住的键
  _releaseAll() {
    this.input.releaseAllTouch();
    this.root.querySelectorAll('.tbtn.held').forEach(b => b.classList.remove('held'));
  }

  _bind() {
    const onDown = (e) => {
      e.preventDefault();
      const btn = e.currentTarget;
      btn.classList.add('held');
      // 捕获指针：手指滑出按钮仍能收到抬起事件，避免卡键
      try { btn.setPointerCapture(e.pointerId); } catch (_) {}
      const code = btn.dataset.key;
      if (code) this.input.touchDown(code);
      else if (btn.dataset.act === 'pause') this.app.togglePause();
      else if (btn.dataset.act === 'exit') this.app._showMenu();
    };
    const onUp = (e) => {
      const btn = e.currentTarget;
      btn.classList.remove('held');
      try { btn.releasePointerCapture(e.pointerId); } catch (_) {}
      const code = btn.dataset.key;
      if (code) this.input.touchUp(code);
    };

    this.root.querySelectorAll('.tbtn').forEach(btn => {
      btn.addEventListener('pointerdown', onDown);
      btn.addEventListener('pointerup', onUp);
      btn.addEventListener('pointercancel', onUp);
      btn.addEventListener('lostpointercapture', onUp);
    });
  }
}
