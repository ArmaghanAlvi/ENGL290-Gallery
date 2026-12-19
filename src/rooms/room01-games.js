// Room 1: Games & Play (T7).
// A tiny "Commons" on the right: the floor button flips the rule sign between
// "sabotage allowed" (text) and "hurting others costs you" (altText). The
// cooperative rule opens the door to a little alcove with O5 inside.
// O7 ("unnecessary obstacles") sits on the alcove's roof, which you climb for fun.
// Exhibit: three easy steps up to the platform in the middle.
import { HEX } from '../theme.js';

export default {
  id: 'games',
  tiles: [
    '................................', // 0
    '................................', // 1
    '................................', // 2
    '................................', // 3
    '................................', // 4
    '................................', // 5
    '................................', // 6
    '................................', // 7
    '...............========.........', // 8  exhibit platform
    '................................', // 9
    '................................', // 10
    '...........===..................', // 11 step 2
    '................................', // 12
    '...........................#####', // 13 alcove roof (O7 on top)
    '.......===.....................#', // 14 step 1
    '........................==.....#', // 15 crate step up to the roof
    '...............................#', // 16
    '################################', // 17
  ],
  objects: [
    { type: 'exhibit', x: 16, y: 7, w: 6, signId: 'games-exhibit', art: 'games' },
    // Required quotes on easy ground.
    { type: 'sign', x: 3, y: 16, signId: 'games-r3' },
    { type: 'sign', x: 5, y: 16, signId: 'games-r4' },
    // Optional quotes in playful spots.
    { type: 'sign', x: 12, y: 10, signId: 'games-o6' },
    { type: 'sign', x: 29, y: 12, signId: 'games-o7' },
    { type: 'sign', x: 29, y: 16, signId: 'games-o5' },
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
    { type: 'prop', x: 22, y: 7, draw: 'plant' },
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
