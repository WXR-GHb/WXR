// src/systems/Physics.js
// 坦克移动 + 分轴 AABB vs tilemap 碰撞解算（贴墙滑动）

import { TILE, TILE_PROP } from '../data/config.js';
import { aabb } from '../utils/math.js';

// 给定像素盒，返回覆盖的 tile 范围
function tileRange(box) {
  return {
    x0: Math.floor(box.x / TILE),
    x1: Math.floor((box.x + box.w - 1) / TILE),
    y0: Math.floor(box.y / TILE),
    y1: Math.floor((box.y + box.h - 1) / TILE),
  };
}

// 盒与 tilemap 是否碰撞（不可通行）
export function boxHitsTiles(box, tiles) {
  const { x0, x1, y0, y1 } = tileRange(box);
  for (let gy = y0; gy <= y1; gy++) {
    if (gy < 0 || gy >= tiles.length) continue;
    const row = tiles[gy];
    for (let gx = x0; gx <= x1; gx++) {
      if (gx < 0 || gx >= row.length) continue;
      const t = row[gx];
      if (!t) continue;
      if (!TILE_PROP[t.type]?.walkable) return { gx, gy };
    }
  }
  return null;
}

// 坦克-坦克碰撞盒
function boxHitsTanks(box, self, tanks) {
  for (const o of tanks) {
    if (o === self || !o.alive || o.respawnT > 0) continue;
    if (aabb(box, o.box())) return o;
  }
  return null;
}

// 分轴移动：x 轴
function moveAxisX(tank, dx, tiles, tanks) {
  if (dx === 0) return;
  tank.x += dx;
  let hit = boxHitsTiles(tank.box(), tiles);
  if (hit) {
    // 对齐到 tile 边界
    if (dx > 0) tank.x = hit.gx * TILE - tank.w;
    else tank.x = (hit.gx + 1) * TILE;
    // 二次校验（可能因多格仍碰）
    let guard = 0;
    while ((hit = boxHitsTiles(tank.box(), tiles)) && guard++ < 3) {
      if (dx > 0) tank.x = hit.gx * TILE - tank.w;
      else tank.x = (hit.gx + 1) * TILE;
    }
  }
  // 坦克-坦克推开（同方向贴边）
  const tk = boxHitsTanks(tank.box(), tank, tanks);
  if (tk) {
    if (dx > 0) tank.x = tk.x - tank.w;
    else tank.x = tk.x + tk.w;
  }
}

function moveAxisY(tank, dy, tiles, tanks) {
  if (dy === 0) return;
  tank.y += dy;
  let hit = boxHitsTiles(tank.box(), tiles);
  if (hit) {
    if (dy > 0) tank.y = hit.gy * TILE - tank.h;
    else tank.y = (hit.gy + 1) * TILE;
    let guard = 0;
    while ((hit = boxHitsTiles(tank.box(), tiles)) && guard++ < 3) {
      if (dy > 0) tank.y = hit.gy * TILE - tank.h;
      else tank.y = (hit.gy + 1) * TILE;
    }
  }
  const tk = boxHitsTanks(tank.box(), tank, tanks);
  if (tk) {
    if (dy > 0) tank.y = tk.y - tank.h;
    else tank.y = tk.y + tk.h;
  }
}

// 主入口：按方向移动坦克
export function moveTank(tank, dir, dt, tiles, tanks) {
  const v = tank.speed * dt;
  const map = { U: [0, -v], D: [0, v], L: [-v, 0], R: [v, 0] }[dir];
  if (!map) return;
  // 分轴：横纵不会同时，但保留解耦
  if (map[0] !== 0) moveAxisX(tank, map[0], tiles, tanks);
  if (map[1] !== 0) moveAxisY(tank, map[1], tiles, tanks);
}
