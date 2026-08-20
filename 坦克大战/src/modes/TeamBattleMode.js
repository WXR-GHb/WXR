// src/modes/TeamBattleMode.js
// 团队对抗：红队(team1) vs 蓝队(team2)。玩家+蓝队友 vs 红AI。

import { ModeBase } from './ModeBase.js';
import { makeArena, ARENA_SPAWNS } from '../data/levels.js';
import { CONFIG, TILE } from '../data/config.js';
import { Item } from '../entities/Item.js';
import { ITEM_WEIGHTS } from '../data/items.js';
import { weightedPick } from '../utils/math.js';
import { Storage } from '../core/Storage.js';

const TEAM_DURATION = CONFIG.modes.team.duration;
const TEAM_TARGET = CONFIG.modes.team.targetKills;

export class TeamBattleMode extends ModeBase {
  constructor(...a) { super(...a); this.modeName = 'team'; }

  _enter(opts) {
    this.loadMap(makeArena('cover'));
    this.duration = TEAM_DURATION;
    this.teamScore = { 1: 0, 2: 0 };
    // 蓝队 = 玩家 team2
    this.player = this.spawnTank(opts.tank || 'medium', 2,
      ARENA_SPAWNS[0].x + TILE / 2, ARENA_SPAWNS[0].y + TILE / 2, true);
    this.player.playerSlot = 'P1';
    this.player.setDir('D');
    this.lives = 999;
    // 蓝队队友 AI
    const ally = this.spawnTank('light', 2, ARENA_SPAWNS[3].x + TILE / 2, ARENA_SPAWNS[3].y + TILE / 2, false);
    ally.setDir('U');
    // 红队 3 个 AI
    const redTypes = ['medium', 'striker', 'heavy'];
    for (let i = 0; i < 3; i++) {
      const sp = ARENA_SPAWNS[i + 0];
      const t = this.spawnTank(redTypes[i], 1, sp.x + TILE / 2 + 8, sp.y + TILE / 2 + 8, false);
      t.setDir('D');
    }
  }

  _tick(dt) { this.duration -= dt; }

  _checkEnd() {
    if (this.teamScore[1] >= TEAM_TARGET) this._end(false, 'RED_WINS');
    else if (this.teamScore[2] >= TEAM_TARGET) this._end(true, 'BLUE_WINS');
    else if (this.duration <= 0) this._end(this.teamScore[2] > this.teamScore[1], 'TIME_UP');
  }

  _onKill(tank, src) {
    if (src && src.team != null && src.team !== tank.team && this.teamScore[src.team] != null) {
      this.teamScore[src.team]++;
    }
    if (Math.random() < CONFIG.item.dropRate) {
      this.items.push(new Item(weightedPick(ITEM_WEIGHTS), tank.cx, tank.cy));
    }
    this._scheduleRespawn(tank, CONFIG.modes.deathmatch.respawn, this._randomSpawn());
  }

  _randomSpawn() {
    return ARENA_SPAWNS[Math.floor(Math.random() * ARENA_SPAWNS.length)];
  }
  _respawnPoint() { return this._randomSpawn(); }

  _hudExtra() {
    return {
      timer: Math.max(0, this.duration),
      teamScore: this.teamScore,
      labels: { 1: '红队', 2: '蓝队' },
    };
  }
}
