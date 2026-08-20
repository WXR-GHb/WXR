// src/modes/MazeDuelMode.js
// 迷宫死斗：双人本地，子弹弹墙折射 3 次。先达 targetScore 胜。

import { ModeBase } from './ModeBase.js';
import { makeMaze, ARENA_SPAWNS } from '../data/levels.js';
import { CONFIG, TILE, WEAPON, DIR_VEC } from '../data/config.js';
import { Bullet } from '../entities/Bullet.js';
import { Item } from '../entities/Item.js';
import { ITEM_WEIGHTS } from '../data/items.js';
import { weightedPick } from '../utils/math.js';
import { spawnMuzzle } from '../systems/ParticleSystem.js';
import { Storage } from '../core/Storage.js';

const MAZE_TARGET = CONFIG.modes.mazedu.targetScore;

export class MazeDuelMode extends ModeBase {
  constructor(...a) { super(...a); this.modeName = 'mazedu'; }

  _enter(opts) {
    this.loadMap(makeMaze());
    this.pScore = { 0: 0, 1: 0 };
    this.lives = 999;
    this.p1 = this.spawnTank('medium', 0, ARENA_SPAWNS[0].x + TILE / 2, ARENA_SPAWNS[0].y + TILE / 2, true);
    this.p1.playerSlot = 'P1'; this.p1.setDir('D');
    this.p2 = this.spawnTank('striker', 1, ARENA_SPAWNS[3].x + TILE / 2, ARENA_SPAWNS[3].y + TILE / 2, false);
    this.p2.setDir('U');
    this._hudLabels = { 0: '玩家 P1', 1: 'AI 对手' };
  }

  // 重写：玩家子弹带 3 次反弹
  firePlayer(tank) {
    if (!tank.canShoot()) return;
    const mine = this.bullets.filter(b => b.ownerId === tank.id && b.alive).length;
    if (mine >= 3) return;
    tank.afterShoot();
    const dir = DIR_VEC[tank.dir];
    const off = 14;
    const b = new Bullet(tank.id, tank.team, tank.cx + dir.x * off, tank.cy + dir.y * off, tank.dir, WEAPON.NORMAL, {
      vx: dir.x * tank.bulletSpeed, vy: dir.y * tank.bulletSpeed,
      damage: 1, life: 3, bounces: 3,
    });
    this.bullets.push(b);
    spawnMuzzle(this.particles, tank.cx + dir.x * off, tank.cy + dir.y * off, tank.dir);
    this.audio.shoot();
  }

  _tick() {}

  _checkEnd() {
    if (this.pScore[0] >= MAZE_TARGET) { Storage.setHighScore('mazedu', this.pScore[0]); this._end(true, 'P1_WINS'); }
    else if (this.pScore[1] >= MAZE_TARGET) { Storage.setHighScore('mazedu', this.pScore[0]); this._end(false, 'P2_WINS'); }
  }

  _onKill(tank, src) {
    if (src && src.team != null && src.team !== tank.team) {
      this.pScore[src.team]++;
    }
    if (Math.random() < 0.15) {
      this.items.push(new Item(weightedPick(ITEM_WEIGHTS), tank.cx, tank.cy));
    }
    const sp = tank.team === 0 ? ARENA_SPAWNS[0] : ARENA_SPAWNS[3];
    this._scheduleRespawn(tank, 2, sp);
  }

  _respawnPoint(tank) {
    return tank.team === 0 ? ARENA_SPAWNS[0] : ARENA_SPAWNS[3];
  }

  _hudExtra() {
    return {
      pScore: this.pScore, target: MAZE_TARGET,
      labels: this._hudLabels || { 0: '玩家 P1', 1: 'AI 对手' },
    };
  }
}
