// Moving platform: slides back and forth between its start and an end point, easing
// at each end and pausing there for a moment. It carries the player standing on it
// (Arcade Physics moves a rider with an immovable moving body).
//
//   { type: 'mover', x: 4, y: 12, w: 3, to: { x: 10, y: 12 } }
//   { type: 'mover', x: 4, y: 12, w: 2, to: { x: 4, y: 6 }, period: 4, pause: 0.6, phase: 0.5 }
//   { type: 'mover', ..., id: 'lift', startsOn: false }   // waits for `switch:lift` { on }
//
// x, y = top-left tile of the platform (it fills the top 12 px of row y, like a shelf
// in row y). `to` = where its top-left goes. `period` = seconds for a full round trip
// (default 5). `phase` 0..1 offsets the start. `pause` = seconds to wait at each end.
// `oneWay: true` lets the player jump up through it.
import { HEX } from '../theme.js';

const H = 12;
const RAIL = 0x6d6d6d;

export default {
  type: 'mover',
  create(scene, def, ctx) {
    const t = ctx.tile;
    const w = (def.w || 2) * t;
    const ax = def.x * t;
    const ay = def.y * t;
    const to = def.to || { x: def.x, y: def.y };
    const bx = to.x * t;
    const by = to.y * t;

    // Faint track so the player can see where it goes.
    const track = scene.add.graphics().setDepth(8);
    track.lineStyle(2, RAIL, 0.35);
    track.lineBetween(ax + w / 2, ay + H / 2, bx + w / 2, by + H / 2);
    track.fillStyle(RAIL, 0.45).fillCircle(ax + w / 2, ay + H / 2, 3).fillCircle(bx + w / 2, by + H / 2, 3);

    const rect = scene.add.rectangle(ax + w / 2, ay + H / 2, w, H, HEX.platform).setDepth(60);
    rect.setStrokeStyle(2, HEX.ground);
    scene.physics.add.existing(rect);
    const body = rect.body;
    body.setAllowGravity(false);
    body.setImmovable(true);
    if (def.oneWay) {
      body.checkCollision.down = false;
      body.checkCollision.left = false;
      body.checkCollision.right = false;
    }
    ctx.addSolid(rect);
    // Little bolts so it reads as a machine part.
    const bolts = scene.add.graphics().setDepth(61);

    const s = {
      rect, body, bolts, w, ax, ay, bx, by,
      period: (def.period || 5) * 1000,
      pause: (def.pause ?? 0.5) * 1000,
      clock: (def.phase || 0) * (def.period || 5) * 1000,
      running: def.startsOn !== false,
    };
    if (def.id) {
      ctx.api.on(`switch:${def.id}`, (data = {}) => {
        const on = data.on !== false;
        s.running = def.startsOn === false ? on : !on;
      });
    }
    return s;
  },

  update(s, scene, ctx, time, delta) {
    const dt = Math.max(1, delta) / 1000;
    if (s.running) s.clock += delta;
    // Position along the track, 0..1, easing and pausing at the ends.
    const move = Math.max(1, s.period / 2 - s.pause);
    const half = s.period / 2;
    const tt = ((s.clock % s.period) + s.period) % s.period;
    const local = tt % half;
    const along = Math.min(1, Math.max(0, (local - s.pause / 2) / move));
    const eased = (1 - Math.cos(Math.PI * along)) / 2;
    const k = tt < half ? eased : 1 - eased;
    const nx = s.ax + (s.bx - s.ax) * k;
    const ny = s.ay + (s.by - s.ay) * k;

    // Steer the body by velocity so collisions stay solid; carry the rider by the same step.
    const body = s.body;
    const curX = body.x;
    const curY = body.y;
    body.setVelocity((nx - curX) / dt, (ny - curY) / dt);
    // Arcade Physics carries a rider along with an immovable moving body (friction.x = 1).

    s.bolts.clear();
    s.bolts.fillStyle(HEX.cream, 0.9);
    s.bolts.fillCircle(curX + 6, curY + 6, 1.8).fillCircle(curX + s.w - 6, curY + 6, 1.8);
  },
};
