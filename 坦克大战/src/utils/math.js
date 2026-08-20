// src/utils/math.js
// 向量/AABB/插值/随机 工具

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
export const dist = (ax, ay, bx, by) => Math.sqrt(dist2(ax, ay, bx, by));

// AABB 相交
export const aabb = (a, b) =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

// 线段 vs AABB（子弹扫掠），返回命中点或 null
export const segAABB = (x0, y0, x1, y1, box) => {
  // 简化：用DDA沿网格步进更准，这里用细分采样兜底
  const steps = Math.max(1, Math.ceil(dist(x0, y0, x1, y1) / 4));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    const px = lerp(x0, x1, t), py = lerp(y0, y1, t);
    if (px >= box.x && px <= box.x + box.w && py >= box.y && py <= box.y + box.h) {
      return { x: px, y: py };
    }
  }
  return null;
};

// 方向向量统一从 data/config.js 导入，这里不重复定义
export const opposite = (d) => ({ U: 'D', D: 'U', L: 'R', R: 'L' }[d]);

// 加权随机选择
export const weightedPick = (weights) => {
  const entries = Object.entries(weights);
  let total = 0;
  for (const [, w] of entries) total += w;
  let r = Math.random() * total;
  for (const [k, w] of entries) { r -= w; if (r <= 0) return k; }
  return entries[0][0];
};

export const rand = (a, b) => a + Math.random() * (b - a);
export const randInt = (a, b) => Math.floor(rand(a, b + 1));
export const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
