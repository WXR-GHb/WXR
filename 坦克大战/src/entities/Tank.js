// src/entities/Tank.js
// 坦克实体：被动数据 + 渲染。移动/射击由外部调用方法。

import { Entity } from './Entity.js';
import { TANK_TYPES } from '../data/tanks.js';
import { COLORS, DIR_VEC, WEAPON, TILE } from '../data/config.js';
import { TEAM_COLOR } from '../data/config.js';
import { drawTank } from '../core/AssetFactory.js';

export class Tank extends Entity {
  constructor(cls, team, x, y, isPlayer = false) {
    const t = TANK_TYPES[cls];
    super(x, y, 20, 20);
    this.type = 'tank';
    this.cls = cls;
    this.team = team;
    this.isPlayer = isPlayer;

    this.maxHp = t.hp; this.hp = t.hp;
    this.baseSpeed = isPlayer ? t.speed : t.speed * 0.55;
    this.fireCD = isPlayer ? t.fireCD : t.fireCD * 4.0;
    this.bulletSpeed = t.bulletSpeed;
    this.bulletDamage = t.bulletDamage;
    this.doubleShot = !!t.doubleShot;
    this.explosive = !!t.explosive;

    this.dir = 'U';
    this.weapon = WEAPON.NORMAL;
    this.weaponLevel = 1; // 星升级
    this.weaponTimer = 0; // 临时武器剩余秒
    this.cooldown = 0;
    this.invuln = 0;       // 受击无敌秒
    this.shield = 0;       // 道具护盾秒
    this.respawnT = 0;     // 复活倒计时（>0 表示待复活）
    this.hurtFlash = 0;
    this.frame = 0;       // 履带动画
    this.moveDir = null;  // 当前移动方向 'U'/'D'/'L'/'R'/null
    this.aiState = 'PATROL';
    this.aiTimer = 0;
    this.aiPath = null;
    this.kills = 0;
    this.score = 0;
    this.frozen = 0;      // 冻结秒
  }

  get speed() { return this.frozen > 0 ? 0 : this.baseSpeed; }

  setDir(d) { this.dir = d; }

  // 尝试开火，返回是否成功（外部据发射子弹）
  canShoot() {
    return this.alive && this.respawnT <= 0 && this.cooldown <= 0 && this.frozen <= 0;
  }
  afterShoot() { this.cooldown = this.fireCD; }

  takeDamage(dmg, srcTeam) {
    if (this.invuln > 0 || this.shield > 0 || this.respawnT > 0) return false;
    if (srcTeam === this.team && srcTeam != null) return false; // 同队不伤（宽松：仅 team 相同且非空）
    this.hp -= dmg;
    this.invuln = 0.5;
    this.hurtFlash = 0.2;
    if (this.hp <= 0) { this.hp = 0; return true; } // 返回是否致命
    return false;
  }

  die() { this.hp = 0; this.alive = false; }

  respawn(x, y) {
    this.x = x; this.y = y; this.prevX = x; this.prevY = y;
    this.hp = this.maxHp;
    this.alive = true;
    this.invuln = 2;
    this.shield = 0;
    this.cooldown = 0;
    this.weapon = WEAPON.NORMAL; this.weaponLevel = 1; this.weaponTimer = 0;
    this.dir = this.isPlayer ? 'U' : 'D';
    this.respawnT = 0;
    this.frozen = 0;
  }

  update(dt) {
    this.prevX = this.x; this.prevY = this.y;
    if (this.cooldown > 0) this.cooldown -= dt;
    if (this.invuln > 0) this.invuln -= dt;
    if (this.shield > 0) this.shield -= dt;
    if (this.frozen > 0) this.frozen -= dt;
    if (this.hurtFlash > 0) this.hurtFlash -= dt;
    if (this.weaponTimer > 0) {
      this.weaponTimer -= dt;
      if (this.weaponTimer <= 0) { this.weapon = WEAPON.NORMAL; this.weaponLevel = 1; }
    }
    if (this.respawnT > 0) this.respawnT -= dt;
    if (this.moveDir) this.frame++;
  }

  render(ctx, alpha) {
    if (this.respawnT > 0) return; // 待复活不画
    const ix = this.prevX + (this.x - this.prevX) * alpha;
    const iy = this.prevY + (this.y - this.prevY) * alpha;
    const color = TEAM_COLOR[this.team] || '#fff';
    // 受伤闪烁：周期性跳帧
    if (this.invuln > 0 && Math.floor(this.invuln * 20) % 2 === 0) return;
    drawTank(ctx, ix + this.w / 2, iy + this.h / 2, this.w, this.dir, color, this.frame,
      { shield: this.shield > 0, hurt: this.hurtFlash > 0 });
  }
}
