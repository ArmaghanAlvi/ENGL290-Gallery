// The entrance's exit door (T2): a wooden door one third from the left with a red EXIT sign.
// Drawing only; the room file decides when it opens and what interacting does.
import Phaser from 'phaser';
import { WIDTH } from '../../config.js';
import { HEX, COLORS, makeText } from '../../theme.js';
import { seeded, sketchRoundedRect, sketchLine } from './sketch.js';

const DOOR_W = 54;
const DOOR_H = 84;

/**
 * @param {Phaser.Scene} scene
 * @param {number} floorY pixel y of the floor top
 */
export function createExitDoor(scene, floorY) {
  const centerX = Math.round(WIDTH / 3);
  const left = centerX - DOOR_W / 2;
  const top = floorY - DOOR_H;

  // Frame and the dark doorway behind the door (always drawn).
  const back = scene.add.graphics().setDepth(15);
  const rand = seeded(17);
  back.fillStyle(HEX.text, 1).fillRect(left, top, DOOR_W, DOOR_H);
  back.lineStyle(6, HEX.ground, 1).strokeRect(left - 3, top - 3, DOOR_W + 6, DOOR_H + 3);
  // Light spilling out of the doorway when open.
  const glow = scene.add.graphics().setDepth(15).setAlpha(0);
  glow.fillStyle(HEX.cream, 0.18).fillRect(left + 6, top + 8, DOOR_W - 12, DOOR_H - 8);

  // EXIT sign above the door.
  const signW = 64;
  const signH = 26;
  const sx = centerX - signW / 2;
  const sy = top - 14 - signH;
  sketchLine(back, centerX - 16, sy - 12, centerX - 16, sy, HEX.ground, 2, rand);
  sketchLine(back, centerX + 16, sy - 12, centerX + 16, sy, HEX.ground, 2, rand);
  sketchRoundedRect(back, sx, sy, signW, signH, { r: 4, fill: HEX.exit, line: HEX.text, rand });
  const signText = makeText(scene, centerX, sy + signH / 2, 'EXIT', { fontSize: '19px', color: COLORS.cream })
    .setOrigin(0.5).setDepth(16);

  // The door panel. It swings open by squashing towards its hinge (left edge).
  const panel = scene.add.container(left, top).setDepth(16);
  const pg = scene.add.graphics();
  pg.fillStyle(HEX.platform, 1).fillRect(0, 0, DOOR_W, DOOR_H);
  pg.lineStyle(2, HEX.ground, 1).strokeRect(1, 1, DOOR_W - 2, DOOR_H - 2);
  pg.lineStyle(2, HEX.ground, 0.7)
    .strokeRect(8, 8, DOOR_W - 16, DOOR_H / 2 - 12)
    .strokeRect(8, DOOR_H / 2 + 4, DOOR_W - 16, DOOR_H / 2 - 12);
  pg.fillStyle(HEX.accent, 1).fillCircle(DOOR_W - 10, DOOR_H / 2 + 2, 3.5);
  panel.add(pg);

  // Accent outline shown when the player is at the door.
  const highlight = scene.add.graphics().setDepth(17).setVisible(false);
  highlight.lineStyle(3, HEX.accent, 1).strokeRect(left - 6, top - 6, DOOR_W + 12, DOOR_H + 6);

  let open = false;
  let tween = null;

  const door = {
    centerX,
    floorY,
    bounds: new Phaser.Geom.Rectangle(left, top, DOOR_W, DOOR_H),
    get isOpen() { return open; },
    /** Swing the door open or shut. Returns a Promise when the swing finishes. */
    setOpen(v, duration = 180) {
      if (v === open) return Promise.resolve();
      open = v;
      if (tween) tween.stop();
      return new Promise((resolve) => {
        tween = scene.tweens.add({
          targets: panel,
          scaleX: v ? 0.18 : 1,
          duration,
          ease: 'Sine.InOut',
          onComplete: resolve,
          onStop: resolve,
        });
        scene.tweens.add({ targets: glow, alpha: v ? 1 : 0, duration });
      });
    },
    setHighlight(v) {
      highlight.setVisible(v);
    },
    destroy() {
      [back, glow, signText, panel, highlight].forEach((o) => o.destroy());
    },
  };
  return door;
}
