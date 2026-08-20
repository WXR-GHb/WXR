// src/entities/Item.js
// 道具实体

import { Entity } from './Entity.js';
import { ITEM_TYPES } from '../data/items.js';
import { CONFIG } from '../data/config.js';
import { drawItem } from '../core/AssetFactory.js';

export class Item extends Entity {
  constructor(kind, x, y) {
    super(x - 10, y - 10, 20, 20);
    this.type = 'item';
    this.kind = kind;
    this.life = CONFIG.item.lifeLife;
    this.maxLife = this.life;
    this.spin = 0;
  }

  update(dt) {
    this.spin += dt * 2;
    this.life -= dt;
    if (this.life <= 0) this.destroy();
  }

  render(ctx, _alpha) {
    const def = ITEM_TYPES[this.kind];
    const blink = this.life < 3 ? Math.floor(this.life * 6) % 2 === 0 : true;
    if (!blink) return;
    const bob = Math.sin(this.spin * 2) * 2;
    ctx.save();
    ctx.translate(0, bob);
    drawItem(ctx, this.cx, this.cy, 10, def.label, def.color);
    ctx.restore();
  }
}
