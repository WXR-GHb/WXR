// src/core/Storage.js
// localStorage 存档：最高分/进度/设置

const KEY = 'tank_matrix_save';

const DEFAULT = {
  highScore: { endless: 0, deathmatch: 0, mazedu: 0, boss: 0 },
  campaignProgress: 1,   // 已解锁到第几关
  settings: { volume: 0.6, muted: false, shake: true, keymap: null },
  unlocked: { tanks: ['medium'] },
};

export const Storage = {
  load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (!raw) return structuredClone(DEFAULT);
      const obj = JSON.parse(raw);
      return { ...structuredClone(DEFAULT), ...obj,
        highScore: { ...DEFAULT.highScore, ...(obj.highScore || {}) },
        settings: { ...DEFAULT.settings, ...(obj.settings || {}) },
        unlocked: { ...DEFAULT.unlocked, ...(obj.unlocked || {}) },
      };
    } catch { return structuredClone(DEFAULT); }
  },
  save(data) {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch {}
  },
  setHighScore(mode, score) {
    const d = this.load();
    if (!d.highScore[mode] || score > d.highScore[mode]) {
      d.highScore[mode] = score;
      this.save(d);
      return true;
    }
    return false;
  },
  setCampaign(level) {
    const d = this.load();
    if (level >= d.campaignProgress) {
      d.campaignProgress = level + 1;
      this.save(d);
    }
  },
  setSettings(patch) {
    const d = this.load();
    d.settings = { ...d.settings, ...patch };
    this.save(d);
  },
};
