// Crumbling platform: shakes when you stand on it, drops away, and comes back a few
// seconds later (so you can never get stuck).
//
//   { type: 'crumble', x, y, w: 2 }                 // x, y = top-left tile; fills the top of row y
//   { type: 'crumble', x, y, w: 2, delay: 0.6 }     // seconds of shaking before it drops (default 0.5)
//
// It only drops while the player is standing on it, not when they hit it from below.
import { HEX } from '../theme.js';

const H = 14;
const RESPAWN_MS = 2600;
const CRACK = 0x2b1b0e;

export default {
  type: 'crumble',
  create(scene, def, ctx) {
    const t = ctx.tile;
    const w = (def.w || 2) * t;
    const x = def.x * t;
    const y = def.y * t;
    const g = scene.add.graphics({ x, y }).setDepth(58);
    g.fillStyle(0x9c7247, 1).fillRect(0, 0, w, H);
    g.lineStyle(2, HEX.ground, 1).strokeRect(1, 1, w - 2, H - 2);
    // Cracks so it reads as fragile.
    g.lineStyle(1.5, CRACK, 0.7);
    for (let cx = 10; cx < w - 6; cx += 19) g.lineBetween(cx, 2, cx + 4, 7).lineBetween(cx + 4, 7, cx + 1, H - 2);
    const rect = scene.add.rectangle(x + w / 2, y + H / 2, w, H).setVisible(false);
    scene.physics.add.existing(rect, true);
    ctx.addSolid(rect);
    return {
      g, rect, x, y, w, state: 'solid', since: 0, delay: (def.delay ?? 0.5) * 1000,
    };
  },

  update(s, scene, ctx, time) {
    const player = ctx.player;
    const pb = player.body;
    if (s.state === 'solid') {
      const onTop = player.onGround && player.gravityDir === 1 && Math.abs(pb.bottom - s.y) <= 3
        && pb.right > s.x + 1 && pb.left < s.x + s.w - 1;
      if (onTop) { s.state = 'shaking'; s.since = time; }
    } else if (s.state === 'shaking') {
      s.g.x = s.x + Math.sin(time / 18) * 1.8;
      if (time - s.since >= s.delay) {
        s.state = 'gone';
        s.since = time;
        s.rect.body.enable = false;
        s.g.x = s.x;
        scene.tweens.add({ targets: s.g, y: s.y + 40, alpha: 0, duration: 380, ease: 'Quad.easeIn' });
      }
    } else if (s.state === 'gone' && time - s.since >= RESPAWN_MS) {
      // Come back only once the player isn't in the way.
      const inside = pb.right > s.x && pb.left < s.x + s.w && pb.bottom > s.y && pb.top < s.y + H;
      if (inside) return;
      s.state = 'solid';
      s.rect.body.enable = true;
      scene.tweens.killTweensOf(s.g);
      s.g.setPosition(s.x, s.y).setAlpha(0);
      scene.tweens.add({ targets: s.g, alpha: 1, duration: 250 });
    }
  },
};
