// src/modes/CaptureFlagMode.js
// 夺旗战：抢对方旗帜送回己方基地得 1 分。先达 targetScore 胜。

import { ModeBase } from './ModeBase.js';
import { makeArena, ARENA_SPAWNS } from '../data/levels.js';
import { CONFIG, TILE, COLS, ROWS } from '../data/config.js';
import { Item } from '../entities/Item.js';
import { ITEM_WEIGHTS } from '../data/items.js';
import { weightedPick } from '../utils/math.js';

const CAPTURE_DURATION = CONFIG.modes.capture.duration;
const CAPTURE_TARGET = CONFIG.modes.capture.targetScore;

export class CaptureFlagMode extends ModeBase {
  constructor(...a) { super(...a); this.modeName = 'capture'; }

  _enter(opts) {
    this.loadMap(makeArena('cover'));
    this.duration = CAPTURE_DURATION;
    this.flags = {
      1: { x: 3 * TILE, y: 3 * TILE, carrier: null, home: { x: 3 * TILE, y: 3 * TILE } },     // 红队旗
      2: { x: (COLS - 4) * TILE, y: (ROWS - 4) * TILE, carrier: null, home: { x: (COLS - 4) * TILE, y: (ROWS - 4) * TILE } },
    };
    this.cScore = { 1: 0, 2: 0 };
    this.lives = 999;
    // 玩家蓝队 team2
    this.player = this.spawnTank(opts.tank || 'medium', 2,
      this.flags[2].x, this.flags[2].y, true);
    this.player.setDir('U');
    // 蓝队友
    this.spawnTank('light', 2, this.flags[2].x + 40, this.flags[2].y, false).setDir('U');
    // 红队 AI x2
    this.spawnTank('medium', 1, this.flags[1].x, this.flags[1].y, false).setDir('D');
    this.spawnTank('striker', 1, this.flags[1].x + 40, this.flags[1].y, false).setDir('D');
  }

  _tick(dt) {
    this.duration -= dt;
    // 旗帜拾取/运送/夺回
    for (const team of [1, 2]) {
      const f = this.flags[team];
      if (f.carrier) continue;
      for (const t of this.tanks) {
        if (!t.alive || t.respawnT > 0) continue;
        if (t.team !== team && Math.hypot(t.cx - f.x, t.cy - f.y) < 16) {
          f.carrier = t.id;
        }
      }
    }
    // 携旗者位置跟随 + 夺回判定
    for (const team of [1, 2]) {
      const f = this.flags[team];
      if (!f.carrier) continue;
      const c = this.tanks.find(t => t.id === f.carrier);
      if (!c || !c.alive) { f.carrier = null; continue; }
      f.x = c.cx; f.y = c.cy;
      // 到达己方基地（敌方旗帜队号 team，携旗者 team != team，要送回自己基地）
      const myBase = this.flags[c.team === 1 ? 2 : 1]; // 对方旗是 team，自己基地在对方旗的家? 简化：自己基地 = flags[对方team].home
      // 简化：送到 c.team 的目标点（即 flags[team==c.team? no]）
      // 红队(team1)基地在 flags[2].home? 不对。重新约定：
      // flags[1] 是红队旗（在红队基地），flags[2] 是蓝队旗（在蓝队基地）。
      // 携红旗者(team2 蓝队)需送回蓝队基地(flags[2].home)
      // 携蓝旗者(team1 红队)需送回红队基地(flags[1].home)
      const goal = c.team === 2 ? this.flags[2].home : this.flags[1].home;
      if (Math.hypot(c.cx - goal.x, c.cy - goal.y) < 24) {
        this.cScore[c.team]++;
        f.carrier = null; f.x = f.home.x; f.y = f.home.y;
      }
    }
  }

  _checkEnd() {
    if (this.cScore[2] >= CAPTURE_TARGET) this._end(true, 'BLUE_CAPTURE');
    else if (this.cScore[1] >= CAPTURE_TARGET) this._end(false, 'RED_CAPTURE');
    else if (this.duration <= 0) this._end(this.cScore[2] > this.cScore[1], 'TIME_UP');
  }

  _onKill(tank, src) {
    if (Math.random() < CONFIG.item.dropRate) {
      this.items.push(new Item(weightedPick(ITEM_WEIGHTS), tank.cx, tank.cy));
    }
    // 携旗者死亡：旗帜掉落原地（不回原位，3秒后回原位由简化：直接回原位）
    for (const team of [1, 2]) {
      const f = this.flags[team];
      if (f.carrier === tank.id) {
        f.carrier = null; f.x = f.home.x; f.y = f.home.y;
      }
    }
    const sp = ARENA_SPAWNS[Math.floor(Math.random() * 4)];
    this._scheduleRespawn(tank, 3, sp);
  }

  _randomSpawn() { return ARENA_SPAWNS[Math.floor(Math.random() * 4)]; }
  _respawnPoint() { return this._randomSpawn(); }

  _hudExtra() {
    return {
      timer: Math.max(0, this.duration),
      cScore: this.cScore, target: CAPTURE_TARGET,
      flags: { 1: this.flags[1].carrier != null, 2: this.flags[2].carrier != null },
      labels: { 1: '红队', 2: '蓝队' },
    };
  }
}
