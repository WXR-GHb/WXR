// src/data/tanks.js
// 坦克类型定义：玩家可选 + 敌方分类映射

export const TANK_TYPES = {
  light: {
    name: '轻型',
    hp: 2, speed: 110, fireCD: 0.28, bulletSpeed: 260, bulletDamage: 1,
    desc: '脆但灵动',
    color: '#00e5ff',
  },
  medium: {
    name: '中型',
    hp: 3, speed: 90, fireCD: 0.32, bulletSpeed: 240, bulletDamage: 1,
    desc: '平衡型（默认）',
    color: '#39ff14',
  },
  heavy: {
    name: '重型',
    hp: 5, speed: 60, fireCD: 0.45, bulletSpeed: 200, bulletDamage: 1,
    desc: '高血量肉盾',
    color: '#ffb400',
  },
  striker: {
    name: '突击型',
    hp: 3, speed: 100, fireCD: 0.34, bulletSpeed: 240, bulletDamage: 1,
    desc: '双管齐射',
    color: '#ff2e88',
    doubleShot: true,
  },
  artillery: {
    name: '火炮',
    hp: 2, speed: 55, fireCD: 0.6, bulletSpeed: 160, bulletDamage: 2,
    desc: 'AOE 爆炸',
    color: '#a855f7',
    explosive: true,
  },
};

export const TANK_LIST = Object.keys(TANK_TYPES);

// 敌方 AI 行为差异化（叠加在坦克类型上）
export const ENEMY_AI = {
  light:     { aiSkill: 0.06, aggression: 0.20, dodge: 0.3 },
  medium:    { aiSkill: 0.10, aggression: 0.18, dodge: 0.4 },
  heavy:     { aiSkill: 0.08, aggression: 0.15, dodge: 0.2 },
  striker:   { aiSkill: 0.12, aggression: 0.22, dodge: 0.5 },
  artillery: { aiSkill: 0.09, aggression: 0.18, dodge: 0.3 },
};
