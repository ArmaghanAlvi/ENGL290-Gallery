// Room 7: Reading Responses. Mechanic: ice.
// An icy floor runs through the middle of the room, and most ledges are icy too: you
// keep sliding after you let go, and a jump off ice carries the slide. Three response
// "notebooks" sit beside the quote sign for each response: R7 (Twine) on the floor at
// the left, R1 (code) on the icy ledge at the right, and the optional O1 (procedural
// rhetoric) on the high icy ledge at the top left. The exhibit hangs on an icy platform
// near the top; two shuttles carry you up toward it from the icy ledges on each side.
import Phaser from 'phaser';
import { HEX } from '../theme.js';

const T = 30;

// Notebook doodles, drawn on an open notebook. (x, y) = tile of the notebook's
// bottom-left, like other objects.
function openNotebook(scene, tx, ty, doodle) {
  const x = tx * T + T / 2;
  const y = (ty + 1) * T;
  const g = scene.add.graphics({ x, y }).setDepth(90);
  // small stand
  g.fillStyle(HEX.platform, 1).fillRect(-12, -8, 24, 8);
  g.lineStyle(1.5, HEX.ground, 1).strokeRect(-12, -8, 24, 8);
  // open pages, tilted up on the stand
  g.fillStyle(HEX.cream, 1);
  g.fillTriangle(-20, -10, 0, -12, 0, -36).fillTriangle(-20, -10, -20, -34, 0, -36);
  g.fillTriangle(20, -10, 0, -12, 0, -36).fillTriangle(20, -10, 20, -34, 0, -36);
  g.lineStyle(1.5, HEX.ground, 1);
  g.strokePoints([{ x: -20, y: -10 }, { x: 0, y: -12 }, { x: 20, y: -10 }, { x: 20, y: -34 }, { x: 0, y: -36 }, { x: -20, y: -34 }], true);
  g.lineBetween(0, -12, 0, -36);
  // ruled lines on the left page
  g.lineStyle(1, HEX.accent, 0.8);
  for (let i = 0; i < 4; i++) g.lineBetween(-17, -29 + i * 5, -4, -30 + i * 5);
  // doodle on the right page
  g.lineStyle(1.5, HEX.text, 1);
  doodle(g);
  return g;
}

// A tiny Twine story map: passages linked by arrows that branch and rejoin.
function twineDoodle(g) {
  g.strokeRect(9, -32, 5, 4);
  g.strokeRect(3, -24, 5, 4).strokeRect(14, -24, 5, 4);
  g.strokeRect(9, -17, 5, 4);
  g.lineBetween(11, -28, 6, -24).lineBetween(12, -28, 16, -24);
  g.lineBetween(6, -20, 10, -17).lineBetween(16, -20, 13, -17);
}

// Code brackets: < / >
function codeDoodle(g) {
  g.lineBetween(8, -28, 4, -23).lineBetween(4, -23, 8, -18);
  g.lineBetween(13, -30, 9, -16);
  g.lineBetween(14, -28, 18, -23).lineBetween(18, -23, 14, -18);
}

// A rule loop: a circle of arrows (rules that generate behavior).
function loopDoodle(g) {
  g.beginPath();
  g.arc(11, -23, 6, Phaser.Math.DegToRad(200), Phaser.Math.DegToRad(500));
  g.strokePath();
  g.fillStyle(HEX.text, 1).fillTriangle(5, -27, 9, -29, 6, -31);
  g.fillCircle(11, -23, 1.5);
}

// Background: a long bookshelf on the back wall and a few pinned pages.
function drawBackdrop(scene) {
  const g = scene.add.graphics().setDepth(5);
  // shelf high on the right wall
  const sx = 21 * T;
  const sy = 4 * T;
  g.fillStyle(HEX.platform, 0.55).fillRect(sx, sy, 8 * T, 6);
  const colors = [HEX.accent, HEX.cream, HEX.exit, HEX.ground, HEX.cream, HEX.accent, HEX.platform];
  let bx = sx + 6;
  for (let i = 0; bx < sx + 8 * T - 14; i++) {
    const w = 8 + ((i * 5) % 6);
    const h = 22 + ((i * 7) % 12);
    g.fillStyle(colors[i % colors.length], 0.55).fillRect(bx, sy - h, w, h);
    bx += w + 2;
  }
  // pinned response pages on the back wall, under the exhibit
  const pages = [[10.6, 13.2, -0.12], [14.9, 13.7, 0.08], [18.4, 13.1, -0.05]];
  for (const [px, py, rot] of pages) {
    const p = scene.add.rectangle(px * T, py * T, 24, 30, HEX.cream, 0.6).setDepth(5).setRotation(rot);
    p.setStrokeStyle(1, HEX.ground, 0.5);
    scene.add.circle(px * T, py * T - 13, 2.5, HEX.exit, 0.8).setDepth(6);
  }
}

export default {
  id: 'responses',
  tiles: [
    '................................', // 0
    '................................', // 1
    '................................', // 2
    '#...............................', // 3
    '~~~~~~..........................', // 4
    '................................', // 5
    '...........=~~~~~~~~=...........', // 6
    '................................', // 7
    '................................', // 8
    '................................', // 9
    '..............................#.', // 10
    '..~~~~....................~~~~..', // 11
    '................................', // 12
    '................................', // 13
    '......~~~..............~~~......', // 14
    '................................', // 15
    '................................', // 16
    '#########~~~~~~~~~~~~~~#########', // 17
  ],
  objects: [
    // Exhibit on the icy platform near the top (wooden ends so you can stop).
    { type: 'exhibit', x: 13, y: 5, w: 6, signId: 'responses-exhibit', art: 'responses' },
    // Two shuttles ferry you from the icy ledges up toward the exhibit.
    { type: 'mover', x: 6, y: 8, w: 2, to: { x: 9, y: 8 }, period: 4.5, pause: 0.6 },
    { type: 'mover', x: 24, y: 8, w: 2, to: { x: 21, y: 8 }, period: 4.5, pause: 0.6, phase: 0.5 },

    // Response 1: Twine (R7), on the ground at the left.
    { type: 'sign', x: 3, y: 16, signId: 'responses-r7' },
    // Response 2: code (R1), on the icy ledge at the right (a post stops you sliding off).
    { type: 'sign', x: 28, y: 10, signId: 'responses-r1' },
    // Response 3: procedural rhetoric (O1, optional), on the high icy ledge at the top left.
    { type: 'sign', x: 1, y: 3, signId: 'responses-o1' },

    // Decoration
    { type: 'prop', x: 0, y: 16, draw: 'plant' },
    { type: 'prop', x: 31, y: 16, draw: 'plant' },
    { type: 'prop', x: 29, y: 16, draw: 'lamp' },
    { type: 'prop', x: 2, y: 10, draw: 'lamp' },
    { type: 'prop', x: 11, y: 5, draw: 'plant' },
    { type: 'prop', x: 20, y: 5, draw: 'plant' },
  ],
  spawn: { fromLeft: { x: 1, y: 16 }, fromRight: { x: 30, y: 16 } },

  onCreate(scene) {
    drawBackdrop(scene);
    openNotebook(scene, 5, 16, twineDoodle);
    openNotebook(scene, 27, 10, codeDoodle);
    openNotebook(scene, 3, 3, loopDoodle);
  },
};
