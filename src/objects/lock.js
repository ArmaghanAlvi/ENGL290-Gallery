// Lock (T5): a padlock on a post. Interact while holding the key with the matching
// keyId: the key is used up and it emits `switch:<target>` with { on: true }.
//
//   { type: 'lock', x, y, keyId: 'floppy', target: 'door-id', color?, id? }
// `color` (see button.js) tints the padlock to match its door.
//
// Without the key the prompt reads "Need a key" and the lock wiggles on interact.
// Once opened it stays open (also when re-entering the room) until the page reloads.
import Phaser from 'phaser';
import { HEX } from '../theme.js';
import { switchColor } from './button.js';
import { heldKey, useKey, usedKeys } from './key.js';

export default {
  type: 'lock',
  create(scene, def, ctx) {
    const t = ctx.tile;
    const { x, y } = ctx.toPx(def.x, def.y);
    const cx = x + t / 2;
    const c = scene.add.container(cx, y).setDepth(140);
    const g = scene.add.graphics();
    c.add(g);
    const body = scene.add.container(0, -26);
    const lg = scene.add.graphics();
    body.add(lg);
    c.add(body);

    const caseColor = switchColor(def.color, 0xD9A520); // brass by default
    const state = { open: usedKeys.has(def.keyId), highlighted: false };
    const draw = () => {
      g.clear();
      g.fillStyle(HEX.ground, 1).fillRect(-2, -16, 4, 16).fillRect(-7, -2, 14, 2);
      lg.clear();
      // shackle: lifted and turned when open
      lg.lineStyle(3, HEX.ground, 1);
      if (state.open) {
        lg.beginPath();
        lg.arc(-2, -12, 6, Math.PI, Math.PI * 1.9, false);
        lg.strokePath();
        lg.lineBetween(-8, -12, -8, -6);
      } else {
        lg.beginPath();
        lg.arc(0, -6, 6, Math.PI, 0, false);
        lg.strokePath();
      }
      // case
      lg.fillStyle(state.highlighted ? HEX.accent : caseColor, 1).fillRoundedRect(-9, -6, 18, 15, 3);
      lg.lineStyle(2, HEX.ground, 1).strokeRoundedRect(-9, -6, 18, 15, 3);
      // keyhole
      if (!state.open) {
        lg.fillStyle(HEX.text, 1).fillCircle(0, 0, 2.2).fillRect(-1, 0, 2, 5);
      }
    };
    draw();

    const wiggle = () => {
      scene.tweens.add({ targets: body, angle: { from: -12, to: 12 }, duration: 60, yoyo: true, repeat: 2, onComplete: () => body.setAngle(0) });
    };
    const fire = (instant) => {
      if (def.target) ctx.api.emit(`switch:${def.target}`, { on: true, source: def.id || 'lock', instant });
    };

    const interactable = {
      getBounds: () => new Phaser.Geom.Rectangle(x, y - t * 1.5, t, t * 1.5),
      get label() {
        const k = heldKey(scene);
        return k && k.keyId === def.keyId ? 'Unlock: Enter/Space' : 'Need a key';
      },
      enabled: () => !state.open,
      onInteract: () => {
        if (useKey(scene, def.keyId)) {
          state.open = true;
          draw();
          scene.tweens.add({ targets: body, y: -30, duration: 120, yoyo: true });
          fire(false);
        } else {
          wiggle();
        }
      },
      setHighlight: (on) => { state.highlighted = on; draw(); },
      promptY: () => y - 46,
    };
    ctx.addInteractable(interactable);

    // Already unlocked earlier this page load: re-open its target once everything exists.
    if (state.open) scene.time.delayedCall(0, () => fire(true));

    c.isOpen = () => state.open;
    return c;
  },
};
