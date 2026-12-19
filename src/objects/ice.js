// Ice strip (T4).
//
// Room usage:
//   { type: 'ice', x: 8, y: 11, w: 5 }               // ice on top of the platform in row 12
//   { type: 'ice', x: 8, y: 11, w: 5, solid: true }  // thin floating ice ledge (no platform needed)
//
// Like every object, y is the row the player stands in, so the strip covers the top
// of the tile row below it (y + 1). The '~' tile is the other way to make ice.
// While standing on it the player keeps sliding (low deceleration).
import { HEX } from '../theme.js';

const STRIP_H = 7;
const SOLID_H = 10;

export default {
  type: 'ice',
  create(scene, def, ctx) {
    const { x, y } = ctx.toPx(def.x, def.y);
    const w = (def.w || 1) * ctx.tile;
    const h = def.solid ? SOLID_H : STRIP_H;

    const g = scene.add.graphics().setDepth(15);
    g.fillStyle(HEX.ice, 1).fillRect(x, y, w, h);
    g.lineStyle(2, 0xffffff, 0.85).lineBetween(x + 2, y + 2, x + w - 2, y + 2);
    // A few glints
    g.lineStyle(1, 0xffffff, 0.9);
    for (let gx = x + 9; gx < x + w - 6; gx += 23) g.lineBetween(gx, y + h - 2, gx + 4, y + 4);
    if (def.solid) g.lineStyle(1, 0x8fbfd0, 1).strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);

    if (def.solid) {
      // Solid floating ledge in the shared ice group (it collides and calls setOnIce already).
      const rect = scene.add.rectangle(x + w / 2, y + h / 2, w, h).setVisible(false);
      ctx.physicsGroups.ice.add(rect);
    }

    return { graphics: g, left: x, right: x + w, topY: y, destroy() { g.destroy(); } };
  },

  update(obj, scene, ctx) {
    const player = ctx.player;
    const body = player.body;
    if (!player.onGround) return;
    if (Math.abs(player.bottom - obj.topY) > 3) return;
    if (body.right <= obj.left || body.left >= obj.right) return;
    player.setOnIce();
  },
};
