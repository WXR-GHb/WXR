// src/modes/ModeBase.js
// 模式基类：维护 world、通用游戏循环、道具效果、击杀计分、复活队列、结束判定钩子

import { TileMap } from '../systems/Collision.js';
import { Tank } from '../entities/Tank.js';
import { Item } from '../entities/Item.js';
import { moveTank } from '../systems/Physics.js';
import { resolveBullets } from '../systems/Collision.js';
import { fire, guideMissiles } from '../systems/WeaponSystem.js';
import { updateAI } from '../systems/AISystem.js';
import { spawnExplosion, spawnFloatText } from '../systems/ParticleSystem.js';
import {
  CONFIG, TILE, COLS, ROWS, WEAPON,
} from '../data/config.js';
import { ITEM_TYPES } from '../data/items.js';
import { ITEM_WEIGHTS } from '../data/items.js';
import { weightedPick, pick, aabb } from '../utils/math.js';

const WEAPON_POOL = [WEAPON.SHOTGUN, WEAPON.LASER, WEAPON.MISSILE, WEAPON.BURN, WEAPON.PIERCE];

export class ModeBase {
  constructor(ctx, input, audio, renderer, settings = {}) {
    this.ctx = ctx;
    this.input = input;
    this.audio = audio;
    this.renderer = renderer;
    this.settings = settings;

    this.map = new TileMap();
    this.tanks = [];
    this.bullets = [];
    this.items = [];
    this.particles = [];
    this.respawnQueue = []; // { tank, t, spawn }
    this.timers = {};       // shovelTimer / freezeTimer 等

    this.world = {
      map: this.map,
      tanks: this.tanks,
      bullets: this.bullets,
      items: this.items,
      particles: this.particles,
      audio: this.audio,
      onTankKilled: (t, src) => this.onTankKilled(t, src),
      shake: (m, t) => this.renderer.setShake(m, t),
    };

    this.ended = false;
    this.result = null;
    this.elapsed = 0;
    this.lives = 3;       // 玩家命数
    this.modeName = 'base';
  }

  // 子类重写：加载地图、生成坦克
  enter(opts = {}) { this.opts = opts; this._enter(opts); }
  _enter(_opts) {}

  // 玩家输入：返回 moveDir 或 null
  handlePlayerInput(tank, dt) {
    if (!tank || !tank.alive || tank.respawnT > 0) return;
    const slot = tank.playerSlot || 'P1';
    const mv = this.input.moveVec(slot);
    let dir = null;
    if (mv.x > 0) dir = 'R';
    else if (mv.x < 0) dir = 'L';
    else if (mv.y < 0) dir = 'U';
    else if (mv.y > 0) dir = 'D';
    tank.moveDir = dir;
    if (dir) { tank.setDir(dir); moveTank(tank, dir, dt, this.map.tiles, this.tanks); }
    if (this.input.isFiring(slot)) this.firePlayer(tank);
  }

  // 玩家开火（可被子类重写，如迷宫模式的反弹弹）
  firePlayer(tank) { fire(tank, this.world); }

  // 主更新
  update(dt) {
    if (this.ended) return;
    this.elapsed += dt;

    // 全局计时器
    if (this.timers.shovel > 0) {
      this.timers.shovel -= dt;
      if (this.timers.shovel <= 0) this.map.steelBase(false);
    }

    // 玩家输入
    for (const t of this.tanks) {
      if (t.isPlayer) this.handlePlayerInput(t, dt);
    }

    // AI
    for (const t of this.tanks) updateAI(t, this.world, dt);
    // 应用 AI 移动（updateAI 仅设 moveDir，此处实际移动敌方坦克；玩家已在 handlePlayerInput 移动）
    for (const t of this.tanks) {
      if (!t.isPlayer && t.alive && t.respawnT <= 0 && t.moveDir) {
        const ox = t.x, oy = t.y;
        moveTank(t, t.moveDir, dt, this.map.tiles, this.tanks);
        // 卡墙检测：位置没变则强制 AI 重新选方向
        if (t.x === ox && t.y === oy) {
          t._stuckT = (t._stuckT || 0) + dt;
          if (t._stuckT > 0.2) {
            t._stuckT = 0;
            // 强制用随机方向，设置标志让 AI 不再使用路径
            t._forceRandom = 0.8;  // 0.8 秒内 AI 忽略路径
            t.aiPath = null;
            t.aiTimer = 1.0;
            t.moveDir = pick(['U', 'D', 'L', 'R']);
            t.setDir(t.moveDir);
          }
        } else {
          t._stuckT = 0;
        }
      }
    }

    // 实体时间衰减
    for (const t of this.tanks) t.update(dt);

    // 子弹
    guideMissiles(this.world);
    for (const b of this.bullets) b.update(dt);
    resolveBullets(this.world);

    // 道具
    for (const it of this.items) it.update(dt);
    this._pickupItems();

    // 粒子
    for (const p of this.particles) p.update(dt);
    if (this.particles.length > 300) this.particles.splice(0, this.particles.length - 300);
    for (let i = this.particles.length - 1; i >= 0; i--) if (!this.particles[i].alive) this.particles.splice(i, 1);

    // 死亡坦克处理
    this._cleanupTanks();
    // 复活队列
    this._processRespawn(dt);

    // 模式特定
    this._tick(dt);

    // 结束判定
    if (!this.ended) this._checkEnd();
  }

  render(alpha) { this.renderer.render(this.world, alpha); }

  // ---- 钩子 ----
  _tick(_dt) {}
  _checkEnd() {}

  // ---- 道具拾取 ----
  _pickupItems() {
    for (let i = this.items.length - 1; i >= 0; i--) {
      const it = this.items[i];
      if (!it.alive) { this.items.splice(i, 1); continue; }
      for (const t of this.tanks) {
        if (!t.alive || t.respawnT > 0) continue;
        if (aabb(it.box(), t.box())) {
          this.applyItem(t, it.kind);
          spawnFloatText(this.particles, it.cx, it.cy, ITEM_TYPES[it.kind].label, ITEM_TYPES[it.kind].color);
          this.audio.pickup();
          this.items.splice(i, 1);
          break;
        }
      }
    }
  }

  applyItem(tank, kind) {
    const def = ITEM_TYPES[kind];
    switch (def.effect) {
      case 'upgrade': tank.weaponLevel = Math.min(3, tank.weaponLevel + 1); break;
      case 'shield': tank.shield = def.duration; break;
      case 'freeze':
        for (const t of this.tanks) if (t.team !== tank.team) t.frozen = def.duration;
        break;
      case 'steelBase':
        this.map.steelBase(true); this.timers.shovel = def.duration; break;
      case 'extraLife': if (tank.isPlayer) this.lives++; break;
      case 'clearEnemies':
        for (const t of this.tanks) {
          if (t.team !== tank.team && t.alive && t.respawnT <= 0) {
            spawnExplosion(this.particles, t.cx, t.cy, 20);
            this.onTankKilled(t, { team: tank.team });
          }
        }
        break;
      case 'swapWeapon':
        tank.weapon = pick(WEAPON_POOL); tank.weaponTimer = def.duration; break;
      case 'heal': tank.hp = tank.maxHp; break;
    }
  }

  // ---- 击杀处理 ----
  onTankKilled(tank, src) {
    spawnExplosion(this.particles, tank.cx, tank.cy, tank.cls === 'heavy' ? 24 : 16,
      tank.team === 0 ? '#00e5ff' : '#ff2e88');
    this.audio.explode();
    this.renderer.setShake(6, 0.25);

    // 计分
    if (src && src.team != null && src.team !== tank.team) {
      const killer = this.tanks.find(t => t.team === src.team && t.isPlayer) || src;
      if (killer) { killer.kills = (killer.kills || 0) + 1; killer.score = (killer.score || 0) + this._killScore(tank); }
      if (tank.isPlayer === false) this.score = (this.score || 0) + this._killScore(tank);
    }

    tank.die();
    this._onKill(tank, src);
  }

  _killScore(tank) {
    return { light: 100, medium: 150, heavy: 200, striker: 180, artillery: 220 }[tank.cls] || 100;
  }

  _onKill(tank, src) {
    // 掉落道具
    if (Math.random() < CONFIG.item.dropRate) {
      const kind = weightedPick(ITEM_WEIGHTS);
      this.items.push(new Item(kind, tank.cx, tank.cy));
    }
    // 默认：玩家死亡直接结束（除非子类处理复活）
    if (tank.isPlayer) {
      this.lives--;
      if (this.lives <= 0) this._end(false, 'PLAYER_DOWN');
      else this._scheduleRespawn(tank);
    }
  }

  _scheduleRespawn(tank, delay = CONFIG.respawn / 1000, spawn = null) {
    if (!spawn) spawn = this._respawnPoint(tank);
    tank.respawnT = delay;
    this.respawnQueue.push({ tank, t: delay, spawn });
  }

  _respawnPoint(tank) {
    return this.opts?.playerSpawn || { x: COLS / 2 * TILE, y: (ROWS - 4) * TILE };
  }

  _processRespawn(dt) {
    for (let i = this.respawnQueue.length - 1; i >= 0; i--) {
      const r = this.respawnQueue[i];
      r.t -= dt;
      if (r.t <= 0) {
        r.tank.respawn(r.spawn.x, r.spawn.y);
        this.respawnQueue.splice(i, 1);
      } else {
        r.tank.respawnT = r.t; // 同步用于渲染跳过
      }
    }
  }

  _cleanupTanks() {
    // 移除彻底死亡的敌方坦克（非复活队列中且 alive=false）
    for (let i = this.tanks.length - 1; i >= 0; i--) {
      const t = this.tanks[i];
      if (!t.alive && !this.respawnQueue.some(r => r.tank === t)) {
        this.tanks.splice(i, 1);
      }
    }
  }

  _end(win, reason) {
    if (this.ended) return;
    this.ended = true;
    this.result = { win, reason, score: this.score || 0, elapsed: this.elapsed, mode: this.modeName, level: this.level || 0 };
    this.onEnd?.(this.result);
  }

  // HUD 数据
  getHud() {
    const player = this.tanks.find(t => t.isPlayer);
    return {
      mode: this.modeName,
      player: player ? { hp: player.hp, maxHp: player.maxHp, lives: this.lives, weapon: player.weapon, weaponLevel: player.weaponLevel, shield: player.shield > 0, cooldown: player.cooldown, fireCD: player.fireCD } : null,
      score: this.score || 0,
      elapsed: this.elapsed,
      extra: this._hudExtra?.() || {},
    };
  }

  // 加载网格到 TileMap
  loadMap(grid2d) {
    this.map.loadGrid(grid2d);
    this.renderer.markDirty();
  }

  // 生成一个坦克并加入
  spawnTank(cls, team, x, y, isPlayer = false) {
    const t = new Tank(cls, team, x - 14, y - 14, isPlayer);
    this.tanks.push(t);
    return t;
  }
}
