// src/modes/DeathmatchMode.js
// 自由对决：限时内击杀数最高者胜。死亡计时复活。

import { ModeBase } from './ModeBase.js';
import { makeArena, ARENA_SPAWNS } from '../data/levels.js';
import { CONFIG, TILE, COLS, ROWS } from '../data/config.js';
import { Item } from '../entities/Item.js';
import { ITEM_TYPES, ITEM_WEIGHTS } from '../data/items.js';
import { weightedPick } from '../utils/math.js';
import { Storage } from '../core/Storage.js';

const DEATHMATCH_DURATION = CONFIG.modes.deathmatch.duration;
const BOT_COUNT = 3;

export class DeathmatchMode extends ModeBase {
  constructor(...a) { super(...a); this.modeName = 'deathmatch'; }

  _enter(opts) {
    this.loadMap(makeArena(opts.mapVariant || 'open'));
    this.duration = DEATHMATCH_DURATION;
    this.scoreBoard = {};
    // 玩家 team 0
    this.player = this.spawnTank(opts.tank || 'medium', 0,
      ARENA_SPAWNS[0].x + TILE / 2, ARENA_SPAWNS[0].y + TILE / 2, true);
    this.player.setDir('D');
    this.lives = 999;
    this.scoreBoard[0] = 0;
    const botTypes = ['light', 'medium', 'striker'];
    for (let i = 0; i < BOT_COUNT; i++) {
      const sp = ARENA_SPAWNS[i + 1];
      const t = this.spawnTank(botTypes[i], i + 1, sp.x + TILE / 2, sp.y + TILE / 2, false);
      t.setDir(i % 2 ? 'U' : 'D');
      this.scoreBoard[i + 1] = 0;
    }
    this.botLabels = { 0: '玩家', 1: 'AI-红', 2: 'AI-蓝', 3: 'AI-绿' };
  }

  _tick(dt) { this.duration -= dt; }

  _checkEnd() {
    if (this.duration <= 0) {
      let best = 0, bestK = -1;
      for (const [k, v] of Object.entries(this.scoreBoard)) if (v > bestK) { bestK = v; best = +k; }
      const win = best === 0;
      Storage.setHighScore('deathmatch', this.scoreBoard[0] || 0);
      this._end(win, win ? 'TIME_UP_WIN' : 'TIME_UP_LOSE');
    }
  }

  // 重写：所有坦克死亡都复活（含玩家与 AI），不走 lives 逻辑
  _onKill(tank, src) {
    if (src && src.team != null && src.team !== tank.team) {
      this.scoreBoard[src.team] = (this.scoreBoard[src.team] || 0) + 1;
    }
    this._dropItem(tank);
    this._scheduleRespawn(tank, CONFIG.modes.deathmatch.respawn, this._randomSpawn());
  }

  _dropItem(tank) {
    if (Math.random() < CONFIG.item.dropRate) {
      const kind = weightedPick(ITEM_WEIGHTS);
      this.items.push(new Item(kind, tank.cx, tank.cy));
    }
  }

  _randomSpawn() {
    return ARENA_SPAWNS[Math.floor(Math.random() * ARENA_SPAWNS.length)];
  }
  _respawnPoint() { return this._randomSpawn(); }

  _hudExtra() {
    return { timer: Math.max(0, this.duration), scoreboard: this.scoreBoard, labels: this.botLabels };
  }
}
