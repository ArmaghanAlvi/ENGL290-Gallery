// Bounce pad (T4).
//
// Room usage:
//   { type: 'bounce', x: 20, y: 16 }            // launches about 6 tiles up
//   { type: 'bounce', x: 20, y: 16, power: 4 }  // power = launch height in tiles
//
// The pad is 1 tile wide and sits on the floor of row y + 1 (like every object).
// Landing on it or walking onto it launches the player and restores the double jump.
// It is not solid: it is a thin springy pad drawn on top of the floor.
import { HEX } from '../theme.js';
import { PHYS } from '../config.js';

const PAD_H = 9;
// Mechanics get their own small accent colors (outside the main palette) so they read as objects.
const PAD_COLOR = 0x4fae6a; // spring green
const PAD_SHINE = 0xb8f0c4;
const COOLDOWN_MS = 180;

export default {
  type: 'bounce',
  create(scene, def, ctx) {
    const { x, y } = ctx.toPx(def.x, def.y);
    const w = ctx.tile;
    const power = def.power ?? 6;
    // Small extra so the player's feet clear a ledge exactly `power` tiles up.
    const launchV = Math.sqrt(2 * PHYS.gravity * (power * ctx.tile + 8));

    // Container origin is the pad's bottom center, so scaleY squashes toward the floor.
    const c = scene.add.container(x + w / 2, y).setDepth(90);
    const g = scene.add.graphics();
    // Spring coils
    g.lineStyle(2, HEX.ground, 1);
    g.beginPath();
    g.moveTo(-9, 0);
    for (let i = 0; i < 4; i++) g.lineTo(i % 2 ? -9 : 9, -2 - i * 1.5);
    g.strokePath();
    // Pad top
    g.fillStyle(PAD_COLOR, 1).fillRoundedRect(-w / 2 + 2, -PAD_H, w - 4, 5, 2);
    g.lineStyle(2, HEX.ground, 1).strokeRoundedRect(-w / 2 + 2, -PAD_H, w - 4, 5, 2);
    g.lineStyle(1, PAD_SHINE, 1).lineBetween(-w / 2 + 6, -PAD_H + 1.5, w / 2 - 8, -PAD_H + 1.5);
    c.add(g);

    c.setData('bounce', {
      left: x, right: x + w, floorY: y, launchV, lastAt: -Infinity, boosted: false,
    });
    return c;
  },

  update(c, scene, ctx, time) {
    const s = c.getData('bounce');
    const player = ctx.player;
    const body = player.body;

    // While launched faster than the normal fall cap, lift the cap; put it back on the way down.
    if (s.boosted && (body.velocity.y >= 0 || player.onGround)) {
      body.maxVelocity.y = PHYS.maxFall;
      s.boosted = false;
    }

    if (player.frozen || player.gravityDir !== 1 || time - s.lastAt < COOLDOWN_MS) return;
    const overlapX = body.right > s.left + 3 && body.left < s.right - 3;
    const feetOnPad = player.bottom >= s.floorY - PAD_H - 2 && player.bottom <= s.floorY + 2;
    if (!overlapX || !feetOnPad || body.velocity.y < 0) return;

    s.lastAt = time;
    s.boosted = true;
    body.maxVelocity.y = Math.max(PHYS.maxFall, s.launchV);
    body.setVelocityY(-s.launchV);
    player.restoreDoubleJump();
    // Don't let a coyote-time jump right after the launch replace it with a smaller jump.
    player.lastGroundedAt = -Infinity;

    scene.tweens.killTweensOf(c);
    c.scaleY = 1;
    scene.tweens.add({
      targets: c, scaleY: 0.45, scaleX: 1.15, duration: 60, yoyo: true, ease: 'Quad.easeOut',
      onComplete: () => { c.scaleX = 1; c.scaleY = 1; },
    });
  },
};
