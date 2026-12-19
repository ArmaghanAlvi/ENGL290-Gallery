// Room 5: Classmates' Projects.
// Theme: the illusion of choice. Two paths both lead right: the floor, where a belt
// carries you along, and the ceiling, reached through a gravity orb. Either way you can
// get to the exhibit walkway (a lift from the floor, or an orb on the ceiling that drops
// you onto it). The first time the player walks off the right edge, they reappear at the
// left edge of this same room and the `classmates-loop` note opens. After that, a sign
// with the note stays by the left edge and the right edge works normally. Gentle: no
// penalty, just a short wink.
import { HEX, makeText, COLORS } from '../theme.js';
import { WIDTH } from '../config.js';
import OBJECT_TYPES from '../objects/index.js';

// Kept at module level so it survives the scene restart that goToRoom does.
let looped = false;
let showNoteOnArrival = false;

// A small arcade cabinet, standing on the floor at (px, floorY).
function drawCabinet(scene, px, floorY, screenColor) {
  const g = scene.add.graphics({ x: px, y: floorY }).setDepth(80);
  g.fillStyle(HEX.platform, 1).fillRect(-14, -56, 28, 56);
  g.lineStyle(2, HEX.ground, 1).strokeRect(-14, -56, 28, 56);
  g.fillStyle(HEX.text, 1).fillRect(-10, -50, 20, 16);
  g.fillStyle(screenColor, 0.9).fillRect(-8, -48, 16, 12);
  g.fillStyle(HEX.cream, 1).fillRect(-12, -30, 24, 6);
  g.fillStyle(HEX.exit, 1).fillCircle(-5, -27, 2.5);
  g.fillStyle(HEX.accent, 1).fillCircle(4, -27, 2.5);
  return g;
}

export default {
  id: 'classmates',
  tiles: [
    '............####################', // 0
    '................................', // 1
    '................................', // 2
    '................................', // 3
    '................................', // 4
    '................................', // 5
    '................................', // 6
    '................................', // 7
    '................................', // 8
    '..............=========.........', // 9
    '................................', // 10
    '................................', // 11
    '................................', // 12
    '................................', // 13
    '................................', // 14
    '................................', // 15
    '................................', // 16
    '################################', // 17
  ],
  objects: [
    // Lower path: the floor, where a belt carries you right whether you like it or not.
    { type: 'prop', x: 1, y: 16, draw: 'plant' },
    { type: 'conveyor', x: 8, y: 16, w: 11, speed: 1.5 },
    { type: 'prop', x: 27, y: 16, draw: 'lamp' },
    { type: 'prop', x: 30, y: 16, draw: 'box' },
    // A lift from the floor up to the walkway with the exhibit.
    { type: 'mover', x: 23, y: 15, w: 2, to: { x: 23, y: 9 }, period: 5, pause: 0.9 },
    // Upper path: hop into the orb and walk the ceiling instead. It leads right too.
    { type: 'flip', x: 12, y: 14 },
    { type: 'flip', x: 18, y: 1 },
    { type: 'flip', x: 28, y: 1 },
    // Walkway (row 9) with the exhibit on it.
    { type: 'prop', x: 20, y: 8, draw: 'plant' },
    { type: 'exhibit', x: 14, y: 8, w: 6, signId: 'classmates-exhibit', art: 'classmates' },
    { type: 'prop', x: 22, y: 8, draw: 'lamp' },
  ],
  spawn: { fromLeft: { x: 1, y: 16 }, fromRight: { x: 30, y: 16 } },

  onCreate(scene, api) {
    const floorY = 17 * 30;
    // Two arcade cabinets for the two classmates' games.
    drawCabinet(scene, 20.5 * 30, floorY, 0x7fc6a4);
    drawCabinet(scene, 22.5 * 30, floorY, 0xe8b04a);

    // A fork signpost: the upper path or the lower path. Both point right.
    const fork = scene.add.graphics({ x: 5.5 * 30, y: floorY }).setDepth(85);
    fork.fillStyle(HEX.ground, 1).fillRect(-2, -54, 4, 54);
    fork.fillStyle(HEX.cream, 1).fillRect(-2, -54, 30, 12).fillRect(-2, -38, 30, 12);
    fork.lineStyle(1.5, HEX.ground, 1).strokeRect(-2, -54, 30, 12).strokeRect(-2, -38, 30, 12);
    makeText(scene, 5.5 * 30 + 13, floorY - 48, '↑', { fontSize: '13px', color: COLORS.text }).setOrigin(0.5).setDepth(86);
    makeText(scene, 5.5 * 30 + 13, floorY - 32, '→', { fontSize: '13px', color: COLORS.text }).setOrigin(0.5).setDepth(86);

    if (looped) {
      // Leave the note by the left edge so it can be read again.
      OBJECT_TYPES.sign.create(scene, { type: 'sign', x: 2, y: 16, signId: 'classmates-loop' }, scene.ctx);
    }

    if (showNoteOnArrival) {
      showNoteOnArrival = false;
      // Wait for the fade-in, then open the note.
      scene.time.delayedCall(450, () => {
        if (!api.isBusy()) api.openSign('classmates-loop');
      });
    }
  },

  onUpdate(scene, api) {
    if (looped || api.isBusy()) return;
    // Catch the right edge just before the scene's own edge check sends the player to room 6.
    if (api.player.x > WIDTH) {
      looped = true;
      showNoteOnArrival = true;
      api.goToRoom(api.roomIndex, 'left');
    }
  },
};
