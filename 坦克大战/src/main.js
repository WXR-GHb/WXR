// src/main.js
// 入口：创建 GameApp 并启动

import { GameApp } from './app/GameApp.js';
import { VIEW_W, VIEW_H } from './data/config.js';

const canvas = document.getElementById('game');
// 逻辑分辨率固定，CSS 缩放自适应
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const app = new GameApp(canvas);
window.__app = app; // 调试用

// 自适应缩放：保持比例，按窗口大小缩放 canvas 显示尺寸
function resize() {
  const wrap = document.getElementById('stage');
  if (!wrap) return;
  const aw = wrap.clientWidth, ah = wrap.clientHeight;
  const scale = Math.min(aw / VIEW_W, ah / VIEW_H);
  canvas.style.width = `${VIEW_W * scale}px`;
  canvas.style.height = `${VIEW_H * scale}px`;
}
window.addEventListener('resize', resize);
window.addEventListener('load', () => { resize(); app.start(); });

// 首次用户交互后恢复 AudioContext
const resume = () => { app.audio.resume(); window.removeEventListener('pointerdown', resume); window.removeEventListener('keydown', resume); };
window.addEventListener('pointerdown', resume);
window.addEventListener('keydown', resume);

resize();
