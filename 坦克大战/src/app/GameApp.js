// src/app/GameApp.js
// 应用状态机：菜单 / 游戏中 / 暂停 / 结算。串联模式与 HUD。

import { GameLoop } from '../core/GameLoop.js';
import { Input } from '../core/Input.js';
import { AudioEngine } from '../core/AudioEngine.js';
import { Renderer } from '../systems/Renderer.js';
import { Storage } from '../core/Storage.js';
import { TouchControls } from '../core/TouchControls.js';
import { VIEW_W, VIEW_H, WEAPON, CONFIG } from '../data/config.js';

import { CampaignMode } from '../modes/CampaignMode.js';
import { DeathmatchMode } from '../modes/DeathmatchMode.js';
import { TeamBattleMode } from '../modes/TeamBattleMode.js';
import { EndlessMode } from '../modes/EndlessMode.js';
import { CaptureFlagMode } from '../modes/CaptureFlagMode.js';
import { BossRushMode } from '../modes/BossRushMode.js';
import { MazeDuelMode } from '../modes/MazeDuelMode.js';

const MODES = {
  campaign:   { cls: CampaignMode,   label: '经典战役', opts: { level: 1 } },
  deathmatch: { cls: DeathmatchMode, label: '死亡竞技', opts: {} },
  team:       { cls: TeamBattleMode, label: '团队对抗', opts: {} },
  endless:    { cls: EndlessMode,    label: '无尽生存', opts: {} },
  capture:    { cls: CaptureFlagMode,label: '夺旗战',   opts: {} },
  boss:       { cls: BossRushMode,   label: 'Boss 挑战',opts: {} },
  mazedu:     { cls: MazeDuelMode,   label: '迷宫死斗', opts: {} },
};

const WEAPON_LABEL = {
  [WEAPON.NORMAL]: '普通弹', [WEAPON.PIERCE]: '穿甲弹', [WEAPON.SHOTGUN]: '散弹',
  [WEAPON.LASER]: '激光', [WEAPON.MISSILE]: '导弹', [WEAPON.BURN]: '燃烧弹',
};

export class GameApp {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.input = new Input();
    this.audio = new AudioEngine();
    this.renderer = new Renderer(this.ctx);
    this.storage = Storage.load();
    this.audio.setVolume(this.storage.settings.volume);
    this.audio.setMuted(this.storage.settings.muted);

    this.mode = null;
    this.state = 'menu'; // menu | playing | paused | result
    this.loop = new GameLoop((dt) => this.update(dt), (alpha) => this.render(alpha));

    this.hud = {
      root: document.getElementById('hud'),
      player: document.getElementById('hud-player'),
      objective: document.getElementById('hud-objective'),
      weapon: document.getElementById('hud-weapon'),
      boss: document.getElementById('hud-boss'),
      center: document.getElementById('hud-center'),
    };

    this._bindGlobal();
    this._bindMenu();
    this.touch = new TouchControls(this);
  }

  start() { this.loop.start(); this._showMenu(); }

  _bindGlobal() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyP' && (this.state === 'playing' || this.state === 'paused')) {
        this.togglePause();
      } else if (e.code === 'Escape') {
        if (this.state === 'playing' || this.state === 'paused' || this.state === 'result') {
          this._showMenu();
        }
      }
    });
  }

  _bindMenu() {
    const root = document.getElementById('menu');
    if (!root) return;
    root.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-mode]');
      if (!btn) return;
      const key = btn.dataset.mode;
      this.audio.resume();
      this.audio.uiClick();
      this._startMode(key, { level: 1, tank: 'medium' });
    });
    document.getElementById('btn-resume-campaign')?.addEventListener('click', () => {
      this.audio.resume(); this.audio.uiClick();
      this._startMode('campaign', { level: this.storage.campaignProgress });
    });
    document.getElementById('menu-resume')?.addEventListener('click', () => {
      this.audio.resume(); this.audio.uiClick();
      this._startMode('campaign', { level: this.storage.campaignProgress });
    });
    document.getElementById('btn-sound')?.addEventListener('click', () => {
      const muted = !this.storage.settings.muted;
      this.storage.settings.muted = muted;
      this.audio.setMuted(muted);
      Storage.setSettings({ muted });
      document.getElementById('btn-sound').textContent = muted ? '🔇 静音' : '🔊 音效';
    });
    document.querySelectorAll('[data-menu-btn]').forEach(b => {
      b.addEventListener('click', () => this.audio.uiClick());
    });
  }

  _startMode(key, opts) {
    const def = MODES[key];
    if (!def) return;
    const Mode = def.cls;
    this.mode = new Mode(this.ctx, this.input, this.audio, this.renderer, this.storage.settings);
    this.mode.modeKey = key;
    this.mode.onEnd = (res) => this._onResult(res);
    this.mode.enter({ ...def.opts, ...opts });
    this.state = 'playing';
    document.getElementById('menu').classList.add('hidden');
    document.getElementById('result').classList.add('hidden');
    this.hud.root.classList.remove('hidden');
    this.audio.startBg();
  }

  _showMenu() {
    this.state = 'menu';
    this.mode = null;
    this.audio.stopBg();
    document.getElementById('menu').classList.remove('hidden');
    document.getElementById('result').classList.add('hidden');
    this.hud.root.classList.add('hidden');
    document.getElementById('pause').classList.add('hidden');
    // 更新进度
    const rc = document.getElementById('menu-resume');
    if (rc) rc.style.display = this.storage.campaignProgress > 1 ? '' : 'none';
    const hs = this.storage.highScore;
    document.getElementById('hs-endless').textContent = hs.endless || 0;
    document.getElementById('hs-deathmatch').textContent = hs.deathmatch || 0;
    document.getElementById('hs-boss').textContent = hs.boss || 0;
    document.getElementById('btn-sound').textContent = this.storage.settings.muted ? '🔇 静音' : '🔊 音效';
  }

  togglePause() {
    if (this.state === 'playing') {
      this.state = 'paused';
      document.getElementById('pause').classList.remove('hidden');
    } else if (this.state === 'paused') {
      this.state = 'playing';
      document.getElementById('pause').classList.add('hidden');
    }
  }

  _onResult(res) {
    this.state = 'result';
    this.lastModeKey = res.mode;
    this.lastLevel = res.level || 1;
    this.lastWin = !!res.win;
    const r = document.getElementById('result');
    document.getElementById('result-title').textContent = res.win ? '🏆 胜利' : '💀 失败';
    let detail = `${MODES[res.mode]?.label || res.mode} · ${this._reasonText(res.reason)}`;
    if (res.mode === 'campaign' && res.level) detail += ` · 第 ${res.level} 关`;
    document.getElementById('result-detail').textContent = detail;
    document.getElementById('result-score').textContent = `得分 ${res.score}`;
    // 战役过关且非最终关：显示"进入下一关"按钮
    const btnNext = document.getElementById('btn-next-level');
    if (btnNext) {
      const hasNext = res.mode === 'campaign' && res.win && res.reason === 'LEVEL_CLEAR' && res.level < 8;
      btnNext.style.display = hasNext ? '' : 'none';
      if (hasNext) btnNext.textContent = `进入第 ${res.level + 1} 关`;
    }
    r.classList.remove('hidden');
    this.audio.stopBg();
    this.hud.root.classList.add('hidden');
  }

  // 再来一局（结果面板按钮调用）
  replay() {
    this.audio.uiClick();
    if (this.lastModeKey === 'campaign') this._startMode('campaign', { level: 1, tank: 'medium' });
    else this._startMode(this.lastModeKey, { tank: 'medium' });
  }

  // 进入下一关（战役模式过关后调用）
  nextLevel() {
    this.audio.uiClick();
    const nextLv = (this.lastLevel || 1) + 1;
    this._startMode('campaign', { level: nextLv, tank: 'medium' });
  }

  _reasonText(r) {
    return {
      LEVEL_CLEAR: '关卡通过', BASE_DESTROYED: '基地被毁', PLAYER_DOWN: '玩家阵亡',
      TIME_UP_WIN: '时间到·领先', TIME_UP_LOSE: '时间到·落后',
      TIME_UP: '时间到', RED_WINS: '红队获胜', BLUE_WINS: '蓝队获胜',
      ALL_BOSS_DOWN: '全部 Boss 击破', P1_WINS: '玩家1 获胜', P2_WINS: '玩家2 获胜',
      RED_CAPTURE: '红队夺旗胜', BLUE_CAPTURE: '蓝队夺旗胜',
    }[r] || r;
  }

  update(dt) {
    if (this.state === 'playing' && this.mode) {
      this.mode.update(dt);
      this.input.endFrame();
      this._updateHud();
    } else {
      this.input.endFrame();
    }
    this.touch.sync(this.state);
  }

  render(alpha) {
    // 菜单状态：清屏画动效背景
    this.ctx.clearRect(0, 0, VIEW_W, VIEW_H);
    if (this.state === 'playing' || this.state === 'paused' || this.state === 'result') {
      if (this.mode) this.mode.render(alpha);
    }
    if (this.state === 'menu') this._renderMenuBg();
  }

  _renderMenuBg() {
    const ctx = this.ctx;
    const t = performance.now() / 1000;
    ctx.fillStyle = '#05060f'; ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.strokeStyle = 'rgba(0,229,255,0.12)'; ctx.lineWidth = 1;
    for (let x = 0; x <= VIEW_W; x += 32) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, VIEW_H); ctx.stroke(); }
    for (let y = 0; y <= VIEW_H; y += 32) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(VIEW_W, y); ctx.stroke(); }
    // 漂浮粒子
    ctx.fillStyle = '#00e5ff';
    for (let i = 0; i < 40; i++) {
      const x = (i * 137 + t * 30) % VIEW_W;
      const y = (i * 211 + t * 18) % VIEW_H;
      ctx.globalAlpha = 0.2 + 0.2 * Math.sin(t + i);
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  _updateHud() {
    if (!this.mode) return;
    const h = this.mode.getHud();
    const ex = h.extra || {};
    // 玩家
    if (h.player) {
      const p = h.player;
      this.hud.player.innerHTML =
        `<div class="hud-label">玩家</div>` +
        `<div class="hud-hp">${'■'.repeat(p.hp)}${'<span class="hud-hp-empty">■</span>'.repeat(Math.max(0, p.maxHp - p.hp))}</div>` +
        `<div class="hud-lives">命 ×${p.lives}</div>` +
        `<div class="hud-shield">${p.shield ? '护盾 ON' : ''}</div>`;
    } else this.hud.player.innerHTML = '<div class="hud-label">玩家</div><div class="hud-dead">已阵亡</div>';

    // 目标（按模式）
    let obj = '';
    switch (h.mode) {
      case 'campaign': obj = `第 ${ex.label || ''} 关 · 剩余 ${ex.remain}` + (ex.baseHp != null ? ` · 基地 ${ex.baseHp}` : ''); break;
      case 'endless': obj = `第 ${ex.wave} 波 · 击杀 ${ex.kills} · 最高 ${ex.high}` + (ex.waveTimer != null ? ` · 下一波 ${Math.ceil(ex.waveTimer)}s` : ''); break;
      case 'deathmatch':
        obj = `⏱ ${Math.ceil(ex.timer)}s · ` + Object.entries(ex.scoreboard).map(([k, v]) => `${ex.labels[k]}:${v}`).join(' / ');
        break;
      case 'team': obj = `⏱ ${Math.ceil(ex.timer)}s · ${ex.labels[1]} ${ex.teamScore[1]} : ${ex.teamScore[2]} ${ex.labels[2]} (目标${CONFIG.modes.team.targetKills})`; break;
      case 'capture': obj = `⏱ ${Math.ceil(ex.timer)}s · ${ex.labels[1]} ${ex.cScore[1]} : ${ex.cScore[2]} ${ex.labels[2]} (夺旗${ex.target})`; break;
      case 'mazedu': obj = `${ex.labels[0]} ${ex.pScore[0]} : ${ex.pScore[1]} ${ex.labels[1]} (目标${ex.target})`; break;
      case 'boss': obj = `Boss ${ex.bossIndex} · 阶段 ${ex.bossPhase}`; break;
      default: obj = '';
    }
    this.hud.objective.innerHTML = `<div class="hud-label">目标</div><div>${obj}</div>`;

    // 武器
    if (h.player) {
      const cdPct = Math.max(0, Math.min(1, h.player.cooldown / h.player.fireCD));
      this.hud.weapon.innerHTML =
        `<div class="hud-label">武器</div>` +
        `<div class="hud-weapon-name">${WEAPON_LABEL[h.player.weapon] || h.player.weapon} Lv${h.player.weaponLevel}</div>` +
        `<div class="hud-cd"><div class="hud-cd-fill" style="width:${(1 - cdPct) * 100}%"></div></div>`;
    } else this.hud.weapon.innerHTML = '';

    // Boss 血条
    if (h.mode === 'boss' && ex.bossMaxHp > 1) {
      const pct = ex.bossHp / ex.bossMaxHp;
      this.hud.boss.classList.remove('hidden');
      this.hud.boss.innerHTML = `<div class="hud-label">BOSS Lv${ex.bossIndex} · 阶段 ${ex.bossPhase}</div>` +
        `<div class="hud-boss-bar"><div class="hud-boss-fill" style="width:${pct * 100}%"></div></div>`;
    } else this.hud.boss.classList.add('hidden');
  }
}
