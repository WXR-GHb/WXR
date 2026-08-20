// src/systems/Renderer.js
// 层序渲染 + 辉光 + 屏幕震动 + 静态层缓存 + 扫描线

import { TILE, COLS, ROWS, COLORS, VIEW_W, VIEW_H } from '../data/config.js';
import { TEAM_COLOR } from '../data/config.js';
import {
  drawBrick, drawSteel, drawBush, drawWater, drawIce, drawBase, drawTank, drawBullet, drawItem,
} from '../core/AssetFactory.js';

export class Renderer {
  constructor(ctx) {
    this.ctx = ctx;
    this.staticLayer = null;   // 离屏缓存（钢墙/网格背景）
    this.staticDirty = true;
    this.shakeT = 0;
    this.shakeMag = 0;
    this.time = 0;
    this.scanPhase = 0;
  }

  setShake(mag = 6, t = 0.25) { this.shakeMag = Math.max(this.shakeMag, mag); this.shakeT = Math.max(this.shakeT, t); }

  markDirty() { this.staticDirty = true; }

  // 渲染静态层到离屏 canvas（网格 + 钢墙 + 冰面 + 水印文字）
  _buildStatic(world) {
    if (!this.staticLayer) {
      this.staticLayer = document.createElement('canvas');
      this.staticLayer.width = VIEW_W; this.staticLayer.height = VIEW_H;
    }
    const c = this.staticLayer.getContext('2d');
    c.clearRect(0, 0, VIEW_W, VIEW_H);
    // 网格背景
    c.fillStyle = COLORS.bgDeep;
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    c.fillStyle = COLORS.bgGrid;
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    // 径向光晕
    const grad = c.createRadialGradient(VIEW_W / 2, VIEW_H / 2, 50, VIEW_W / 2, VIEW_H / 2, VIEW_W / 2);
    grad.addColorStop(0, 'rgba(0,229,255,0.06)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = grad;
    c.fillRect(0, 0, VIEW_W, VIEW_H);
    // 网格线
    c.strokeStyle = COLORS.gridLine; c.lineWidth = 1;
    for (let x = 0; x <= COLS; x += 2) {
      c.beginPath(); c.moveTo(x * TILE + 0.5, 0); c.lineTo(x * TILE + 0.5, VIEW_H); c.stroke();
    }
    for (let y = 0; y <= ROWS; y += 2) {
      c.beginPath(); c.moveTo(0, y * TILE + 0.5); c.lineTo(VIEW_W, y * TILE + 0.5); c.stroke();
    }
    // 地图中央水印文字"翁星瑞"
    c.save();
    c.font = 'bold 28px "Microsoft YaHei", "SimSun", sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.globalAlpha = 0.12;
    c.fillStyle = '#00e5ff';
    c.shadowColor = '#00e5ff'; c.shadowBlur = 8;
    c.fillText('翁星瑞', VIEW_W / 2, VIEW_H / 2);
    c.shadowBlur = 0;
    c.restore();
    // 静态 tile：钢墙、冰
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const t = world.map.tiles[y][x];
        if (!t) continue;
        if (t.type === 'steel') drawSteel(c, x, y);
        else if (t.type === 'ice') drawIce(c, x, y);
      }
    }
    this.staticDirty = false;
  }

  render(world, alpha) {
    const ctx = this.ctx;
    this.time += 1 / 60;
    if (this.staticDirty) this._buildStatic(world);

    // 屏幕震动
    let sx = 0, sy = 0;
    if (this.shakeT > 0) {
      this.shakeT -= 1 / 60;
      const m = this.shakeMag * (this.shakeT > 0 ? 1 : 0);
      sx = (Math.random() * 2 - 1) * m;
      sy = (Math.random() * 2 - 1) * m;
      if (this.shakeT <= 0) this.shakeMag = 0;
    }

    ctx.save();
    ctx.translate(sx, sy);

    // 1. 静态背景层
    ctx.drawImage(this.staticLayer, 0, 0);

    // 2. 动态地形：砖墙/草丛/水/基地
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const t = world.map.tiles[y][x];
        if (!t) continue;
        switch (t.type) {
          case 'brick': drawBrick(ctx, x, y, t.hp); break;
          case 'bush': drawBush(ctx, x, y); break;
          case 'water': drawWater(ctx, x, y, this.time); break;
          case 'base': drawBase(ctx, x, y, world.map.baseHp); break;
        }
      }
    }

    // 3. 道具
    for (const it of world.items) it.render(ctx, alpha);

    // 4. 坦克
    for (const tk of world.tanks) tk.render(ctx, alpha);

    // 5. 子弹
    for (const b of world.bullets) b.render(ctx, alpha);

    // 6. 粒子（爆炸在上）
    for (const p of world.particles) p.render(ctx, alpha);

    // 7. 草丛遮罩（覆盖坦克，制造隐身感）—— 已在3绘制，这里二次叠加更暗
    ctx.save();
    ctx.globalCompositeOperation = 'source-atop';
    ctx.restore();

    ctx.restore();

    // 8. 全屏扫描线（不随震动）
    this.scanPhase = (this.scanPhase + 0.5) % VIEW_H;
    ctx.save();
    ctx.globalAlpha = 0.5;
    ctx.fillStyle = 'rgba(0,229,255,0.04)';
    for (let y = (this.scanPhase | 0) % 4; y < VIEW_H; y += 4) {
      ctx.fillRect(0, y, VIEW_W, 1);
    }
    ctx.globalAlpha = 1;
    // 边缘暗角
    const vg = ctx.createRadialGradient(VIEW_W / 2, VIEW_H / 2, VIEW_H / 3, VIEW_W / 2, VIEW_H / 2, VIEW_W / 1.2);
    vg.addColorStop(0, 'rgba(0,0,0,0)');
    vg.addColorStop(1, 'rgba(0,0,0,0.6)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.restore();
  }
}
