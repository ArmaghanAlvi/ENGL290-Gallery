// Room 6: MITH (Maryland Institute for Technology in the Humanities) (T8).
// Theme: maintenance. A floppy disk key waits on an easy upper-left ledge. The
// lock is an old computer on a desk; using the floppy on it emits
// `switch:mith-computer`, which boots the screen (glow) and swaps the computer's
// sign from `mith-computer-off` to `mith-computer-on`. R2, R11, R12 are on the floor.
import { HEX } from '../theme.js';

// Kept at module level so the computer stays on if the player leaves and comes back.
let computerOn = false;

const DESK_X = 24.5 * 30; // center of the desk/computer (columns 23-26)
const FLOOR_Y = 17 * 30;

function drawDesk(g) {
  g.clear();
  g.fillStyle(HEX.platform, 1).fillRect(-45, -32, 90, 8);
  g.fillRect(-41, -24, 6, 24).fillRect(35, -24, 6, 24);
  g.lineStyle(1.5, HEX.ground, 1).strokeRect(-45, -32, 90, 8);
}

function drawComputer(g, on) {
  g.clear();
  // CRT body
  g.fillStyle(HEX.cream, 1).fillRoundedRect(-22, -72, 44, 38, 4);
  g.lineStyle(2, HEX.ground, 1).strokeRoundedRect(-22, -72, 44, 38, 4);
  // screen
  g.fillStyle(on ? 0x2f5d3a : HEX.text, 1).fillRect(-16, -67, 32, 24);
  if (on) {
    g.lineStyle(2, 0xa8f0b0, 1);
    g.lineBetween(-12, -61, 6, -61).lineBetween(-12, -55, 10, -55).lineBetween(-12, -49, -2, -49);
  }
  // floppy slot + stand
  g.fillStyle(HEX.ground, 1).fillRect(4, -40, 12, 2).fillRect(-6, -34, 12, 2);
  // keyboard
  g.fillStyle(HEX.cream, 1).fillRect(-26, -36, 18, 4);
  g.lineStyle(1, HEX.ground, 1).strokeRect(-26, -36, 18, 4);
}

export default {
  id: 'mith',
  tiles: [
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '................................',
    '......===.......................',
    '......===................-----..',
    '......===.......................',
    '....=======.....................',
    '....=======..........---........',
    '....=======.....................',
    '..===========...................',
    '..===========..======...........',
    '..===========..======...........',
    '################################',
  ],
  objects: [
    // Left: a pyramid of archive boxes, climbable from both sides. The floppy waits on top.
    { type: 'key', x: 7, y: 6, id: 'floppy', look: 'floppy' },
    { type: 'sign', x: 6, y: 7, signId: 'mith-o2' },
    // Required quotes on easy ground.
    { type: 'sign', x: 0, y: 16, signId: 'mith-r2' },
    { type: 'sign', x: 13, y: 16, signId: 'mith-r11' },
    // Exhibit on a low dais (2 tiles up).
    { type: 'exhibit', x: 15, y: 14, w: 6, signId: 'mith-exhibit', art: 'mith' },
    { type: 'sign', x: 21, y: 16, signId: 'mith-r12' },
    // The old computer: lock on the desk (desk and CRT drawn in onCreate), its note sign beside it.
    { type: 'lock', x: 24, y: 16, keyId: 'floppy', target: 'mith-computer', id: 'mith-lock' },
    { type: 'sign', x: 27, y: 16, signId: 'mith-computer-off', id: 'mith-computer-sign' },
    { type: 'prop', x: 29, y: 16, draw: 'plant' },
    // Upper right: the other Optional quote, up two floating shelves.
    { type: 'prop', x: 22, y: 11, draw: 'notebook' },
    { type: 'sign', x: 27, y: 8, signId: 'mith-o3' },
  ],
  spawn: { fromLeft: { x: 1, y: 16 }, fromRight: { x: 30, y: 16 } },

  onCreate(scene, api) {
    // Colored labels on the archive boxes of the pyramid (columns 2-12), like a storage room.
    const labels = scene.add.graphics().setDepth(12);
    const labelColors = [0x4f7fb0, HEX.exit, 0x3f8a4a, 0xe8c24a, HEX.accent];
    const boxes = [[2, 14], [4, 11], [6, 8], [7, 11], [9, 11], [11, 14], [4, 14], [9, 14], [6, 14], [7, 8]];
    boxes.forEach(([c, r], i) => {
      labels.fillStyle(labelColors[i % labelColors.length], 0.85).fillRect(c * 30 + 8, r * 30 + 10, 22, 9);
      labels.lineStyle(1, HEX.cream, 0.9).strokeRect(c * 30 + 8, r * 30 + 10, 22, 9);
    });

    // The computer itself is the lock: hide the padlock drawing, keep its interaction
    // (prompt, "Need a key", using the floppy) on the computer's tile.
    const lock = api.getObject('mith-lock');
    if (lock && lock.setVisible) lock.setVisible(false);

    const desk = scene.add.graphics({ x: DESK_X, y: FLOOR_Y }).setDepth(70);
    drawDesk(desk);
    const glow = scene.add.graphics({ x: DESK_X, y: FLOOR_Y }).setDepth(71);
    glow.fillStyle(0xa8f0b0, 0.18).fillCircle(0, -55, 46);
    glow.fillStyle(0xa8f0b0, 0.22).fillCircle(0, -55, 30);
    const computer = scene.add.graphics({ x: DESK_X, y: FLOOR_Y }).setDepth(72);

    const setOn = (on, animate) => {
      computerOn = on;
      drawComputer(computer, on);
      glow.setVisible(on);
      if (on && animate) {
        glow.setAlpha(0);
        scene.tweens.add({ targets: glow, alpha: 1, duration: 600, ease: 'Sine.Out' });
      }
      if (on) {
        scene.tweens.add({ targets: glow, scale: { from: 1, to: 1.06 }, duration: 1400, yoyo: true, repeat: -1, ease: 'Sine.InOut', delay: animate ? 600 : 0 });
      }
      const sign = api.getObject('mith-computer-sign');
      if (sign && sign.setSignId) sign.setSignId(on ? 'mith-computer-on' : 'mith-computer-off');
    };
    setOn(computerOn, false);

    api.on('switch:mith-computer', ({ on } = {}) => {
      if (on === false || computerOn) return;
      setOn(true, true);
      // Show what happened right away.
      scene.time.delayedCall(700, () => {
        if (!api.isBusy()) api.openSign('mith-computer-on');
      });
    });
  },
};
