// src/modes/CampaignMode.js
// 经典战役：守护基地，多波次敌方，过关推进

import { ModeBase } from './ModeBase.js';
import { makeCampaignLevel, CAMPAIGN_COUNT } from '../data/levels.js';
import { Tank } from '../entities/Tank.js';
import { CONFIG, TILE, COLS, ROWS } from '../data/config.js';
import { ENEMY_AI } from '../data/tanks.js';
import { Storage } from '../core/Storage.js';

export class CampaignMode extends ModeBase {
  constructor(...a) { super(...a); this.modeName = 'campaign'; this.score = 0; }

  _enter(opts) {
    const n = opts.level || 1;
    this.level = n;
    this.levelData = makeCampaignLevel(n);
    this.loadMap(this.levelData.grid);
    // 玩家
    const ps = this.levelData.playerSpawn;
    this.player = this.spawnTank('medium', 0, ps.x, ps.y, true);
    this.player.setDir('U');
    this.lives = 3;
    this.score = 0;
    // 敌方波次队列
    this.enemyQueue = [];
    let delay = 1;
    for (const wave of this.levelData.enemyWaves) {
      for (const grp of wave.tanks) {
        for (let i = 0; i < grp.n; i++) {
          this.enemyQueue.push({ cls: grp.cls, delay, spawned: false });
          delay += wave.spawnInterval;
        }
      }
    }
    this.bossPending = this.levelData.hasBoss;
  }

  _tick(dt) {
    // 敌方生成（同屏最多 4 只）
    for (const e of this.enemyQueue) {
      if (e.spawned) continue;
      e.delay -= dt;
      if (e.delay <= 0) {
        // 同屏上限检查：未达上限才生成，否则推迟
        const aliveEnemies = this.tanks.filter(t => t.team === 1 && t.alive).length;
        if (aliveEnemies >= 4) {
          e.delay = 0.8; // 推迟 0.8s 重试
          break;
        }
        e.spawned = true;
        const spawn = this.levelData.enemySpawns[Math.floor(Math.random() * this.levelData.enemySpawns.length)];
        const t = this.spawnTank(e.cls, 1, spawn.x + TILE / 2, spawn.y + TILE / 2, false);
        t.setDir('D');
        // 难度加成
        const ai = ENEMY_AI[e.cls];
        const intensity = this.levelData.intensity;
        t.baseSpeed = Math.min(t.baseSpeed * (1 + intensity * 0.1), t.baseSpeed * 2.2);
      }
    }
  }

  _checkEnd() {
    // 基地被毁
    if (this.map.baseHp <= 0) { this._end(false, 'BASE_DESTROYED'); return; }
    // 玩家无命（基类已处理）
    if (this.lives <= 0) return;
    // 全部敌人清光
    const remain = this.enemyQueue.filter(e => !e.spawned).length;
    const aliveEnemies = this.tanks.filter(t => t.team === 1 && t.alive).length;
    if (remain === 0 && aliveEnemies === 0) {
      Storage.setCampaign(this.level);
      this._end(true, 'LEVEL_CLEAR');
    }
  }

  _respawnPoint() {
    return this.levelData.playerSpawn;
  }

  _onKill(tank, src) {
    super._onKill(tank, src);
    // 玩家死亡复活已在基类（_onKill 调用 _scheduleRespawn），但基类 _onKill 对玩家 lives<=0 才不复活
  }

  _hudExtra() {
    const remain = this.enemyQueue.filter(e => !e.spawned).length + this.tanks.filter(t => t.team === 1 && t.alive).length;
    return {
      label: `第 ${this.level} 关 / ${CAMPAIGN_COUNT}`,
      remain,
      baseHp: this.map.baseHp,
      progress: Storage.load().campaignProgress,
    };
  }
}
