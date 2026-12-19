// Gravity orb: touch it to flip gravity. With flipped gravity the player falls up and
// walks on the ceiling (the stick figure is drawn upside down). Jump still means "away
// from the surface you stand on".
//
//   { type: 'flip', x, y }                  // toggles: normal -> flipped -> normal
//   { type: 'flip', x, y, mode: 'up' }      // only flips to the ceiling
//   { type: 'flip', x, y, mode: 'down' }    // only flips back to normal
//
// x, y = the tile the orb floats in (centered in it). The arrow on the orb shows which
// way it will send you. After a flip the orb needs the player to leave it before it can
// fire again. Gravity goes back to normal on room change and on respawn.
import { HEX } from '../theme.js';

// A purple outside the main palette so gravity orbs read as their own mechanic.
const ORB = 0x8e5cc4;
const ORB_LIGHT = 0xd9c2f5;
const R = 11;

export default {
  type: 'flip',
  create(scene, def, ctx) {
    const t = ctx.tile;
    const { x, y } = ctx.toPx(def.x, def.y);
    const cx = x + t / 2;
    const cy = y - t / 2;
    const mode = def.mode || 'toggle';
    const c = scene.add.container(cx, cy).setDepth(120);
    const halo = scene.add.circle(0, 0, R + 8, ORB, 0.18);
    const g = scene.add.graphics();
    c.add([halo, g]);
    scene.tweens.add({ targets: halo, scale: { from: 0.85, to: 1.2 }, alpha: { from: 0.25, to: 0.05 }, duration: 900, repeat: -1, ease: 'Sine.easeOut' });

    const s = { cx, cy, mode, armed: true, lastDir: 0, pulse: 0 };
    const draw = (dirToShow) => {
      g.clear();
      g.fillStyle(ORB, 1).fillCircle(0, 0, R);
      g.lineStyle(2, HEX.ground, 1).strokeCircle(0, 0, R);
      g.fillStyle(ORB_LIGHT, 1);
      // Arrow pointing where the orb will send you.
      if (dirToShow < 0) g.fillTriangle(-6, 2, 6, 2, 0, -8).fillRect(-2, 1, 4, 6);
      else g.fillTriangle(-6, -2, 6, -2, 0, 8).fillRect(-2, -7, 4, 6);
    };
    s.draw = draw;
    s.c = c;
    draw(mode === 'down' ? 1 : -1);
    return s;
  },

  update(s, scene, ctx, time) {
    const player = ctx.player;
    const b = player.body;
    // Gentle bob.
    s.c.y = s.cy + Math.sin(time / 380) * 2;
    const next = s.mode === 'up' ? -1 : s.mode === 'down' ? 1 : -player.gravityDir;
    if (next !== s.lastDir) { s.lastDir = next; s.draw(next); }

    const reach = R + 4; // a little generous, so a jump that grazes the orb counts
    const touching = b.right > s.cx - reach && b.left < s.cx + reach && b.bottom > s.cy - reach && b.top < s.cy + reach;
    if (!touching) { s.armed = true; return; }
    if (!s.armed || player.frozen || player.modalLock) return;
    s.armed = false;
    if (next === player.gravityDir) return;
    player.setGravityDir(next);
    // Give a small push the new way so the flip is clear.
    b.setVelocityY(-next * 60);
    scene.tweens.add({ targets: s.c, scale: { from: 1.4, to: 1 }, duration: 220, ease: 'Back.Out' });
  },
};
