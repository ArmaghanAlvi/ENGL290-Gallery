// Switch block: a solid block that a button, lock or pickup set can turn on or off.
// When "off" it shows as a dashed outline you can walk through.
//
//   { type: 'block', x, y, w: 3, h: 1, id: 'red', color: 'red' }                  // starts solid
//   { type: 'block', x, y, w: 3, h: 1, id: 'red', color: 'red', startsOn: false } // starts as an outline
//
//   { type: 'block', x, y, w: 6, id: 'path', oneWay: true, startsOn: false }      // thin shelf you can jump up through
//
// x, y = top-left tile. Listens for `switch:<id>` { on }: on = true flips it away from its
// starting state, on = false puts it back (same as doors). Several blocks can share an id.
// If the player is inside it when it should turn solid, it waits until they step out.
import { HEX } from '../theme.js';
import { switchColor } from './button.js';

export default {
  type: 'block',
  create(scene, def, ctx) {
    const t = ctx.tile;
    const w = (def.w || 1) * t;
    const h = def.oneWay ? 10 : (def.h || 1) * t;
    const x = def.x * t;
    const y = def.y * t;
    const color = switchColor(def.color, HEX.accent);
    const startsOn = def.startsOn !== false;
    const g = scene.add.graphics().setDepth(55);
    const rect = scene.add.rectangle(x + w / 2, y + h / 2, w, h).setVisible(false);
    scene.physics.add.existing(rect, true);
    if (def.oneWay) {
      rect.body.checkCollision.down = false;
      rect.body.checkCollision.left = false;
      rect.body.checkCollision.right = false;
    }
    ctx.addSolid(rect);

    const s = { g, rect, x, y, w, h, color, solid: startsOn, want: startsOn, pop: 0 };
    s.draw = () => {
      g.clear();
      if (s.solid) {
        g.fillStyle(color, 1).fillRect(x, y, w, h);
        g.lineStyle(2, HEX.ground, 1);
        if (def.oneWay) {
          g.strokeRect(x + 1, y + 1, w - 2, h - 2);
        } else {
          for (let cx = x; cx < x + w; cx += t) for (let cy = y; cy < y + h; cy += t) g.strokeRect(cx + 1, cy + 1, t - 2, t - 2);
          g.lineStyle(2, 0xffffff, 0.35);
          for (let cx = x; cx < x + w; cx += t) g.lineBetween(cx + 5, y + 5, cx + t - 8, y + 5);
        }
      } else {
        g.lineStyle(2, color, 0.7);
        const dash = (x1, y1, x2, y2) => {
          const len = Math.hypot(x2 - x1, y2 - y1);
          for (let d = 0; d < len; d += 10) {
            const a = d / len;
            const b2 = Math.min(1, (d + 5) / len);
            g.lineBetween(x1 + (x2 - x1) * a, y1 + (y2 - y1) * a, x1 + (x2 - x1) * b2, y1 + (y2 - y1) * b2);
          }
        };
        dash(x + 1, y + 1, x + w - 1, y + 1);
        dash(x + w - 1, y + 1, x + w - 1, y + h - 1);
        dash(x + w - 1, y + h - 1, x + 1, y + h - 1);
        dash(x + 1, y + h - 1, x + 1, y + 1);
        g.fillStyle(color, 0.12).fillRect(x, y, w, h);
      }
    };
    s.apply = (solid) => {
      s.want = solid;
      if (solid === s.solid) return;
      if (solid) {
        const pb = ctx.player.body;
        const inside = pb.right > x && pb.left < x + w && pb.bottom > y && pb.top < y + h;
        if (inside) return; // retried in update()
      }
      s.solid = solid;
      rect.body.enable = solid;
      s.draw();
      g.setAlpha(0.4);
      scene.tweens.add({ targets: g, alpha: 1, duration: 180 });
    };
    rect.body.enable = startsOn;
    s.draw();
    if (def.id) {
      ctx.api.on(`switch:${def.id}`, (data = {}) => {
        const on = data.on !== false;
        s.apply(startsOn ? !on : on);
      });
    }
    return s;
  },

  update(s) {
    if (s.want !== s.solid) s.apply(s.want);
  },
};
