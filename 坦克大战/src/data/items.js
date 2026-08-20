// src/data/items.js
// 道具定义

export const ITEM_TYPES = {
  star:    { color: '#ffb400', label: '星',  effect: 'upgrade',  desc: '武器升级一级' },
  helmet:  { color: '#00e5ff', label: '帽',  effect: 'shield',    desc: '无敌护盾',  duration: 8 },
  clock:   { color: '#2f7fff', label: '钟',  effect: 'freeze',    desc: '冻结敌人',   duration: 5 },
  shovel:  { color: '#39ff14', label: '铲',  effect: 'steelBase', desc: '基地变钢墙', duration: 10 },
  tank:    { color: '#39ff14', label: '坦',  effect: 'extraLife', desc: '+1 命' },
  grenade: { color: '#ff3b3b', label: '铴',  effect: 'clearEnemies', desc: '清屏普通敌' },
  bomb:    { color: '#a855f7', label: '炸',  effect: 'swapWeapon', desc: '换武器',    duration: 10 },
  heart:   { color: '#ff3b3b', label: '心',  effect: 'heal',      desc: '回满血' },
};

export const ITEM_LIST = Object.keys(ITEM_TYPES);

// 道具掉落权重（star 偏多）
export const ITEM_WEIGHTS = {
  star: 30, helmet: 12, clock: 10, shovel: 8,
  tank: 6, grenade: 8, bomb: 10, heart: 8,
};
