// Key (T5): a floating item. Touch it to pick it up; it then rides above the
// stick figure's head. The player carries one key at a time (touching another key
// while holding one does nothing). A `lock` with the matching keyId uses it up.
//
//   { type: 'key', x, y, id: 'floppy', look?: 'key' | 'floppy' }
//
// x, y = the tile the key floats in. `id` is the keyId locks ask for.
// Keys are not carried between rooms: leave the room and the key goes back to its spot.
// A key that has been used on its lock stays gone (and the lock stays open) until reload.
import Phaser from 'phaser';
import { HEX } from '../theme.js';

const KEY_GOLD = 0xE5B93A;
// A soft glow behind floating keys so they read as collectible.

// Which key the player is holding, per room visit (the emitter is new each visit).
const held = new WeakMap();
// Key ids already used on a lock this page load.
export const usedKeys = new Set();

/** The key object the player holds in this scene, or null. */
export function heldKey(scene) {
  return held.get(scene.emitter) || null;
}

/** Use up the held key if its id matches. Returns true if it was used. */
export function useKey(scene, keyId) {
  const k = heldKey(scene);
  if (!k || k.keyId !== keyId) return false;
  held.delete(scene.emitter);
  usedKeys.add(keyId);
  k.__state.mode = 'used';
  scene.tweens.add({
    targets: k, scale: 0.2, alpha: 0, duration: 220, ease: 'Back.easeIn',
    onComplete: () => k.setVisible(false),
  });
  scene.emitter.emit('key:used', { id: keyId });
  return true;
}

function drawKey(g, look) {
  if (look === 'floppy') {
    g.fillStyle(0x3B6FB6, 1).fillRoundedRect(-9, -9, 18, 18, 2);
    g.lineStyle(1.5, HEX.ground, 1).strokeRoundedRect(-9, -9, 18, 18, 2);
    g.fillStyle(HEX.cream, 1).fillRect(-6, 1, 12, 7);
    g.fillStyle(0xBFC5CC, 1).fillRect(-4, -9, 8, 6);
    g.fillStyle(HEX.ground, 1).fillRect(1, -8, 2, 4);
    return;
  }
  // Classic key: round bow, shaft, two teeth.
  g.lineStyle(3, KEY_GOLD, 1).strokeCircle(-6, 0, 5);
  g.fillStyle(KEY_GOLD, 1).fillRect(-1, -1.5, 13, 3);
  g.fillRect(8, 1.5, 2.5, 4).fillRect(4, 1.5, 2.5, 3);
  g.lineStyle(1.2, HEX.ground, 0.9).strokeCircle(-6, 0, 7);
}

export default {
  type: 'key',
  create(scene, def, ctx) {
    const t = ctx.tile;
    const { x, y } = ctx.toPx(def.x, def.y);
    const homeX = x + t / 2;
    const homeY = y - t / 2;
    const c = scene.add.container(homeX, homeY).setDepth(400);
    const glow = scene.add.graphics();
    glow.fillStyle(0xFFF3A0, 0.35).fillCircle(0, 0, 14);
    c.add(glow);
    c.__glow = glow;
    const g = scene.add.graphics();
    drawKey(g, def.look);
    c.add(g);
    c.keyId = def.id;
    c.__state = { mode: 'floating', t0: Math.random() * 1000, homeX, homeY };
    if (!def.id) console.warn('[key] A key needs an id (the keyId its lock asks for).');
    if (usedKeys.has(def.id)) {
      c.__state.mode = 'used';
      c.setVisible(false);
    }
    c.isHeld = () => c.__state.mode === 'held';
    return c;
  },

  update(c, scene, ctx, time) {
    const s = c.__state;
    const p = ctx.player;
    if (s.mode === 'floating') {
      c.setPosition(s.homeX, s.homeY + Math.sin((time + s.t0) / 320) * 3);
      if (heldKey(scene) || !p.figure.container.visible) return;
      const pb = p.body;
      const kb = new Phaser.Geom.Rectangle(c.x - 10, c.y - 10, 20, 20);
      const pr = new Phaser.Geom.Rectangle(pb.x, pb.y, pb.width, pb.height);
      if (Phaser.Geom.Intersects.RectangleToRectangle(kb, pr)) {
        s.mode = 'held';
        c.__glow.setVisible(false);
        held.set(scene.emitter, c);
        scene.tweens.add({ targets: c, scale: { from: 1.4, to: 1 }, duration: 200, ease: 'Back.easeOut' });
        scene.emitter.emit('key:picked', { id: c.keyId });
      }
    } else if (s.mode === 'held') {
      // Ride above the head, lagging a little for a playful feel.
      const tx = p.x;
      const ty = p.headY - 14 + Math.sin(time / 260) * 1.5;
      c.x += (tx - c.x) * 0.35;
      c.y += (ty - c.y) * 0.35;
      c.setVisible(p.figure.container.visible);
    }
  },
};
