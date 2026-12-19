// Room 8: Writing & Making. Mechanics: fan, door, gears.
// A workshop. A fan by the workbench lifts you to the exhibit on the top shelf (a
// staircase of one-way platforms on the right also gets there with plain jumps).
// Up on the left, a toggle button opens the supply-closet door, and inside is the
// old terminal that opens The Forgotten Island, Remade in a new tab. A shuttle runs from
// the top of the fan to the closet roof.
// R8 sits on a high ledge at the top right behind an orange gate: collect the three gears
// (closet roof, above the fan, above the right steps) and the gate opens. R5 is on the floor.
// This is the last room: walking off the right edge loops back to the title screen.
import { HEX } from '../theme.js';

const T = 30;

// Pegboard with tools and a workbench under the exhibit shelf.
function drawWorkshop(scene) {
  const g = scene.add.graphics().setDepth(5);

  // Pegboard on the back wall
  const px = 15.5 * T;
  const py = 9 * T;
  const pw = 8 * T;
  const ph = 3.2 * T;
  g.fillStyle(HEX.platform, 0.35).fillRect(px, py, pw, ph);
  g.fillStyle(HEX.ground, 0.35);
  for (let ix = 10; ix < pw; ix += 16) for (let iy = 10; iy < ph; iy += 16) g.fillCircle(px + ix, py + iy, 1.5);
  // hammer (blue handle)
  g.fillStyle(0x3d6fa8, 1).fillRect(px + 20, py + 22, 5, 40);
  g.fillStyle(0x6b6b6b, 1).fillRect(px + 12, py + 16, 22, 9);
  // saw (red handle)
  g.fillStyle(0xb8b8b8, 1).fillTriangle(px + 60, py + 20, px + 120, py + 20, px + 120, py + 34);
  g.fillStyle(HEX.exit, 1).fillRoundedRect(px + 120, py + 16, 18, 20, 4);
  // ruler (yellow)
  g.fillStyle(0xe8c547, 1).fillRect(px + 150, py + 14, 8, 64);
  g.lineStyle(1, HEX.text, 0.7);
  for (let i = 0; i < 8; i++) g.lineBetween(px + 150, py + 18 + i * 8, px + 154, py + 18 + i * 8);
  // screwdriver (green handle)
  g.fillStyle(0x5b8a3a, 1).fillRoundedRect(px + 180, py + 16, 8, 22, 3);
  g.fillStyle(0x8a8a8a, 1).fillRect(px + 183, py + 38, 2, 28);
  // pencil (orange)
  g.fillStyle(HEX.accent, 1).fillRect(px + 205, py + 20, 6, 40);
  g.fillStyle(HEX.cream, 1).fillTriangle(px + 205, py + 60, px + 211, py + 60, px + 208, py + 68);

  // Workbench on the floor
  const bx = 16 * T;
  const by = 17 * T;
  const bw = 6 * T;
  const fg = scene.add.graphics().setDepth(80);
  fg.fillStyle(HEX.platform, 1).fillRect(bx, by - 34, bw, 8);
  fg.lineStyle(2, HEX.ground, 1).strokeRect(bx, by - 34, bw, 8);
  fg.fillStyle(HEX.ground, 1).fillRect(bx + 6, by - 26, 6, 26).fillRect(bx + bw - 12, by - 26, 6, 26);
  // essay drafts on the bench (stack of pages with red edits)
  fg.fillStyle(HEX.cream, 1).fillRect(bx + 14, by - 42, 30, 8).fillRect(bx + 18, by - 46, 28, 4);
  fg.lineStyle(1, HEX.exit, 1).lineBetween(bx + 18, by - 39, bx + 38, by - 39);
  // a little wooden island model (green top, blue water)
  fg.fillStyle(0x4f8fbf, 1).fillEllipse(bx + 120, by - 37, 56, 10);
  fg.fillStyle(0x5b8a3a, 1).fillEllipse(bx + 120, by - 42, 30, 12);
  fg.fillStyle(HEX.platform, 1).fillRect(bx + 119, by - 58, 3, 14);
  fg.fillStyle(0x5b8a3a, 1).fillCircle(bx + 120, by - 60, 6);
  // sawdust
  fg.fillStyle(0xe8c99a, 0.9);
  for (const [dx, dy] of [[30, -2], [52, -1], [70, -2], [140, -1], [160, -2]]) fg.fillEllipse(bx + dx, by + dy, 10, 3);
}

// Arrow on the right wall: the way back to the entrance.
function drawExitArrow(scene) {
  const g = scene.add.graphics({ x: 30.4 * T, y: 13.2 * T }).setDepth(6);
  g.fillStyle(HEX.exit, 0.8).fillRect(-14, -4, 18, 8).fillTriangle(4, -10, 4, 10, 16, 0);
  scene.tweens.add({ targets: g, x: g.x + 6, duration: 700, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
}

// A soft green glow from the closet's terminal, so the closet looks lived in.
function drawClosetGlow(scene) {
  const glow = scene.add.ellipse(3.5 * T, 10.4 * T, 70, 40, 0x7fd18b, 0.18).setDepth(4);
  scene.tweens.add({ targets: glow, alpha: 0.4, duration: 1200, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
  // closet back wall, darker than the room
  scene.add.rectangle(1 * T, 8 * T, 5 * T, 3 * T, HEX.platform, 0.25).setOrigin(0).setDepth(3);
}

export default {
  id: 'making',
  tiles: [
    '................................', // 0
    '................................', // 1
    '................................', // 2
    '..........................======', // 3
    '................................', // 4
    '................................', // 5
    '...............----------.......', // 6
    '#######.........................', // 7
    '#........................----...', // 8
    '#...............................', // 9
    '#...............................', // 10
    '=======----..............-----..', // 11
    '................................', // 12
    '................................', // 13
    '........----.........----.......', // 14
    '................................', // 15
    '................................', // 16
    '################################', // 17
  ],
  objects: [
    // Level 3: exhibit on the top shelf. Fan beside it lifts you up.
    { type: 'exhibit', x: 17, y: 5, w: 6, signId: 'making-exhibit', art: 'making' },
    { type: 'fan', x: 13, y: 16, w: 2, height: 13 },
    // A shuttle from the top of the fan over to the closet roof.
    { type: 'mover', x: 7, y: 5, w: 2, to: { x: 10, y: 5 }, period: 4.5, pause: 0.7 },
    // Three gears to build the bridge to R8: on the closet roof, above the fan, above the right steps.
    { type: 'pickup', x: 2, y: 6, group: 'making-gears', look: 'gear' },
    { type: 'pickup', x: 14, y: 2, group: 'making-gears', look: 'gear' },
    { type: 'pickup', x: 28, y: 5, group: 'making-gears', look: 'gear' },
    // The gate at the top right that the gears open.
    { type: 'block', x: 25, y: 0, w: 1, h: 3, id: 'making-gears', color: 'orange' },
    { type: 'sign', x: 28, y: 2, signId: 'making-r8' },

    // Level 2: the supply closet with the terminal.
    { type: 'door', x: 6, y: 10, id: 'closet-door', startsOpen: false },
    { type: 'button', x: 8, y: 10, target: 'closet-door', mode: 'toggle' },
    { type: 'link', x: 3, y: 10, url: 'https://the-forgotten-island-remade.netlify.app/', label: 'Play it' },

    // Level 1: the floor. A belt along the floor runs toward the fan.
    { type: 'sign', x: 4, y: 16, signId: 'making-r5' },
    { type: 'conveyor', x: 23, y: 16, w: 6, speed: -1.5 },

    // Decoration
    { type: 'prop', x: 1, y: 10, draw: 'box' },
    { type: 'prop', x: 5, y: 10, draw: 'lamp' },
    { type: 'prop', x: 0, y: 16, draw: 'plant' },
    { type: 'prop', x: 7, y: 16, draw: 'box' },
    { type: 'prop', x: 29, y: 10, draw: 'plant' },
    { type: 'prop', x: 16, y: 5, draw: 'lamp' },
    { type: 'prop', x: 24, y: 5, draw: 'plant' },
    { type: 'prop', x: 30, y: 2, draw: 'plant' },
  ],
  spawn: { fromLeft: { x: 1, y: 16 }, fromRight: { x: 30, y: 16 } },

  onCreate(scene) {
    drawWorkshop(scene);
    drawClosetGlow(scene);
    drawExitArrow(scene);
  },
};
