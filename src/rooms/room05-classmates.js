// Room 5: Classmates' Projects. Mechanic: portals.
// Theme: the illusion of choice. A wall splits the floor (a green portal pair gets you
// through it). The exhibit is in a sealed room at the top. Two portals
// on the floor look like a choice (blue to the left ledge, orange to the right ledge), but
// you need both: the purple portal into the exhibit room is on the left ledge, and the
// button that powers it is on the right ledge. The purple portal inside brings you back.
// The first time the player walks off the right edge, they reappear at the left edge of
// this same room and the `classmates-loop` note opens. After that, a sign with the note
// stays by the left edge and the right edge works normally. Gentle: no penalty, just a
// short wink.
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
    '............#..........#........', // 0
    '............#..........#........', // 1
    '............#..........#........', // 2
    '............#..........#........', // 3
    '............#..........#........', // 4
    '............#..........#........', // 5
    '............############........', // 6
    '................................', // 7
    '=======..................=======', // 8
    '................................', // 9
    '...............##...............', // 10
    '...............##...............', // 11
    '...............##...............', // 12
    '...............##...............', // 13
    '...............##...............', // 14
    '...............##...............', // 15
    '.....==........##.........==....', // 16
    '################################', // 17
  ],
  objects: [
    { type: 'prop', x: 1, y: 16, draw: 'plant' },
    { type: 'prop', x: 9, y: 16, draw: 'bench' },
    // A wall splits the floor; the green pair is the way through (both ways).
    { type: 'portal', x: 13, y: 16, id: 'green-a', to: 'green-b', color: 'green' },
    { type: 'portal', x: 18, y: 16, id: 'green-b', to: 'green-a', color: 'green' },
    { type: 'prop', x: 30, y: 16, draw: 'box' },
    // Two portals on low pedestals: "two choices". Blue goes to the left ledge, orange to the right.
    { type: 'portal', x: 6, y: 15, id: 'blue-a', to: 'blue-b', color: 'blue' },
    { type: 'portal', x: 1, y: 7, id: 'blue-b', to: 'blue-a', color: 'blue' },
    { type: 'portal', x: 26, y: 15, id: 'orange-a', to: 'orange-b', color: 'orange' },
    { type: 'portal', x: 30, y: 7, id: 'orange-b', to: 'orange-a', color: 'orange' },
    // The way into the sealed exhibit room starts on the LEFT ledge, but it's dark until the
    // button on the RIGHT ledge powers it: you need both "choices".
    { type: 'portal', x: 4, y: 7, id: 'purple-a', to: 'purple-b', color: 'purple', switchId: 'classmates-power', startsOn: false },
    { type: 'portal', x: 22, y: 5, id: 'purple-b', to: 'purple-a', color: 'purple', switchId: 'classmates-power', startsOn: false },
    { type: 'button', x: 27, y: 7, target: 'classmates-power', mode: 'toggle', color: 'purple' },
    { type: 'prop', x: 6, y: 7, draw: 'lamp' },
    { type: 'prop', x: 25, y: 7, draw: 'plant' },
    // The sealed exhibit room at the top.
    { type: 'prop', x: 13, y: 5, draw: 'plant' },
    { type: 'exhibit', x: 15, y: 5, w: 6, signId: 'classmates-exhibit', art: 'classmates' },
  ],
  spawn: { fromLeft: { x: 1, y: 16 }, fromRight: { x: 30, y: 16 } },

  onCreate(scene, api) {
    const floorY = 17 * 30;
    // Two arcade cabinets for the two classmates' games.
    drawCabinet(scene, 20.5 * 30, floorY, 0x7fc6a4);
    drawCabinet(scene, 22.5 * 30, floorY, 0xe8b04a);

    // A fork signpost: up-left or up-right. You'll need both.
    const fork = scene.add.graphics({ x: 11.5 * 30, y: floorY }).setDepth(85);
    fork.fillStyle(HEX.ground, 1).fillRect(-2, -54, 4, 54);
    fork.fillStyle(HEX.cream, 1).fillRect(-2, -54, 30, 12).fillRect(-2, -38, 30, 12);
    fork.lineStyle(1.5, HEX.ground, 1).strokeRect(-2, -54, 30, 12).strokeRect(-2, -38, 30, 12);
    makeText(scene, 11.5 * 30 + 13, floorY - 48, '↖', { fontSize: '13px', color: COLORS.text }).setOrigin(0.5).setDepth(86);
    makeText(scene, 11.5 * 30 + 13, floorY - 32, '↗', { fontSize: '13px', color: COLORS.text }).setOrigin(0.5).setDepth(86);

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
