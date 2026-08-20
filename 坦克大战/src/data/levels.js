// src/data/levels.js
// 关卡与地图数据。40×30 紧凑网格（640×480px），FC 坦克大战风格：
// 紧凑砖墙簇散布、对称布局、基地 U 型保护、每墙必有缺口
// 字符含义: .空地 B砖 S钢 W水 T草 H基地

import { COLS, ROWS } from './config.js';

// ---------- 基础工具 ----------
function blankGrid() {
  return Array.from({ length: ROWS }, () => new Array(COLS).fill('.'));
}

function borderSteel(g) {
  for (let x = 0; x < COLS; x++) { g[0][x] = 'S'; g[ROWS - 1][x] = 'S'; }
  for (let y = 0; y < ROWS; y++) { g[y][0] = 'S'; g[y][COLS - 1] = 'S'; }
  return g;
}

function rect(g, x0, y0, w, h, ch) {
  for (let y = y0; y < y0 + h; y++)
    for (let x = x0; x < x0 + w; x++)
      if (y > 0 && y < ROWS - 1 && x > 0 && x < COLS - 1) g[y][x] = ch;
}

function rndMaker(seed) {
  let s = seed;
  return () => { s = (s * 9301 + 49297) % 233280; return s / 233280; };
}

// 对称放置：左侧指定矩形，右侧镜像
function symRect(g, lx, ly, w, h, ch) {
  rect(g, lx, ly, w, h, ch);
  rect(g, COLS - 1 - lx - w + 1, ly, w, h, ch);
}
function symSet(g, x, y, ch) {
  g[y][x] = ch;
  g[y][COLS - 1 - x] = ch;
}

// ---------- 1. 经典城池（战役模式）----------
// FC 风格：紧凑砖墙簇、对称、基地 U 型保护、中央通道
function buildClassicLevel(n) {
  const g = borderSteel(blankGrid());
  const rnd = rndMaker(n * 73);
  const cx = COLS / 2 | 0;

  // === Row 2-3: 顶部敌人生成区下方 ===
  symRect(g, 4, 2, 3, 2, 'B');
  g[2][cx] = '.'; // 中央通道口

  // === Row 5-6: 第一排墙簇 ===
  symRect(g, 2, 5, 2, 2, 'B');
  symRect(g, 7, 5, 3, 2, 'B');
  symSet(g, 12, 5, 'S');

  // === Row 8-9: 第二排 ===
  symRect(g, 4, 8, 3, 2, 'B');
  symSet(g, 8, 8, 'S');

  // === Row 11-12: 中部隔墙（有缺口）===
  for (let x = 2; x < COLS - 2; x++) {
    if (x === cx - 2 || x === cx + 2) continue; // 中央缺口
    if (x === 8 || x === COLS - 9) { g[11][x] = 'S'; continue; }
    if ((x >= 4 && x <= 6) || (x >= COLS - 7 && x <= COLS - 5)) continue;
    g[11][x] = 'B';
  }

  // === Row 14-15: 中下部 ===
  symRect(g, 2, 14, 3, 2, 'B');
  symRect(g, 8, 14, 2, 2, 'B');
  symSet(g, 5, 15, 'S');

  // === Row 17-18: 近基地保护区 ===
  symRect(g, 3, 17, 3, 2, 'B');
  symSet(g, 6, 18, 'S');

  // === Row 20-21: 基地两侧 ===
  symRect(g, 2, 20, 4, 2, 'B');
  symSet(g, 6, 21, 'S');

  // === 草丛点缀 ===
  [[6, 3], [COLS - 7, 3], [3, 10], [COLS - 4, 10], [10, 16], [COLS - 11, 16]].forEach(([x, y]) => {
    if (g[y] && g[y][x] === '.') g[y][x] = 'T';
  });

  // === 随关卡增加难度 ===
  if (n >= 2) { symRect(g, 10, 6, 2, 1, 'B'); }
  if (n >= 3) { symSet(g, 11, 9, 'S'); }
  if (n >= 4) { symRect(g, 5, 13, 1, 1, 'B'); }
  if (n >= 5) {
    for (let i = 0; i < 3; i++) {
      const wx = 6 + Math.floor(rnd() * (COLS - 12));
      const wy = 6 + Math.floor(rnd() * 12);
      if (g[wy] && g[wy][wx] === '.') g[wy][wx] = 'W';
    }
  }
  if (n >= 6) {
    for (let i = 0; i < 4; i++) {
      const bx = 3 + Math.floor(rnd() * (COLS - 6));
      const by = 3 + Math.floor(rnd() * (ROWS - 6));
      if (g[by] && g[by][bx] === '.') g[by][bx] = 'B';
    }
  }
  if (n >= 7) {
    for (let i = 0; i < 3; i++) {
      const sx = 5 + Math.floor(rnd() * (COLS - 10));
      const sy = 5 + Math.floor(rnd() * (ROWS - 10));
      if (g[sy] && g[sy][sx] === '.') g[sy][sx] = 'S';
    }
  }

  // === 确保中央垂直通道畅通（row 1-22）===
  for (let y = 1; y < ROWS - 4; y++) {
    for (let dx = -1; dx <= 1; dx++) {
      const x = cx + dx;
      if (x > 0 && x < COLS - 1 && g[y][x] !== 'S') g[y][x] = '.';
    }
  }

  return g;
}

// ---------- 2. 开阔竞技（对战模式）----------
// FC 风格：四角掩体 + 紧凑散墙 + 中央小十字
function buildArena(variant) {
  const g = borderSteel(blankGrid());
  const rnd = rndMaker(12345);
  const cx = COLS / 2 | 0;
  const cy = ROWS / 2 | 0;

  // === 四角 2×2 掩体 ===
  [[3, 3], [COLS - 5, 3], [3, ROWS - 5], [COLS - 5, ROWS - 5]].forEach(([x, y]) => {
    rect(g, x, y, 2, 2, variant === 'cover' ? 'S' : 'B');
  });

  // === 上部墙簇 ===
  symRect(g, 6, 5, 2, 2, 'B');
  symRect(g, 10, 5, 2, 1, 'B');
  symSet(g, 8, 6, 'S');

  // === 中部散墙 ===
  symRect(g, 3, 9, 2, 1, 'B');
  symRect(g, 7, 9, 2, 2, 'B');
  symSet(g, 5, 10, 'S');

  // === 中央小十字 ===
  rect(g, cx - 3, cy - 1, 2, 1, 'B');
  rect(g, cx + 2, cy - 1, 2, 1, 'B');
  rect(g, cx - 1, cy - 3, 1, 2, 'B');
  rect(g, cx + 1, cy - 1, 1, 2, 'B');

  // === 中央战略钢墙 ===
  g[cy][cx] = 'S';

  // === 下部墙簇 ===
  symRect(g, 5, ROWS - 10, 2, 2, 'B');
  symRect(g, 9, ROWS - 9, 2, 1, 'B');
  symSet(g, 7, ROWS - 8, 'S');

  // === 侧翼墙 ===
  symRect(g, 2, 13, 1, 2, 'B');
  symRect(g, COLS - 3, 13, 1, 2, 'B');

  // === 草丛 ===
  [[8, 3], [COLS - 9, 3], [4, 16], [COLS - 5, 16], [12, 20], [COLS - 13, 20]].forEach(([x, y]) => {
    if (g[y] && g[y][x] === '.') g[y][x] = 'T';
  });

  // === 随机点缀 ===
  for (let i = 0; i < 4; i++) {
    const bx = 5 + Math.floor(rnd() * (COLS - 10));
    const by = 6 + Math.floor(rnd() * (ROWS - 12));
    if (g[by] && g[by][bx] === '.') g[by][bx] = 'B';
  }

  // 中央通道畅通
  for (let y = 1; y < ROWS - 1; y++) {
    if (g[y][cx] !== 'S') g[y][cx] = '.';
  }

  return g;
}

// ---------- 3. 死斗迷宫（迷宫模式）----------
// FC 风格：紧凑走廊 + 散布掩体 + 对角通道
function buildMaze() {
  const g = borderSteel(blankGrid());
  const cx = COLS / 2 | 0;
  const cy = ROWS / 2 | 0;

  // === 顶部区域 ===
  // 左上出生区 (3,3) 周围 L 型保护
  rect(g, 5, 2, 3, 1, 'B');
  rect(g, 5, 3, 1, 2, 'B');

  // 右上掩体
  rect(g, COLS - 8, 2, 3, 1, 'B');
  rect(g, COLS - 6, 3, 1, 2, 'B');

  // === 上部散墙 ===
  symRect(g, 3, 5, 2, 1, 'B');
  symRect(g, 7, 5, 2, 2, 'B');
  symSet(g, 5, 6, 'S');

  // === 中上区域 ===
  symRect(g, 4, 8, 2, 2, 'B');
  symRect(g, 8, 8, 2, 1, 'B');

  // === 中央周边 ===
  // 中心上方
  rect(g, cx - 5, cy - 4, 2, 1, 'B');
  rect(g, cx + 3, cy - 4, 2, 1, 'B');
  g[cy - 4][cx - 3] = 'S'; g[cy - 4][cx + 2] = 'S';
  // 中心下方
  rect(g, cx - 5, cy + 3, 2, 1, 'B');
  rect(g, cx + 3, cy + 3, 2, 1, 'B');
  g[cy + 3][cx - 3] = 'S'; g[cy + 3][cx + 2] = 'S';

  // === 中下区域 ===
  symRect(g, 5, cy + 5, 2, 2, 'B');
  symRect(g, 9, cy + 5, 1, 2, 'B');

  // === 下部出生区 ===
  // 右下出生区 (36,26) 保护
  rect(g, COLS - 8, ROWS - 4, 3, 1, 'B');
  rect(g, COLS - 6, ROWS - 5, 1, 2, 'B');

  // 左下掩体
  rect(g, 3, ROWS - 6, 1, 2, 'B');
  rect(g, 4, ROWS - 4, 3, 1, 'B');

  // === 侧翼墙簇 ===
  symRect(g, 2, 10, 1, 2, 'B');
  symRect(g, 2, 16, 1, 2, 'B');
  symSet(g, 2, 14, 'S');

  // === 对角走廊 ===
  // 左上 → 中央
  rect(g, 9, 7, 2, 1, 'B');
  rect(g, 12, 9, 1, 2, 'B');
  rect(g, 15, 11, 2, 1, 'B');

  // 中央 → 右下
  rect(g, cx + 4, cy + 5, 2, 1, 'B');
  rect(g, cx + 6, cy + 7, 1, 2, 'B');
  rect(g, COLS - 9, ROWS - 7, 1, 2, 'B');

  // 右上 → 左下（对称）
  rect(g, COLS - 11, 7, 2, 1, 'B');
  rect(g, COLS - 13, 9, 1, 2, 'B');
  rect(g, COLS - 16, 11, 2, 1, 'B');

  rect(g, cx - 6, cy + 5, 2, 1, 'B');
  rect(g, cx - 7, cy + 7, 1, 2, 'B');
  rect(g, 8, ROWS - 7, 1, 2, 'B');

  // === 草丛 ===
  [[10, 4], [COLS - 11, 4], [4, 13], [COLS - 5, 13], [12, 19], [COLS - 13, 19]].forEach(([x, y]) => {
    if (g[y] && g[y][x] === '.') g[y][x] = 'T';
  });

  // === 确保中央开阔 ===
  for (let y = cy - 2; y <= cy + 2; y++)
    for (let x = cx - 2; x <= cx + 2; x++)
      if (g[y]) g[y][x] = '.';

  // === 确保出生点畅通 ===
  for (let dy = -2; dy <= 2; dy++)
    for (let dx = -2; dx <= 2; dx++) {
      if (g[3 + dy]) g[3 + dy][3 + dx] = '.';
      if (g[ROWS - 4 + dy]) g[ROWS - 4 + dy][COLS - 4 + dx] = '.';
    }

  return g;
}

// ---------- 4. Boss 竞技场 ----------
// FC 风格：四角掩体 + 四周紧凑墙簇 + 中央开阔 Boss 区
function buildBossArena() {
  const g = borderSteel(blankGrid());
  const cx = COLS / 2 | 0;
  const cy = ROWS / 2 | 0;

  // === 四角 2×2 钢墙 ===
  [[4, 4], [COLS - 5, 4], [4, ROWS - 5], [COLS - 5, ROWS - 5]].forEach(([x, y]) => {
    rect(g, x, y, 2, 2, 'S');
  });

  // === 四角侧翼砖墙 ===
  rect(g, 6, 4, 2, 1, 'B');
  rect(g, COLS - 8, 4, 2, 1, 'B');
  rect(g, 6, ROWS - 5, 2, 1, 'B');
  rect(g, COLS - 8, ROWS - 5, 2, 1, 'B');

  // === 四周紧凑墙簇 ===
  // 顶部
  rect(g, cx - 6, 3, 2, 1, 'B');
  rect(g, cx + 4, 3, 2, 1, 'B');
  g[3][cx - 3] = 'S'; g[3][cx + 2] = 'S';

  // 底部
  rect(g, cx - 6, ROWS - 4, 2, 1, 'B');
  rect(g, cx + 4, ROWS - 4, 2, 1, 'B');
  g[ROWS - 4][cx - 3] = 'S'; g[ROWS - 4][cx + 2] = 'S';

  // 左侧
  rect(g, 3, cy - 3, 1, 2, 'B');
  rect(g, 3, cy + 2, 1, 2, 'B');
  g[cy][3] = 'S';

  // 右侧
  rect(g, COLS - 4, cy - 3, 1, 2, 'B');
  rect(g, COLS - 4, cy + 2, 1, 2, 'B');
  g[cy][COLS - 4] = 'S';

  // === 中央周围掩体（对角）===
  rect(g, cx - 5, cy - 5, 2, 1, 'B');
  rect(g, cx + 3, cy - 5, 2, 1, 'B');
  rect(g, cx - 5, cy + 4, 2, 1, 'B');
  rect(g, cx + 3, cy + 4, 2, 1, 'B');

  // 中央畅通
  for (let y = cy - 2; y <= cy + 2; y++)
    for (let x = cx - 2; x <= cx + 2; x++)
      if (g[y]) g[y][x] = '.';

  return g;
}

// ---------- 公共接口 ----------

export function makeCampaignLevel(n) {
  const g = buildClassicLevel(n);
  const cx = COLS / 2 | 0, cy = ROWS - 3;

  // 基地
  g[cy][cx] = 'H';
  for (let dy = -1; dy <= 0; dy++)
    for (let dx = -1; dx <= 1; dx++) {
      if (dx === 0 && dy === 0) continue;
      const x = cx + dx, y = cy + dy;
      if (y > 0 && y < ROWS - 1 && x > 0 && x < COLS - 1 && g[y][x] !== 'H') g[y][x] = 'B';
    }
  if (cy - 2 >= 0) { g[cy - 2][cx - 1] = 'S'; g[cy - 2][cx + 1] = 'S'; }

  // 敌方波次
  const baseCount = 5 + n * 2;
  const enemyWaves = [];
  const waveCount = 2 + (n >= 4 ? 1 : 0);
  for (let w = 0; w < waveCount; w++) {
    const tanks = [];
    let remaining = baseCount;
    const light = Math.floor(remaining * (0.5 - w * 0.1));
    remaining -= Math.max(0, light);
    const heavy = Math.floor(remaining * (0.2 + w * 0.05));
    remaining -= Math.max(0, heavy);
    if (light > 0) tanks.push({ cls: 'light', n: light });
    if (heavy > 0) tanks.push({ cls: 'heavy', n: heavy });
    if (remaining > 0) tanks.push({ cls: 'medium', n: remaining });
    if (n >= 3) tanks.push({ cls: 'striker', n: Math.min(2, w + 1) });
    enemyWaves.push({ tanks, spawnInterval: Math.max(0.7, 1.5 - n * 0.06) });
  }

  return {
    name: `战役 第 ${n} 关`,
    mode: 'campaign',
    grid: g,
    enemyWaves,
    playerSpawn: { x: (cx - 6) * 16, y: (ROWS - 4) * 16 },
    enemySpawns: [
      { x: 2 * 16, y: 2 * 16 },
      { x: (COLS - 3) * 16, y: 2 * 16 },
      { x: (COLS / 2 | 0) * 16, y: 2 * 16 },
    ],
    base: { x: cx * 16, y: cy * 16 },
    intensity: 1 + (n - 1) * 0.15,
    hasBoss: n >= 5,
  };
}

export function makeArena(variant = 'open') {
  return buildArena(variant);
}

export function makeMaze() {
  return buildMaze();
}

export function makeBossArena() {
  return buildBossArena();
}

// 出生点（对战）
export const ARENA_SPAWNS = [
  { x: 3 * 16, y: 3 * 16 },
  { x: (COLS - 4) * 16, y: 3 * 16 },
  { x: 3 * 16, y: (ROWS - 4) * 16 },
  { x: (COLS - 4) * 16, y: (ROWS - 4) * 16 },
];

export const CAMPAIGN_COUNT = 8;
