// src/entities/Particle.js
// 粒子与特效：火花、烟雾、爆炸圈

import { Entity } from './Entity.js';
import { COLORS } from '../data/config.js';
import { drawExplosion } from '../core/AssetFactory.js';

export class Particle extends Entity {
  constructor(x, y, opts = {}) {
    super(x - (opts.size || 2), y - (opts.size || 2), (opts.size || 2) * 2, (opts.size || 2) * 2);
    this.type = 'particle';
    this.kind = opts.kind || 'spark'; // spark | smoke | explosion | ring | text
    this.vx = opts.vx ?? 0;
    this.vy = opts.vy ?? 0;
    this.life = opts.life ?? 0.5;
    this.maxLife = this.life;
    this.color = opts.color || COLORS.amber;
    this.size = opts.size ?? 2;
    this.r = opts.r ?? 16;            // 爆炸初始半径
    this.text = opts.text ?? '';
    this.gravity = opts.gravity ?? 0;
    this.drag = opts.drag ?? 0.92;
  }

  update(dt) {
    this.prevX = this.x; this.prevY = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.vy += this.gravity * dt;
    this.vx *= Math.pow(this.drag, dt * 60);
    this.vy *= Math.pow(this.drag, dt * 60);
    this.life -= dt;
    if (this.life <= 0) this.destroy();
  }

  render(ctx, _alpha) {
    const t = this.life / this.maxLife;
    ctx.save();
    ctx.globalAlpha = Math.max(0, t);
    if (this.kind === 'explosion') {
      drawExplosion(ctx, this.cx, this.cy, this.r, this.life, this.maxLife);
    } else if (this.kind === 'ring') {
      const rad = this.r * (1 - t);
      ctx.strokeStyle = this.color; ctx.lineWidth = 2;
      ctx.shadowColor = this.color; ctx.shadowBlur = 10;
      ctx.beginPath(); ctx.arc(this.cx, this.cy, rad, 0, Math.PI * 2); ctx.stroke();
    } else if (this.kind === 'text') {
      ctx.fillStyle = this.color;
      ctx.font = 'bold 14px monospace';
      ctx.textAlign = 'center';
      ctx.shadowColor = this.color; ctx.shadowBlur = 8;
      ctx.fillText(this.text, this.cx, this.cy);
    } else {
      ctx.shadowColor = this.color; ctx.shadowBlur = 6;
      ctx.fillStyle = this.color;
      ctx.beginPath(); ctx.arc(this.cx, this.cy, this.size * t, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }
}
