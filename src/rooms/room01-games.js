// Room 1: Games & Play.
// "Changing one rule changes the game": the Commons button on the floor flips the rule
// sign between "sabotage allowed" (text) and "hurting others costs you" (altText). The
// rule also rebuilds the room: red blocks are solid under the sabotage rule, green
// blocks under the cooperative rule. The exhibit (top middle) is only reachable up the
// green stairs, O6 (top left) only up the red ones. The cooperative rule also opens the
// alcove door (O5 inside). A lift runs from the exhibit platform to the alcove roof (O7).
import { HEX } from '../theme.js';

export default {
  id: 'games',
  tiles: [
    '................................', // 0
    '................................', // 1
    '................................', // 2
    '................................', // 3
    '................................', // 4
    '................========........', // 5
    '................................', // 6
    '................................', // 7
    '................................', // 8
    '................................', // 9
    '................................', // 10
    '.=====..........................', // 11
    '................................', // 12
    '...........................#####', // 13
    '......===......................#', // 14
    '........................==.....#', // 15
    '...............................#', // 16
    '################################', // 17
  ],
  objects: [
    { type: 'exhibit', x: 17, y: 4, w: 6, signId: 'games-exhibit', art: 'games' },
    // R3 greets you on the floor; R4 waits on the left ledge.
    { type: 'sign', x: 3, y: 16, signId: 'games-r3' },
    { type: 'sign', x: 2, y: 10, signId: 'games-r4' },
    // The rule blocks. Red = "sabotage allowed" (solid at the start), green = the
    // cooperative rule (solid once the Commons button flips the rule).
    { type: 'block', x: 6, y: 8, w: 2, id: 'commons-rule', color: 'red' },
    { type: 'block', x: 2, y: 5, w: 3, id: 'commons-rule', color: 'red' },
    { type: 'block', x: 8, y: 9, w: 3, id: 'commons-rule', color: 'green', startsOn: false },
    { type: 'block', x: 12, y: 7, w: 3, id: 'commons-rule', color: 'green', startsOn: false },
    // Optional quotes: O6 on top of the red stairs, O7 on the alcove roof, O5 inside.
    { type: 'sign', x: 3, y: 4, signId: 'games-o6' },
    { type: 'sign', x: 29, y: 12, signId: 'games-o7' },
    { type: 'sign', x: 29, y: 16, signId: 'games-o5' },
    // A lift from the exhibit platform down to the alcove roof.
    { type: 'mover', x: 24, y: 6, w: 3, to: { x: 24, y: 12 }, period: 5, pause: 0.8 },
    // The Commons.
    { type: 'sign', x: 18, y: 16, id: 'commons-rule-sign', signId: 'games-commons-rule' },
    { type: 'button', x: 21, y: 16, target: 'commons-rule', mode: 'toggle', color: 'green' },
    { type: 'door', x: 27, y: 16, id: 'commons-door', startsOpen: false, color: 'green' },
    // Decoration.
    { type: 'prop', x: 0, y: 16, draw: 'plant' },
    { type: 'prop', x: 11, y: 16, draw: 'bench' },
    { type: 'prop', x: 14, y: 16, draw: 'lamp' },
    { type: 'prop', x: 30, y: 16, draw: 'plant' },
    { type: 'prop', x: 8, y: 13, draw: 'box' },
    { type: 'prop', x: 16, y: 4, draw: 'plant' },
  ],
  spawn: { fromLeft: { x: 1, y: 16 }, fromRight: { x: 30, y: 12 } },

  onCreate(scene, api) {
    // Commons: the button's switch flips the rule; the cooperative rule opens the door.
    const ruleSign = api.getObject('commons-rule-sign');
    api.on('switch:commons-rule', (data) => {
      const cooperative = !!(data && data.on);
      if (ruleSign && ruleSign.setAlt) ruleSign.setAlt(cooperative);
      api.emit('switch:commons-door', { on: cooperative });
    });

    // Wall decoration: a game board and a pair of dice (no text).
    const g = scene.add.graphics().setDepth(95);
    const bx = 60, by = 200, cell = 14;
    g.fillStyle(HEX.platform, 1).fillRect(bx - 5, by - 5, cell * 6 + 10, cell * 6 + 10);
    for (let r = 0; r < 6; r++) {
      for (let c = 0; c < 6; c++) {
        g.fillStyle((r + c) % 2 ? HEX.cream : HEX.ground, 1).fillRect(bx + c * cell, by + r * cell, cell, cell);
      }
    }
    g.fillStyle(0xc0392b, 1).fillCircle(bx + cell * 1.5, by + cell * 2.5, 5);
    g.fillStyle(0x3a6ea5, 1).fillCircle(bx + cell * 4.5, by + cell * 3.5, 5);
    // Dice on the bench.
    const dice = (x, y, pips) => {
      g.fillStyle(HEX.cream, 1).fillRoundedRect(x, y, 14, 14, 3);
      g.lineStyle(1.5, HEX.ground, 1).strokeRoundedRect(x, y, 14, 14, 3);
      g.fillStyle(HEX.text, 1);
      for (const [px, py] of pips) g.fillCircle(x + px, y + py, 1.6);
    };
    dice(330, 482, [[4, 4], [10, 10]]);
    dice(348, 482, [[4, 4], [7, 7], [10, 10]]);
  },
};
