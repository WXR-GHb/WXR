// src/utils/pathfind.js
// BFS 网格寻路 + 路径缓存

import { COLS, ROWS } from '../data/config.js';

// isBlocked(x,y) 返回 true 表示不可通行
export function bfs(sx, sy, tx, ty, isBlocked, maxIter = 2000) {
  sx = sx | 0; sy = sy | 0; tx = tx | 0; ty = ty | 0;
  if (sx === tx && sy === ty) return [{ x: sx, y: sy }];
  const key = (x, y) => y * COLS + x;
  const visited = new Uint8Array(COLS * ROWS);
  const prev = new Int32Array(COLS * ROWS).fill(-1);
  const q = [key(sx, sy)];
  visited[key(sx, sy)] = 1;
  let iter = 0;
  const dirs = [[0, -1], [0, 1], [-1, 0], [1, 0]];
  let found = false;
  while (q.length && iter++ < maxIter) {
    const cur = q.shift();
    const cx = cur % COLS, cy = (cur / COLS) | 0;
    if (cx === tx && cy === ty) { found = true; break; }
    for (const [dx, dy] of dirs) {
      const nx = cx + dx, ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= COLS || ny >= ROWS) continue;
      const k = key(nx, ny);
      if (visited[k]) continue;
      if (isBlocked(nx, ny) && !(nx === tx && ny === ty)) continue;
      visited[k] = 1;
      prev[k] = cur;
      q.push(k);
    }
  }
  if (!found) return null;
  // 回溯
  const path = [];
  let cur = key(tx, ty);
  while (cur !== -1) {
    path.unshift({ x: cur % COLS, y: (cur / COLS) | 0 });
    cur = prev[cur];
  }
  return path;
}

// 路径缓存包装：同一目标/起点未变则复用
export class PathCache {
  constructor() { this.last = null; }
  get(sx, sy, tx, ty, isBlocked) {
    const sig = `${sx},${sy}->${tx},${ty}`;
    if (this.last && this.last.sig === sig) return this.last.path;
    const path = bfs(sx, sy, tx, ty, isBlocked);
    this.last = path ? { sig, path } : { sig, path: null };
    return this.last.path;
  }
  invalidate() { this.last = null; }
}
