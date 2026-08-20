// src/systems/Collision.js
// TileMap（tile 状态维护）+ 子弹碰撞解算

import { TILE, TILE_TYPE, TILE_PROP, WEAPON, COLS, ROWS } from '../data/config.js';
import { aabb, segAABB } from '../utils/math.js';
import { spawnSparks } from './ParticleSystem.js';
import { explodeAt } from './WeaponSystem.js';

// tiles[gy][gx] = { type, hp } | null
export class TileMap {
  constructor() {
    this.cols = COLS;
    this.rows = ROWS;
    this.tiles = Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
    this.basePos = null; // 基地格坐标 {gx,gy}
    this.baseHp = 3;
  }

  loadGrid(grid2d) {
    for (let y = 0; y < ROWS; y++) {
      const row = grid2d[y] || [];
      for (let x = 0; x < COLS; x++) {
        const ch = row[x] || '.';
        const type = TILE_TYPE[ch] || 'empty';
        if (type === 'empty') { this.tiles[y][x] = null; continue; }
        const prop = TILE_PROP[type];
        this.tiles[y][x] = { type, hp: prop.hp ?? 1 };
        if (type === 'base') { this.basePos = { gx: x, gy: y }; this.baseHp = prop.hp; }
      }
    }
  }

  // 临时把基地外墙变钢墙（铲道具）
  steelBase(on) {
    if (!this.basePos) return;
    const { gx, gy } = this.basePos;
    for (let dy = -1; dy <= 1; dy++)
      for (let dx = -1; dx <= 1; dx++) {
        if (dx === 0 && dy === 0) continue;
        const x = gx + dx, y = gy + dy;
        if (y < 0 || y >= ROWS || x < 0 || x >= COLS) continue;
        const t = this.tiles[y][x];
        if (on) {
          if (!t || t.type === 'brick') this.tiles[y][x] = { type: 'steel', hp: 1 };
        } else {
          if (t && t.type === 'steel') this.tiles[y][x] = { type: 'brick', hp: 4 };
        }
      }
  }

  tileAt(gx, gy) { return (this.tiles[gy] && this.tiles[gy][gx]) || null; }
  isWalkable(gx, gy) {
    const t = this.tileAt(gx, gy);
    return !t || TILE_PROP[t.type].walkable;
  }
  isBulletBlock(gx, gy) {
    const t = this.tileAt(gx, gy);
    return t && TILE_PROP[t.type].blockBullet;
  }

  // 子弹命中 tile：处理破坏/反弹/穿透。返回子弹是否应消失
  hitTile(bullet, gx, gy) {
    const t = this.tileAt(gx, gy);
    if (!t) return false;
    if (!TILE_PROP[t.type].blockBullet) return false; // 草/水/冰 不拦弹
    // 钢墙：穿甲弹可破一次
    if (t.type === 'steel') {
      if (bullet.weapon === WEAPON.PIERCE && bullet.pierce > 0) {
        bullet.pierce--; this.tiles[gy][gx] = null; return false;
      }
      return true; // 拦截
    }
    // 基地
    if (t.type === 'base') {
      this.baseHp = Math.max(0, this.baseHp - 1);
      if (this.baseHp <= 0) this.tiles[gy][gx] = null;
      return true;
    }
    // 砖墙/草丛：破坏
    if (TILE_PROP[t.type].destructible) {
      t.hp -= 1;
      if (t.hp <= 0) this.tiles[gy][gx] = null;
      return true;
    }
    return true;
  }

  // 寻路用：true=阻塞
  blockedForPath(gx, gy) { return !this.isWalkable(gx, gy); }
}

// 子弹 vs tile：用 DDA 沿子弹本帧位移扫格子
function bulletTileHits(bullet, map, world) {
  const x0 = bullet.prevX + bullet.w / 2, y0 = bullet.prevY + bullet.h / 2;
  const x1 = bullet.x + bullet.w / 2, y1 = bullet.y + bullet.h / 2;
  const dx = x1 - x0, dy = y1 - y0;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / (TILE / 2)));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const px = x0 + dx * t, py = y0 + dy * t;
    const gx = Math.floor(px / TILE), gy = Math.floor(py / TILE);
    if (map.isBulletBlock(gx, gy) || map.tileAt(gx, gy)?.type === 'base') {
      // 命中该格
      const consumed = map.hitTile(bullet, gx, gy);
      spawnSparks(world.particles, px, py, '#ffd070', 3);
      // 反弹（迷宫模式 bounces>0）
      if (bullet.bounces > 0 && consumed) {
        const fromX = Math.floor(x0 / TILE), fromY = Math.floor(y0 / TILE);
        let nx = 0, ny = 0;
        if (fromX !== gx) nx = 1;
        if (fromY !== gy) ny = 1;
        bullet.bounce(nx, ny);
        return { hit: true, bounced: true };
      }
      if (consumed) return { hit: true, bounced: false };
    }
  }
  return { hit: false, bounced: false };
}

// 主：解算所有子弹碰撞
export function resolveBullets(world) {
  const { bullets, tanks, map } = world;
  for (const b of bullets) {
    if (!b.alive) continue;
    // 出界
    if (b.x < 0 || b.y < 0 || b.x > COLS * TILE || b.y > ROWS * TILE) {
      if (b.explosive) explodeAt(world, b.cx, b.cy, b.radius, b.team, b.damage);
      b.destroy(); continue;
    }
    // 子弹-墙
    const r = bulletTileHits(b, map, world);
    if (r.hit && !r.bounced) {
      if (b.explosive) explodeAt(world, b.cx, b.cy, b.radius, b.team, b.damage);
      b.destroy(); continue;
    }
    if (r.hit && r.bounced) {
      // 反弹后本次不立即再判坦克（位置已变），下帧处理
      continue;
    }
    // 子弹-坦克
    for (const tk of tanks) {
      if (!tk.alive || tk.respawnT > 0) continue;
      if (tk.id === b.ownerId) continue;
      if (b.team === tk.team && b.team != null) continue; // 同队不伤
      if (aabb(b.box(), tk.box())) {
        if (b.explosive) {
          explodeAt(world, b.cx, b.cy, b.radius, b.team, b.damage);
        } else {
          const lethal = tk.takeDamage(b.damage, b.team);
          spawnSparks(world.particles, b.cx, b.cy, '#fff', 6);
          world.audio?.hit();
          if (lethal) world.onTankKilled?.(tk, b);
        }
        b.destroy();
        break;
      }
    }
  }
  // 清理死亡子弹
  for (let i = bullets.length - 1; i >= 0; i--) if (!bullets[i].alive) bullets.splice(i, 1);
}
