// Room 6: MITH (Maryland Institute for Technology in the Humanities).
// Theme: maintenance. The lift to the top shelf is broken: three gears are scattered
// around the room. One is at the top of a run of crumbling shelves off the archive
// pyramid, one floats beside the exhibit, and one is up crumbling shelves on the right.
// Crumbling shelves shake, drop, and come back a few seconds later. Bring all three gears
// back and the lift runs. Ride it up for the floppy disk (and O3), then carry the floppy
// down to the old computer on the desk; using it emits `switch:mith-computer`, which boots
// the screen (glow) and swaps the computer's sign from `mith-computer-off` to `mith-computer-on`.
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
    '................................', // 0
    '................................', // 1
    '................................', // 2
    '........................========', // 3
    '................................', // 4
    '................................', // 5
    '................................', // 6
    '................................', // 7
    '......===.......................', // 8
    '......===.......................', // 9
    '......===.......................', // 10
    '....=======.............===.....', // 11
    '....=======.....................', // 12
    '....=======.....................', // 13
    '..===========...............---.', // 14
    '..===========..======...........', // 15
    '..===========..======...........', // 16
    '################################', // 17
  ],
  objects: [
    // Left: a pyramid of archive boxes. R11 halfway up, O2 on top.
    { type: 'sign', x: 4, y: 10, signId: 'mith-r11' },
    { type: 'sign', x: 6, y: 7, signId: 'mith-o2' },
    // Required quote on the floor by the door.
    { type: 'sign', x: 0, y: 16, signId: 'mith-r2' },
    // From the top of the pyramid, crumbling shelves climb to the first gear. Don't linger.
    { type: 'crumble', x: 10, y: 7, w: 2 },
    { type: 'crumble', x: 13, y: 6, w: 2 },
    { type: 'crumble', x: 16, y: 5, w: 2 },
    { type: 'pickup', x: 17, y: 2, group: 'mith-gears', look: 'gear' },
    // Exhibit on a low dais (2 tiles up). The second gear floats beside it.
    { type: 'exhibit', x: 15, y: 14, w: 6, signId: 'mith-exhibit', art: 'mith' },
    { type: 'pickup', x: 13, y: 11, group: 'mith-gears', look: 'gear' },
    // The broken lift: it only runs once all three gears are back (maintenance!).
    { type: 'mover', x: 21, y: 15, w: 2, to: { x: 21, y: 3 }, period: 7, pause: 1, id: 'mith-gears', startsOn: false },
    // Right: steps up to R12, then crumbling shelves to the third gear.
    { type: 'sign', x: 25, y: 10, signId: 'mith-r12' },
    { type: 'crumble', x: 27, y: 8, w: 3 },
    { type: 'crumble', x: 30, y: 6, w: 2 },
    { type: 'pickup', x: 31, y: 4, group: 'mith-gears', look: 'gear' },
    // Top shelf (only the lift reaches it): the floppy disk and O3.
    { type: 'key', x: 29, y: 2, id: 'floppy', look: 'floppy' },
    { type: 'sign', x: 26, y: 2, signId: 'mith-o3' },
    { type: 'prop', x: 31, y: 2, draw: 'box' },
    // The old computer: lock on the desk (desk and CRT drawn in onCreate), its note sign beside it.
    { type: 'lock', x: 24, y: 16, keyId: 'floppy', target: 'mith-computer', id: 'mith-lock' },
    { type: 'sign', x: 27, y: 16, signId: 'mith-computer-off', id: 'mith-computer-sign' },
    { type: 'prop', x: 30, y: 16, draw: 'plant' },
    { type: 'prop', x: 13, y: 16, draw: 'lamp' },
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
