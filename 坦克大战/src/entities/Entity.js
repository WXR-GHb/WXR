// src/entities/Entity.js
// 实体基类

let _id = 1;
export const nextId = () => _id++;

export class Entity {
  constructor(x, y, w, h) {
    this.id = nextId();
    this.type = 'entity';
    this.x = x; this.y = y;
    this.w = w; this.h = h;
    this.alive = true;
    this.prevX = x; this.prevY = y; // 渲染插值用
  }

  get cx() { return this.x + this.w / 2; }
  get cy() { return this.y + this.h / 2; }

  // AABB 盒
  box() { return { x: this.x, y: this.y, w: this.w, h: this.h }; }

  update(_dt) {}
  render(_ctx, _alpha) {}

  destroy() { this.alive = false; }
}
