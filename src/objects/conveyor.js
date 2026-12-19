// Conveyor belt: a strip on top of a floor or platform that carries the player.
//
//   { type: 'conveyor', x, y, w: 6, speed: 2 }     // speed in tiles/s; negative = leftward
//   { type: 'conveyor', ..., id: 'belt' }          // `switch:belt` { on } reverses it while on
//
// Like other objects, y is the row the player stands in; the belt covers the top of
// row y + 1 (which should be solid).
import { HEX } from '../theme.js';

const BELT_H = 8;

export default {
  type: 'conveyor',
  create(scene, def, ctx) {
    const t = ctx.tile;
    const { x, y } = ctx.toPx(def.x, def.y);
    const w = (def.w || 3) * t;
    const g = scene.add.graphics().setDepth(16);
    const s = { g, x, y, w, speed: (def.speed ?? 2) * t, dir: 1, offset: 0 };
    if (def.id) ctx.api.on(`switch:${def.id}`, (data = {}) => { s.dir = data.on === false ? 1 : -1; });
    return s;
  },

  update(s, scene, ctx, time, delta) {
    const dt = delta / 1000;
    const v = s.speed * s.dir;
    s.offset = (s.offset + v * dt) % 16;
    const g = s.g;
    g.clear();
    g.fillStyle(0x4a4a4a, 1).fillRoundedRect(s.x, s.y, s.w, BELT_H, 4);
    g.lineStyle(2, HEX.ground, 1).strokeRoundedRect(s.x, s.y, s.w, BELT_H, 4);
    g.lineStyle(2, 0xd9d9d9, 0.8);
    for (let px = s.x + ((s.offset + 16) % 16); px < s.x + s.w - 6; px += 16) {
      const d = v >= 0 ? 4 : -4;
      g.lineBetween(px, s.y + 2, px + d, s.y + BELT_H / 2).lineBetween(px + d, s.y + BELT_H / 2, px, s.y + BELT_H - 2);
    }
    const player = ctx.player;
    const b = player.body;
    if (player.gravityDir !== 1 || !player.onGround || player.frozen || player.modalLock) return;
    if (Math.abs(b.bottom - s.y) > 3 || b.right <= s.x || b.left >= s.x + s.w) return;
    player.sprite.x += v * dt;
  },
};
