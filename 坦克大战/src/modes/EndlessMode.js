// src/modes/EndlessMode.js
// 无尽生存：单人对波次，死亡即结束，记最高分。

import { ModeBase } from './ModeBase.js';
import { makeArena, ARENA_SPAWNS } from '../data/levels.js';
import { CONFIG, TILE, COLS, ROWS } from '../data/config.js';
import { Item } from '../entities/Item.js';
import { ITEM_WEIGHTS } from '../data/items.js';
import { weightedPick } from '../utils/math.js';
import { Storage } from '../core/Storage.js';
import { ENEMY_AI } from '../data/tanks.js';

export class EndlessMode extends ModeBase {
  constructor(...a) { super(...a); this.modeName = 'endless'; this.score = 0; }

  _enter(opts) {
    this.loadMap(makeArena('open'));
    this.wave = 0;
    this.waveTimer = 3;
    this.spawnQueue = []; // {cls, delay}
    this.kills = 0;
    this.lives = 1;
    this.player = this.spawnTank(opts.tank || 'medium', 0, COLS / 2 * TILE, (ROWS - 4) * TILE, true);
    this.player.setDir('U');
    this._startWave();
  }

  _startWave() {
    this.wave++;
    const intensity = 1 + this.wave * CONFIG.modes.endless.intensity;
    const count = Math.min(6 + this.wave, 16);
    const types = ['light', 'medium', 'heavy', 'striker'];
    for (let i = 0; i < count; i++) {
      this.spawnQueue.push({ cls: types[i % types.length], delay: i * 0.8, intensity });
    }
  }

  _tick(dt) {
    for (let i = this.spawnQueue.length - 1; i >= 0; i--) {
      const e = this.spawnQueue[i];
      e.delay -= dt;
      if (e.delay <= 0) {
        const sp = ARENA_SPAWNS[Math.floor(Math.random() * 3)];
        const t = this.spawnTank(e.cls, 1, sp.x + TILE / 2, sp.y + TILE / 2, false);
        t.setDir('D');
        t.baseSpeed = Math.min(t.baseSpeed * Math.min(1 + e.intensity * 0.08, CONFIG.modes.endless.cap), t.baseSpeed * 2.2);
        t.hp = t.maxHp = t.maxHp + Math.floor(this.wave / 3);
        this.spawnQueue.splice(i, 1);
      }
    }
    // 波次清光 -> 下一波
    if (this.spawnQueue.length === 0 && this.tanks.filter(t => t.team === 1 && t.alive).length === 0) {
      if (this.waveTimer <= 0) {
        this._startWave(); this.waveTimer = 3;
      } else this.waveTimer -= dt;
    }
  }

  _checkEnd() {
    // 玩家死亡（基类 _onKill 已 die），这里检测无 alive 玩家
    const p = this.tanks.find(t => t.isPlayer);
    if ((!p || !p.alive) && !this.respawnQueue.some(r => r.tank.isPlayer)) {
      const score = this.wave * 100 + this.kills * 50;
      Storage.setHighScore('endless', score);
      this.score = score;
      this._end(false, 'PLAYER_DOWN');
    }
  }

  _onKill(tank, src) {
    if (Math.random() < CONFIG.item.dropRate) {
      this.items.push(new Item(weightedPick(ITEM_WEIGHTS), tank.cx, tank.cy));
    }
    if (src && src.team === 0 && !tank.isPlayer) { this.kills++; this.score = this.wave * 100 + this.kills * 50; }
    // 玩家死亡不复活（lives=1）
    if (tank.isPlayer) { /* 自然结束 */ }
  }

  _hudExtra() {
    return {
      wave: this.wave,
      kills: this.kills,
      waveTimer: this.spawnQueue.length === 0 ? Math.max(0, this.waveTimer) : null,
      high: Storage.load().highScore.endless,
    };
  }
}
