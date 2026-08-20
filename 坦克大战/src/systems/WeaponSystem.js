// src/systems/WeaponSystem.js
// 武器发射逻辑：根据武器类型生成子弹

import { Bullet } from '../entities/Bullet.js';
import { DIR_VEC, WEAPON, TILE } from '../data/config.js';
import { spawnMuzzle, spawnExplosion } from './ParticleSystem.js';

const OFFSET = 14; // 炮口偏移

export function fire(tank, world) {
  if (!tank.canShoot()) return false;
  // 同屏子弹上限
  const mine = world.bullets.filter(b => b.ownerId === tank.id && b.alive).length;
  const maxOnScreen = tank.doubleShot ? 2 : 3;
  if (mine >= maxOnScreen) return false;
  tank.afterShoot();

  const dir = DIR_VEC[tank.dir] || DIR_VEC.U;
  const muzzleX = tank.cx + dir.x * OFFSET;
  const muzzleY = tank.cy + dir.y * OFFSET;

  const w = tank.weapon;
  const speed = tank.bulletSpeed;
  const dmg = tank.bulletDamage + (tank.weaponLevel - 1);

  const make = (vx, vy, opts = {}) => new Bullet(tank.id, tank.team, muzzleX, muzzleY, tank.dir, w, {
    vx, vy, damage: opts.damage ?? dmg, life: opts.life ?? 2.5,
    bounces: opts.bounces ?? 0, pierce: opts.pierce ?? 0,
    explosive: opts.explosive ?? tank.explosive,
    burn: opts.burn ?? false, radius: opts.radius ?? 6,
  });

  switch (w) {
    case WEAPON.NORMAL:
      world.bullets.push(make(dir.x * speed, dir.y * speed));
      break;
    case WEAPON.PIERCE:
      world.bullets.push(make(dir.x * speed, dir.y * speed, { pierce: 1 }));
      break;
    case WEAPON.SHOTGUN: {
      // 三发扇形
      for (const a of [-0.25, 0, 0.25]) {
        const cs = Math.cos(a), sn = Math.sin(a);
        const vx = dir.x * cs * speed - dir.y * sn * speed;
        const vy = dir.x * sn * speed + dir.y * cs * speed;
        world.bullets.push(make(vx, vy, { life: 1.2 }));
      }
      break;
    }
    case WEAPON.LASER: {
      // 慢速粗弹
      world.bullets.push(make(dir.x * speed * 1.6, dir.y * speed * 1.6, { damage: 3, life: 1.0, radius: 8 }));
      break;
    }
    case WEAPON.MISSILE: {
      world.bullets.push(make(dir.x * speed * 0.7, dir.y * speed * 0.7, { explosive: true, radius: 12, damage: 2 }));
      break;
    }
    case WEAPON.BURN: {
      world.bullets.push(make(dir.x * speed, dir.y * speed, { burn: true, life: 1.6 }));
      break;
    }
    default:
      world.bullets.push(make(dir.x * speed, dir.y * speed));
  }

  // 双管齐射
  if (tank.doubleShot && w === WEAPON.NORMAL) {
    const off = 6;
    const bx = -dir.y * off, by = dir.x * off;
    const b = make(dir.x * speed, dir.y * speed);
    b.x += bx; b.y += by;
    world.bullets.push(b);
  }

  spawnMuzzle(world.particles, muzzleX, muzzleY, tank.dir);
  world.audio?.shoot();
  return true;
}

// 导弹追踪：每帧微调速度朝向最近敌人
export function guideMissiles(world) {
  const { bullets, tanks } = world;
  for (const b of bullets) {
    if (b.weapon !== WEAPON.MISSILE || !b.alive) continue;
    // 找最近异队坦克
    let best = null, bd = Infinity;
    for (const tk of tanks) {
      if (!tk.alive || tk.respawnT > 0) continue;
      if (tk.team === b.team) continue;
      const d = (tk.cx - b.cx) ** 2 + (tk.cy - b.cy) ** 2;
      if (d < bd) { bd = d; best = tk; }
    }
    if (!best) continue;
    const sp = Math.hypot(b.vx, b.vy);
    const tx = best.cx - b.cx, ty = best.cy - b.cy;
    const tl = Math.hypot(tx, ty) || 1;
    const desiredVx = (tx / tl) * sp, desiredVy = (ty / tl) * sp;
    // 平滑转向
    b.vx = b.vx * 0.9 + desiredVx * 0.1;
    b.vy = b.vy * 0.9 + desiredVy * 0.1;
  }
}

// 爆炸弹命中后产生范围伤害
export function explodeAt(world, x, y, r, team, dmg = 2) {
  const { tanks } = world;
  for (const tk of tanks) {
    if (!tk.alive || tk.respawnT > 0) continue;
    if (tk.team === team && team != null) continue;
    const d = Math.hypot(tk.cx - x, tk.cy - y);
    if (d <= r) {
      const lethal = tk.takeDamage(dmg, team);
      if (lethal) world.onTankKilled?.(tk, { team, x, y });
    }
  }
  spawnExplosion(world.particles, x, y, r, '#ffb400');
  world.shake?.(6);
  world.audio?.explode();
}
