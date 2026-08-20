// src/data/config.js
// 全局平衡常量与渲染配置。所有可调参数集中于此。

export const TILE = 16;                 // 单格像素
export const COLS = 40;                // 列数
export const ROWS = 30;                // 行数
export const VIEW_W = COLS * TILE;     // 640
export const VIEW_H = ROWS * TILE;     // 480

// 霓虹科技风配色（与 main.css 变量保持一致，Canvas 渲染用）
export const COLORS = {
  bgDeep:    '#05060f',
  bgGrid:    '#0b1230',
  gridLine:  'rgba(0,229,255,0.08)',
  cyan:      '#00e5ff',
  magenta:   '#ff2e88',
  green:     '#39ff14',
  amber:     '#ffb400',
  violet:    '#a855f7',
  red:       '#ff3b3b',
  blue:      '#2f7fff',
  textBright:'#e8f4ff',
  textDim:   '#6b7a99',
};

// 阵营色映射
export const TEAM_COLOR = {
  0: COLORS.cyan,    // 玩家
  1: COLORS.magenta, // 敌方
  2: COLORS.blue,    // 蓝队
  3: COLORS.green,   // 绿队/友军
};

// 全局平衡参数
export const CONFIG = {
  tile: TILE,
  player: {
    hp: 3,
    speed: 90,        // px/s
    bulletSpeed: 240,
    fireCD: 0.32,     // 秒
  },
  enemy: {
    hp: 2,
    speed: 60,
    bulletSpeed: 180,
    fireCD: 0.6,
  },
  bullet: {
    life: 2.5,
    maxOnScreen: 3,   // 每坦克同屏最大子弹
  },
  item: {
    dropRate: 0.18,
    lifeLife: 12,     // 道具存活秒
  },
  respawn: 3000,      // ms
  invulnAfterHit: 500,// ms
  shieldDuration: 8,
  freezeDuration: 5,
  steelBaseDuration: 10,
  weaponSwapDuration: 10,
  // 模式独立参数
  modes: {
    endless: { waveInterval: 5, intensity: 0.15, cap: 2.2 },
    deathmatch: { duration: 300, respawn: 3, invuln: 2 },
    team:      { duration: 360, targetKills: 20 },
    capture:   { duration: 480, targetScore: 3 },
    mazedu:    { targetScore: 5 },
  },
};

// 武器类型枚举
export const WEAPON = {
  NORMAL:    'normal',
  PIERCE:    'pierce',
  SHOTGUN:   'shotgun',
  LASER:     'laser',
  MISSILE:   'missile',
  BURN:      'burn',
};

// 方向枚举（单位向量）
export const DIR_VEC = {
  U: { x: 0, y: -1 },
  D: { x: 0, y: 1 },
  L: { x: -1, y: 0 },
  R: { x: 1, y: 0 },
};

// 地形字符 -> 类型
export const TILE_TYPE = {
  '.': 'empty',
  'B': 'brick',
  'S': 'steel',
  'W': 'water',
  'T': 'bush',
  'I': 'ice',
  'H': 'base',
};

// 地形属性
export const TILE_PROP = {
  empty: { walkable: true,  blockBullet: false, destructible: false },
  brick: { walkable: false, blockBullet: true,  destructible: true,  hp: 4 },
  steel: { walkable: false, blockBullet: true,  destructible: false },
  water: { walkable: false, blockBullet: false, destructible: false },
  bush:  { walkable: true,  blockBullet: false, destructible: true, hp: 1 },
  ice:   { walkable: true,  blockBullet: false, destructible: false },
  base:  { walkable: false, blockBullet: true,  destructible: true, hp: 3 },
};
