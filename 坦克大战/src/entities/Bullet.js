// src/entities/Bullet.js
// 子弹实体

import { Entity } from './Entity.js';
import { COLORS, WEAPON } from '../data/config.js';
import { drawBullet } from '../core/AssetFactory.js';

const W_COLOR = {
  [WEAPON.NORMAL]:  COLORS.cyan,
  [WEAPON.PIERCE]:  COLORS.amber,
  [WEAPON.SHOTGUN]: COLORS.green,
  [WEAPON.LASER]:   COLORS.magenta,
  [WEAPON.MISSILE]: COLORS.violet,
  [WEAPON.BURN]:    COLORS.red,
};

export class Bullet extends Entity {
  constructor(ownerId, team, x, y, dir, weapon, opts = {}) {
    super(x - 3, y - 3, 6, 6);
    this.type = 'bullet';
    this.ownerId = ownerId;
    this.team = team;
    this.weapon = weapon;
    const sp = opts.speed;
    this.vx = opts.vx ?? 0;
    this.vy = opts.vy ?? 0;
    this.damage = opts.damage ?? 1;
    this.bounces = opts.bounces ?? 0;
    this.pierce = opts.pierce ?? 0;
    this.life = opts.life ?? 2.5;
    this.maxLife = this.life;
    this.explosive = !!opts.explosive;
    this.burn = !!opts.burn;
    this.radius = opts.radius ?? 6;
    this.trail = [];
    this.dir = dir;
  }

  update(dt) {
    this.prevX = this.x; this.prevY = this.y;
    this.x += this.vx * dt;
    this.y += this.vy * dt;
    this.life -= dt;
    this.trail.push({ x: this.cx, y: this.cy });
    if (this.trail.length > 8) this.trail.shift();
    if (this.life <= 0) this.destroy();
  }

  // 反弹（碰墙时由系统调用）
  bounce(nx, ny) {
    if (nx) this.vx = -this.vx;
    if (ny) this.vy = -this.vy;
    this.bounces--;
  }

  render(ctx, alpha) {
    const color = W_COLOR[this.weapon] || COLORS.cyan;
    // 拖尾
    ctx.save();
    for (let i = 0; i < this.trail.length; i++) {
      const p = this.trail[i];
      const a = (i / this.trail.length) * 0.5;
      ctx.globalAlpha = a;
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(p.x, p.y, 2, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    const ix = this.prevX + (this.x - this.prevX) * alpha;
    const iy = this.prevY + (this.y - this.prevY) * alpha;
    drawBullet(ctx, ix + this.w / 2, iy + this.h / 2, color, this.weapon === WEAPON.LASER ? 5 : 3);
  }
}
