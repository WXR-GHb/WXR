// src/modes/BossRushMode.js
// Boss 挑战：单挑巨型 Boss，多阶段。击败推进下一只。

import { ModeBase } from './ModeBase.js';
import { makeBossArena, ARENA_SPAWNS } from '../data/levels.js';
import { CONFIG, TILE, COLS, ROWS } from '../data/config.js';
import { Bullet } from '../entities/Bullet.js';
import { Item } from '../entities/Item.js';
import { ITEM_WEIGHTS } from '../data/items.js';
import { weightedPick } from '../utils/math.js';
import { Storage } from '../core/Storage.js';
import { spawnExplosion } from '../systems/ParticleSystem.js';

export class BossRushMode extends ModeBase {
  constructor(...a) { super(...a); this.modeName = 'boss'; this.score = 0; }

  _enter(opts) {
    this.loadMap(makeBossArena());
    this.bossIndex = 0;
    this.bossPhase = 0;
    this.bossTimer = 0;
    this.lives = 3;
    this.score = 0;
    this.player = this.spawnTank('striker', 0, COLS / 2 * TILE, (ROWS - 4) * TILE, true);
    this.player.setDir('U');
    this._spawnBoss();
  }

  _spawnBoss() {
    this.bossIndex++;
    // Boss 用 heavy 模板，超大尺寸：放大渲染（重写 render 太复杂，这里用 heavy 并加血量/技能）
    const boss = this.spawnTank('heavy', 1, COLS / 2 * TILE, 4 * TILE, false);
    boss.setDir('D');
    boss.maxHp = 30 + this.bossIndex * 10; boss.hp = boss.maxHp;
    boss.baseSpeed = 30;
    boss.fireCD = 0.6;
    boss.isBoss = true;
    boss.bossSkillTimer = 0;
    this.boss = boss;
    this.bossPhase = 1;
  }

  _tick(dt) {
    const boss = this.boss;
    if (!boss || !boss.alive) {
      // 进入下一只
      if (!this._nextTimer) this._nextTimer = 2;
      this._nextTimer -= dt;
      if (this._nextTimer <= 0) {
        this._nextTimer = 0;
        if (this.bossIndex >= 3) { this._end(true, 'ALL_BOSS_DOWN'); return; }
        this._spawnBoss();
      }
      return;
    }
    // Boss 阶段：血量 < 66% -> 2, < 33% -> 3
    const ratio = boss.hp / boss.maxHp;
    this.bossPhase = ratio > 0.66 ? 1 : ratio > 0.33 ? 2 : 3;
    // Boss 技能：扇形弹幕 / 追踪导弹 / 激光扫射
    boss.bossSkillTimer = (boss.bossSkillTimer || 0) + dt;
    const skillCD = this.bossPhase === 3 ? 1.0 : this.bossPhase === 2 ? 1.6 : 2.2;
    if (boss.bossSkillTimer >= skillCD) {
      boss.bossSkillTimer = 0;
      this._bossSkill(boss);
    }
    // Boss 朝玩家移动
    const p = this.player;
    if (p && p.alive) {
      const dx = p.cx - boss.cx, dy = p.cy - boss.cy;
      if (Math.abs(dx) > Math.abs(dy)) boss.setDir(dx > 0 ? 'R' : 'L');
      else boss.setDir(dy > 0 ? 'D' : 'U');
    }
  }

  _bossSkill(boss) {
    // 扇形多向弹幕
    const dirs = [{ x: 0, y: 1 }, { x: 1, y: 0 }, { x: 0, y: -1 }, { x: -1, y: 0 },
    { x: 0.7, y: 0.7 }, { x: -0.7, y: 0.7 }, { x: 0.7, y: -0.7 }, { x: -0.7, y: -0.7 }];
    const n = this.bossPhase === 3 ? 8 : this.bossPhase === 2 ? 6 : 4;
    const speed = 140;
    for (let i = 0; i < n; i++) {
      const d = dirs[i];
      const b = new Bullet(boss.id, boss.team, boss.cx, boss.cy, 'D', 'normal',
        { vx: d.x * speed, vy: d.y * speed, damage: 1, life: 3 });
      this.bullets.push(b);
    }
    this.audio.boss();
  }

  _onKill(tank, src) {
    if (Math.random() < 0.3) {
      this.items.push(new Item(weightedPick(ITEM_WEIGHTS), tank.cx, tank.cy));
    }
    if (tank.isBoss) {
      spawnExplosion(this.particles, tank.cx, tank.cy, 40, '#a855f7');
      this.score += 500;
      Storage.setHighScore('boss', this.score);
      this.boss = null;
      return;
    }
    if (tank.isPlayer) {
      this.lives--;
      if (this.lives <= 0) { this._end(false, 'PLAYER_DOWN'); return; }
      this._scheduleRespawn(tank, 2, this._respawnPoint());
    }
  }

  _checkEnd() {
    if (!this.player.alive && this.lives <= 0 && !this.respawnQueue.some(r => r.tank.isPlayer)) {
      this._end(false, 'PLAYER_DOWN');
    }
  }

  _respawnPoint() {
    return { x: COLS / 2 * TILE, y: (ROWS - 4) * TILE };
  }

  _hudExtra() {
    const boss = this.boss;
    return {
      bossIndex: this.bossIndex,
      bossHp: boss && boss.alive ? boss.hp : 0,
      bossMaxHp: boss && boss.alive ? boss.maxHp : 1,
      bossPhase: this.bossPhase,
    };
  }
}
