// Fan (T4).
//
// Room usage:
//   { type: 'fan', x: 25, y: 16, height: 6 }        // gust 6 tiles tall, base 1 tile wide
//   { type: 'fan', x: 25, y: 16, height: 8, w: 2 }  // base 2 tiles wide
//
// The base sits on the floor of row y + 1. It is not solid: walking into the fan
// (or falling into the column) catches the player. Inside the gust column the player is pushed up, rises to the top of the gust
// and hovers there (no shooting past). With no left/right input the gust drifts the player
// to the column's center, so standing in it always lifts you; holding left or right steers
// out of the column at any height (jumping out works too). Holding Down (S / Arrow Down) lets
// go of the gust at any height.
// `height` is measured in tiles from the floor the fan stands on.
// The double jump is restored while in the gust, so the player can hop off the top.
import { HEX } from '../theme.js';
import { PHYS } from '../config.js';

const BASE_H = 12;
// Air gets its own pale sky color (outside the main palette) so the gust reads clearly.
const WIND = 0xdff3ff;
const GRILLE = 0x8fc7e0;
const RISE_SPEED = 240; // max upward speed in the gust, px/s
const SINK_SPEED = 70; // max downward speed just above the gust top
const SPRING = 4; // desired vy per px of distance from the gust top
const GAIN = 9; // how fast velocity is steered toward the desired one
const MAX_STEER = 2600; // px/s^2
const HOLD_PULL = 6; // vx per px of distance from the column center while rising
const HOLD_MAX = 120; // max sideways speed while held in the column
const FREE_ZONE = 20;
const CATCH_MS = 280;
const JUMP_FREE_MS = 320; // after a jump in the gust, it lets go this long // after entering, the gust holds you this long even while steering // within this many px of the gust top the player is free to move sideways

export default {
  type: 'fan',
  create(scene, def, ctx) {
    const { x, y } = ctx.toPx(def.x, def.y);
    const w = (def.w || 1) * ctx.tile;
    const height = def.height ?? 6;
    const topY = y - height * ctx.tile;

    const g = scene.add.graphics().setDepth(90);
    const lines = [];
    const n = Math.max(3, Math.round(w / 9));
    for (let i = 0; i < n * 2; i++) {
      lines.push({
        x: x + 6 + ((i % n) + 0.5) * ((w - 12) / n),
        t: (i / (n * 2)) + Math.random() * 0.1,
        len: 10 + Math.random() * 8,
      });
    }

    const state = {
      g, left: x, right: x + w, w, floorY: y, topY, gustBottom: y, lines, spin: 0,
    };
    const obj = { graphics: g, state, destroy() { g.destroy(); } };
    draw(state, 0);
    return obj;
  },

  update(obj, scene, ctx, time, delta) {
    const s = obj.state;
    const dt = delta / 1000;
    s.spin += dt * 14;
    for (const l of s.lines) {
      l.t += dt * 0.9;
      if (l.t > 1) { l.t -= 1; l.len = 10 + Math.random() * 8; }
    }
    draw(s, time);

    const player = ctx.player;
    const body = player.body;
    const inX = body.right > s.left + 2 && body.left < s.right - 2;
    // Gust reaches a little above the top so hovering is stable. The target is
    // 6 px above the top line so the feet settle level with it (one-frame force lag).
    const inY = player.bottom <= s.gustBottom + 2 && player.bottom >= s.topY - 24;
    if (!inX || !inY) { s.inside = false; return; }
    if (!s.inside) { s.inside = true; s.enteredAt = time; }
    if (player.input.isDown('down') || player.gravityDir !== 1) return; // let go of the gust
    // A jump inside the gust (the double jump is restored here) gets a moment free of it,
    // so you can hop up from the top of the gust.
    if (body.velocity.y < -RISE_SPEED - 20) s.freeUntil = time + JUMP_FREE_MS;
    if (time < (s.freeUntil || 0)) return;

    // Rising: keep the player in the column, drifting toward its center, so a player
    // who walks straight through is still carried up. Near the top they move freely.
    const steering = player.input.isDown('left') || player.input.isDown('right');
    if (player.bottom > s.topY + FREE_ZONE && !player.frozen && !player.modalLock) {
      // Only pull toward the center when the player isn't steering, so they can leave mid-gust.
      // (A short grab right after entering, so walking into the fan still lifts you.)
      if (!steering || time - s.enteredAt < CATCH_MS) {
        const cx = (s.left + s.right) / 2;
        const vx = Math.max(-HOLD_MAX, Math.min(HOLD_MAX, (cx - player.x) * HOLD_PULL));
        body.setVelocityX(vx);
      }
      // Start rising at once instead of easing off the floor.
      if (body.velocity.y > -RISE_SPEED * 0.6) body.setVelocityY(Math.min(body.velocity.y, -RISE_SPEED * 0.6));
    }

    const desired = Math.max(-RISE_SPEED, Math.min(SINK_SPEED, (s.topY - 6 - player.bottom) * SPRING));
    const steer = Math.max(-MAX_STEER, Math.min(MAX_STEER, (desired - body.velocity.y) * GAIN));
    // Cancel gravity and steer toward the desired speed (applied by Player next frame).
    player.externalForceY += -PHYS.gravity + steer;
    player.restoreDoubleJump();
  },
};

function draw(s, time) {
  const g = s.g;
  g.clear();
  // Wind lines: rise from the base to the gust top and fade out.
  const span = s.gustBottom - BASE_H - s.topY;
  for (const l of s.lines) {
    const yb = s.gustBottom - BASE_H - l.t * span;
    const yt = Math.max(s.topY, yb - l.len);
    const alpha = 0.55 * Math.sin(Math.PI * Math.min(1, l.t));
    g.lineStyle(2, WIND, alpha).lineBetween(l.x, yb, l.x, yt);
  }
  // Faint dashed marker at the gust top.
  g.lineStyle(1, WIND, 0.45);
  for (let x = s.left + 2; x < s.right - 2; x += 8) g.lineBetween(x, s.topY, Math.min(x + 4, s.right - 2), s.topY);
  // Housing
  const bx = s.left + 2;
  const bw = s.w - 4;
  const by = s.floorY - BASE_H;
  g.fillStyle(HEX.platform, 1).fillRect(bx, by, bw, BASE_H);
  g.lineStyle(2, HEX.ground, 1).strokeRect(bx, by, bw, BASE_H);
  // Spinning blades seen from the side: a grille whose bars slide.
  g.lineStyle(2, GRILLE, 1);
  const bars = Math.max(2, Math.round(bw / 8));
  for (let i = 0; i < bars; i++) {
    const p = ((i + s.spin) % bars) / bars;
    const bxp = bx + 3 + p * (bw - 6);
    g.lineBetween(bxp, by + 3, bxp, by + BASE_H - 3);
  }
}
