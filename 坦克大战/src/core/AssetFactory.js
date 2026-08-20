// src/core/AssetFactory.js
// 程序化矢量绘制：坦克/墙/道具/子弹/基地。所有图形 Canvas 矢量，无外部资源。

import { TILE, COLORS } from '../data/config.js';

// 通用霓虹描边填充
function neon(ctx, x, y, w, h, fill, glow = COLORS.cyan, blur = 8) {
  ctx.save();
  ctx.shadowColor = glow;
  ctx.shadowBlur = blur;
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
}

// ---- 坦克 ----
// size: 坦克像素尺寸（建议 28），dir: U/D/L/R，color: 主体色
export function drawTank(ctx, cx, cy, size, dir, color, frame = 0, opts = {}) {
  const s = size, h = s / 2;
  const x = cx - h, y = cy - h;
  ctx.save();
  ctx.translate(cx, cy);
  // 朝向旋转
  const rot = { U: 0, R: Math.PI / 2, D: Math.PI, L: -Math.PI / 2 }[dir] || 0;
  ctx.rotate(rot);
  ctx.translate(-h, -h);

  // 履带（两侧深色条）
  ctx.fillStyle = 'rgba(10,20,40,0.95)';
  ctx.fillRect(0, 0, s * 0.18, s);
  ctx.fillRect(s * 0.82, 0, s * 0.18, s);
  // 履带纹
  ctx.fillStyle = color;
  const off = (frame % 2) * 2;
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(s * 0.02, i * s / 4 + off, s * 0.14, 2);
    ctx.fillRect(s * 0.84, i * s / 4 + off, s * 0.14, 2);
  }

  // 车身主体（带辉光）
  ctx.shadowColor = color; ctx.shadowBlur = 12;
  ctx.fillStyle = 'rgba(8,16,40,0.95)';
  ctx.fillRect(s * 0.18, s * 0.1, s * 0.64, s * 0.8);
  ctx.shadowBlur = 0;
  // 装甲板
  ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.strokeRect(s * 0.2, s * 0.12, s * 0.6, s * 0.76);
  // 中央核心
  ctx.fillStyle = color;
  ctx.fillRect(s * 0.38, s * 0.38, s * 0.24, s * 0.24);
  ctx.fillStyle = '#fff';
  ctx.fillRect(s * 0.44, s * 0.44, s * 0.12, s * 0.12);

  // 炮管（朝上）
  ctx.fillStyle = color;
  ctx.shadowColor = color; ctx.shadowBlur = 10;
  ctx.fillRect(s * 0.44, -1, s * 0.12, s * 0.5);
  ctx.shadowBlur = 0;

  // 护盾
  if (opts.shield) {
    ctx.strokeStyle = COLORS.cyan; ctx.lineWidth = 2;
    ctx.shadowColor = COLORS.cyan; ctx.shadowBlur = 14;
    ctx.beginPath();
    ctx.arc(h, h, s * 0.62, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
  }
  // 受伤闪烁
  if (opts.hurt) {
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.fillRect(0, 0, s, s);
  }
  ctx.restore();
}

// ---- 墙体 ----
export function drawBrick(ctx, gx, gy, hp) {
  const x = gx * TILE, y = gy * TILE;
  // 砖墙随 hp(0~4) 变残破
  ctx.fillStyle = '#7a4a2a';
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = '#a86a3a';
  // 砖纹
  for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
    if ((r + c) % 2) ctx.fillRect(x + c * TILE / 2 + 1, y + r * TILE / 2 + 1, TILE / 2 - 2, TILE / 2 - 2);
  }
  // 霓虹边
  ctx.strokeStyle = COLORS.amber; ctx.lineWidth = 0.8;
  ctx.shadowColor = COLORS.amber; ctx.shadowBlur = 4;
  ctx.strokeRect(x + 0.5, y + 0.5, TILE - 1, TILE - 1);
  ctx.shadowBlur = 0;
  // 地砖水印文字"翁星瑞"
  ctx.save();
  ctx.font = 'bold 4px "Microsoft YaHei", "SimSun", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = hp >= 3 ? 0.45 : 0.2;
  ctx.fillStyle = '#ffe0a0';
  ctx.shadowColor = COLORS.amber; ctx.shadowBlur = 2;
  ctx.fillText('翁星瑞', x + TILE / 2, y + TILE / 2);
  ctx.shadowBlur = 0;
  ctx.restore();
  // 破损
  if (hp < 4) {
    ctx.fillStyle = 'rgba(5,6,15,0.85)';
    const ratio = (4 - hp) / 4;
    ctx.fillRect(x, y, TILE * ratio, TILE * ratio);
    ctx.fillRect(x + TILE - TILE * ratio, y + TILE - TILE * ratio, TILE * ratio, TILE * ratio);
  }
}

export function drawSteel(ctx, gx, gy) {
  const x = gx * TILE, y = gy * TILE;
  ctx.fillStyle = '#3a4a6a';
  ctx.fillRect(x, y, TILE, TILE);
  ctx.strokeStyle = COLORS.cyan; ctx.lineWidth = 1;
  ctx.shadowColor = COLORS.cyan; ctx.shadowBlur = 6;
  ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
  ctx.shadowBlur = 0;
  // 高光
  ctx.fillStyle = 'rgba(0,229,255,0.25)';
  ctx.fillRect(x + 2, y + 2, 4, 4);
  // 地砖水印文字"翁星瑞"
  ctx.save();
  ctx.font = 'bold 4px "Microsoft YaHei", "SimSun", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.globalAlpha = 0.35;
  ctx.fillStyle = '#a0e0ff';
  ctx.shadowColor = COLORS.cyan; ctx.shadowBlur = 2;
  ctx.fillText('翁星瑞', x + TILE / 2, y + TILE / 2);
  ctx.shadowBlur = 0;
  ctx.restore();
}

export function drawBush(ctx, gx, gy) {
  const x = gx * TILE, y = gy * TILE;
  ctx.fillStyle = 'rgba(57,255,20,0.18)';
  ctx.fillRect(x, y, TILE, TILE);
  ctx.fillStyle = 'rgba(57,255,20,0.5)';
  for (let i = 0; i < 5; i++) {
    ctx.beginPath();
    ctx.arc(x + Math.random() * TILE, y + Math.random() * TILE, 2 + Math.random() * 2, 0, Math.PI * 2);
    ctx.fill();
  }
}

export function drawWater(ctx, gx, gy, t) {
  const x = gx * TILE, y = gy * TILE;
  ctx.fillStyle = '#0a3a5a';
  ctx.fillRect(x, y, TILE, TILE);
  ctx.strokeStyle = 'rgba(0,229,255,0.4)'; ctx.lineWidth = 0.8;
  const o = Math.sin(t * 3 + gx * 0.5) * 1.5;
  ctx.beginPath();
  ctx.moveTo(x, y + TILE / 2 + o); ctx.lineTo(x + TILE, y + TILE / 2 + o);
  ctx.stroke();
}

export function drawIce(ctx, gx, gy) {
  const x = gx * TILE, y = gy * TILE;
  ctx.fillStyle = 'rgba(120,200,255,0.12)';
  ctx.fillRect(x, y, TILE, TILE);
  ctx.strokeStyle = 'rgba(120,200,255,0.3)'; ctx.lineWidth = 0.6;
  ctx.strokeRect(x + 1, y + 1, TILE - 2, TILE - 2);
}

export function drawBase(ctx, gx, gy, hp) {
  const x = gx * TILE, y = gy * TILE;
  // 鹰巢/科技核心
  ctx.fillStyle = '#1a0a1a'; ctx.fillRect(x, y, TILE, TILE);
  const col = hp > 1 ? COLORS.cyan : COLORS.magenta;
  ctx.strokeStyle = col; ctx.lineWidth = 1.5;
  ctx.shadowColor = col; ctx.shadowBlur = 8;
  ctx.strokeRect(x + 1.5, y + 1.5, TILE - 3, TILE - 3);
  ctx.fillStyle = col;
  ctx.fillRect(x + TILE / 2 - 2, y + TILE / 2 - 2, 4, 4);
  ctx.shadowBlur = 0;
  if (hp <= 0) {
    ctx.fillStyle = 'rgba(60,20,20,0.9)'; ctx.fillRect(x, y, TILE, TILE);
  }
}

// ---- 子弹 ----
export function drawBullet(ctx, x, y, color, size = 4) {
  ctx.save();
  ctx.shadowColor = color; ctx.shadowBlur = 10;
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, size, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  ctx.arc(x, y, size * 0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// ---- 道具 ----
export function drawItem(ctx, cx, cy, size, label, color) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = color; ctx.shadowBlur = 14;
  // 菱形外框
  ctx.fillStyle = 'rgba(8,16,40,0.9)';
  ctx.strokeStyle = color; ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, -size); ctx.lineTo(size, 0); ctx.lineTo(0, size); ctx.lineTo(-size, 0); ctx.closePath();
  ctx.fill(); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px monospace`;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(label, 0, 1);
  ctx.restore();
}

// ---- 爆炸 ----
export function drawExplosion(ctx, cx, cy, r, life, maxLife) {
  const t = 1 - life / maxLife;
  const rad = r * (0.4 + t * 1.2);
  ctx.save();
  ctx.globalAlpha = life / maxLife;
  ctx.shadowColor = COLORS.amber; ctx.shadowBlur = 24;
  // 外圈
  ctx.fillStyle = COLORS.amber;
  ctx.beginPath(); ctx.arc(cx, cy, rad * 0.7, 0, Math.PI * 2); ctx.fill();
  // 内核
  ctx.fillStyle = '#fff';
  ctx.beginPath(); ctx.arc(cx, cy, rad * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
