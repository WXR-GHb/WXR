// src/systems/AISystem.js
// AI 状态机：PATROL/ENGAGE/DODGE/HUNT/DEAD + BFS 寻路 + 避弹

import { DIR_VEC, TILE, COLS, ROWS } from '../data/config.js';
import { ENEMY_AI } from '../data/tanks.js';
import { PathCache, bfs } from '../utils/pathfind.js';
import { pick } from '../utils/math.js';
import { fire } from './WeaponSystem.js';

const REACT = { light: 0.4, medium: 0.5, heavy: 0.6, striker: 0.3, artillery: 0.55 };

export function updateAI(tank, world, dt) {
  if (!tank.alive || tank.isPlayer || tank.respawnT > 0 || tank.frozen > 0) return;
  const skill = ENEMY_AI[tank.cls] || { aiSkill: 0.4, aggression: 0.5, dodge: 0.3 };

  tank.aiTimer -= dt;
  if (tank._forceRandom > 0) tank._forceRandom -= dt;

  // 找最近敌人（玩家或异队）
  let target = null, bd = Infinity;
  for (const t of world.tanks) {
    if (!t.alive || t.respawnT > 0) continue;
    if (t.team === tank.team) continue;
    const d = (t.cx - tank.cx) ** 2 + (t.cy - tank.cy) ** 2;
    if (d < bd) { bd = d; target = t; }
  }

  // 避弹：检测来袭子弹
  const threat = findIncomingBullet(tank, world.bullets);

  // 状态切换
  if (threat && Math.random() < skill.dodge) {
    tank.aiState = 'DODGE';
    tank.aiTimer = 0.4;
  } else if (target && bd < 360 * 360 && hasLineOfSight(tank, target, world.map)) {
    tank.aiState = 'ENGAGE';
  } else if (target) {
    tank.aiState = 'HUNT';
  } else {
    tank.aiState = 'PATROL';
  }

  // 执行
  switch (tank.aiState) {
    case 'DODGE': {
      // 朝威胁垂直方向闪避
      if (!tank.aiPathDodge) {
        const perp = threat ? { x: -threat.vy, y: threat.vx } : { x: 1, y: 0 };
        const ddx = perp.x >= 0 ? 1 : -1, ddy = perp.y >= 0 ? 1 : -1;
        const dir = Math.abs(perp.x) > Math.abs(perp.y)
          ? (ddx > 0 ? 'R' : 'L')
          : (ddy > 0 ? 'D' : 'U');
        tank.moveDir = dir; tank.setDir(dir);
        tank._dodgeDir = dir;
        tank.aiPathDodge = true;
      }
      break;
    }
    default: {
      tank.aiPathDodge = false;
    }
  }

  if (tank.aiState !== 'DODGE') {
    // 朝目标寻路
    if (target && tank._forceRandom <= 0) {
      const sx = Math.floor(tank.cx / TILE), sy = Math.floor(tank.cy / TILE);
      const tx = Math.floor(target.cx / TILE), ty = Math.floor(target.cy / TILE);
      if (tank.aiTimer <= 0 || !tank.aiPath) {
        tank._pc = tank._pc || new PathCache();
        tank.aiPath = tank._pc.get(sx, sy, tx, ty, (gx, gy) => world.map.blockedForPath(gx, gy));
        tank.aiTimer = 0.6;
      }
      if (tank.aiPath && tank.aiPath.length > 1) {
        const next = tank.aiPath[1];
        const cxg = Math.floor(tank.cx / TILE), cyg = Math.floor(tank.cy / TILE);
        // 决定朝向
        let dir = tank.dir;
        if (next.x > cxg) dir = 'R';
        else if (next.x < cxg) dir = 'L';
        else if (next.y > cyg) dir = 'D';
        else if (next.y < cyg) dir = 'U';
        tank.moveDir = dir;
        tank.setDir(dir);
        // 到达下一格中心则 pop
        const ncx = next.x * TILE + TILE / 2, ncy = next.y * TILE + TILE / 2;
        if (Math.abs(tank.cx - ncx) < 4 && Math.abs(tank.cy - ncy) < 4) {
          tank.aiPath.shift();
        }
      } else if (tank.aiTimer <= 0 || !tank.moveDir) {
        // 回退：寻路失败（无路径/已在同格）时也必须移动，否则坦克永久卡死
        // 朝目标所在轴逼近，撞墙则贴墙滑动，定期重试寻路
        const dx = target.cx - tank.cx, dy = target.cy - tank.cy;
        let dir;
        if (Math.random() < 0.35) {
          // 35% 概率选随机方向（避免在死胡同卡死）
          dir = pick(['U', 'D', 'L', 'R']);
        } else if (Math.abs(dx) >= Math.abs(dy)) {
          dir = dx >= 0 ? 'R' : 'L';
        } else {
          dir = dy >= 0 ? 'D' : 'U';
        }
        tank.moveDir = dir;
        tank.setDir(dir);
        tank.aiTimer = 0.5;
      }
    } else {
      // PATROL 随机
      if (tank.aiTimer <= 0) {
        tank.moveDir = pick(['U', 'D', 'L', 'R']);
        tank.setDir(tank.moveDir);
        tank.aiTimer = rand(0.8, 2);
      }
    }
  }

  // 射击决策：朝向且无遮挡则概率开火
  if (target && Math.random() < skill.aggression * 0.5) {
    const facing = DIR_VEC[tank.dir];
    // 目标是否大致在前方扇形
    const dx = target.cx - tank.cx, dy = target.cy - tank.cy;
    const aligned = (Math.abs(facing.x) > 0 && Math.sign(facing.x) === Math.sign(dx) && Math.abs(dy) < 24)
                 || (Math.abs(facing.y) > 0 && Math.sign(facing.y) === Math.sign(dy) && Math.abs(dx) < 24);
    if (aligned && hasLineOfSight(tank, target, world.map)) {
      // 加抖动避免过准
      if (Math.random() < skill.aiSkill) fire(tank, world);
    }
  }

  // 偶尔拾道具（朝最近道具）
  if (Math.random() < 0.01 && world.items.length) {
    let it = null, id = Infinity;
    for (const i of world.items) {
      const d = (i.cx - tank.cx) ** 2 + (i.cy - tank.cy) ** 2;
      if (d < id) { id = d; it = i; }
    }
    if (it) {
      // 重设寻路目标
      tank.aiTimer = 0;
      tank._targetOverride = { x: it.cx, y: it.cy };
    }
  }
}

function rand(a, b) { return a + Math.random() * (b - a); }

// 视线：DDA 检测中间是否被阻挡子弹的地形
function hasLineOfSight(a, b, map) {
  const steps = 24;
  for (let i = 1; i < steps; i++) {
    const t = i / steps;
    const px = a.cx + (b.cx - a.cx) * t;
    const py = a.cy + (b.cy - a.cy) * t;
    const gx = Math.floor(px / TILE), gy = Math.floor(py / TILE);
    if (map.isBulletBlock(gx, gy)) return false;
  }
  return true;
}

// 检测朝坦克飞来的子弹
function findIncomingBullet(tank, bullets) {
  for (const b of bullets) {
    if (b.team === tank.team) continue;
    // 子弹到坦克的向量
    const rx = tank.cx - b.cx, ry = tank.cy - b.cy;
    const rl = Math.hypot(rx, ry) || 1;
    // 子弹速度方向
    const vl = Math.hypot(b.vx, b.vy) || 1;
    const dot = (rx * b.vx + ry * b.vy) / (rl * vl); // 朝向坦克的程度
    if (dot > 0.9 && rl < 200) {
      return { vx: b.vx, vy: b.vy, rl };
    }
  }
  return null;
}
