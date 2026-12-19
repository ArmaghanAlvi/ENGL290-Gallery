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
    // Start exactly on the track.
    const p0 = position(s, s.clock);
    body.reset(p0.x + w / 2, p0.y + H / 2);

    if (def.id) {
      ctx.api.on(`switch:${def.id}`, (data = {}) => {
        const on = data.on !== false;
        s.running = def.startsOn === false ? on : !on;
      });
    }

    // Drive the platform from the physics steps (fixed 60/s), not from screen frames. On a
    // 120 Hz screen half the frames have no physics step, and setting velocity per frame
    // made the platform lurch back and forth.
    const player = ctx.player;
    const onStep = (stepSec) => {
      const stepMs = stepSec * 1000;
      if (s.running) s.clock += stepMs;
      const next = position(s, s.clock + (s.running ? stepMs : 0));
      const vx = (next.x - body.x) / stepSec;
      const vy = (next.y - body.y) / stepSec;
      body.setVelocity(vx, vy);
      // Keep a rider glued on: when the platform is about to move down, the rider moves
      // down with it instead of dropping off and landing again every step (which looked
      // like constant little jumps).
      const pb = player.body;
      const overX = pb.right > body.x + 1 && pb.left < body.x + w - 1;
      if (overX && player.gravityDir === 1 && Math.abs(pb.bottom - body.y) <= 3 && pb.velocity.y >= 0 && vy > 0) {
        pb.velocity.y = Math.max(pb.velocity.y, vy);
      }
    };
    const world = scene.physics.world;
    world.on('worldstep', onStep);
    scene.events.once('shutdown', () => world.off('worldstep', onStep));
    return s;
  },

  update(s) {
    const x = s.body.x;
    const y = s.body.y;
    s.bolts.clear();
    s.bolts.fillStyle(HEX.cream, 0.9);
    s.bolts.fillCircle(x + 6, y + 6, 1.8).fillCircle(x + s.w - 6, y + 6, 1.8);
  },
};

// Top-left of the platform (px) at a given clock (ms): eases and pauses at each end.
function position(s, clock) {
  const half = s.period / 2;
  const move = Math.max(1, half - s.pause);
  const tt = ((clock % s.period) + s.period) % s.period;
  const local = tt % half;
  const along = Math.min(1, Math.max(0, (local - s.pause / 2) / move));
  const eased = (1 - Math.cos(Math.PI * along)) / 2;
  const k = tt < half ? eased : 1 - eased;
  return { x: s.ax + (s.bx - s.ax) * k, y: s.ay + (s.by - s.ay) * k };
}
