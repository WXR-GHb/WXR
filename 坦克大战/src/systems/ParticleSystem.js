// src/systems/ParticleSystem.js
// 粒子生成辅助

import { Particle } from '../entities/Particle.js';
import { COLORS } from '../data/config.js';
import { rand } from '../utils/math.js';

export function spawnExplosion(particles, x, y, r = 16, color = COLORS.amber) {
  particles.push(new Particle(x, y, { kind: 'explosion', life: 0.5, r, color }));
  particles.push(new Particle(x, y, { kind: 'ring', life: 0.4, r: r * 1.6, color }));
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = rand(40, 160);
    particles.push(new Particle(x, y, {
      kind: 'spark', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: rand(0.3, 0.7), size: rand(1.5, 3), color, drag: 0.9,
    }));
  }
  // 烟雾
  for (let i = 0; i < 5; i++) {
    particles.push(new Particle(x, y, {
      kind: 'spark', vx: rand(-20, 20), vy: rand(-40, -10),
      life: rand(0.6, 1.2), size: rand(4, 7), color: 'rgba(120,120,140,0.5)', drag: 0.95,
    }));
  }
}

export function spawnSparks(particles, x, y, color = COLORS.cyan, n = 6) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = rand(30, 100);
    particles.push(new Particle(x, y, {
      kind: 'spark', vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
      life: rand(0.15, 0.35), size: rand(1, 2), color, drag: 0.9,
    }));
  }
}

export function spawnFloatText(particles, x, y, text, color = COLORS.green) {
  particles.push(new Particle(x, y, {
    kind: 'text', text, life: 0.9, color, vy: -40, drag: 1,
  }));
}

export function spawnMuzzle(particles, x, y, dir, color = COLORS.cyan) {
  const m = { U: [0, -1], D: [0, 1], L: [-1, 0], R: [1, 0] }[dir] || [0, -1];
  for (let i = 0; i < 3; i++) {
    particles.push(new Particle(x + m[0] * 8, y + m[1] * 8, {
      kind: 'spark', vx: m[0] * rand(20, 60) + rand(-20, 20), vy: m[1] * rand(20, 60) + rand(-20, 20),
      life: rand(0.1, 0.25), size: rand(1, 2.5), color, drag: 0.85,
    }));
  }
}
