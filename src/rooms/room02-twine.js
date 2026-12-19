// Room 2: Twine & Who Gets to Make.
// The platforms are laid out like a Twine story map: one "start passage" splits
// into a left and a right branch, and both rejoin at the exhibit on top.
// The top passage isn't written yet: it shows as a dashed outline until you collect
// the three loose pages (one at the end of each branch, one above the start). Then it
// turns solid and you can reach the exhibit. A moving "link" shuttles between the two
// branch ends. Branch platforms are one-way, so you can jump up through them.
// Arrows between the passages are drawn in onCreate, like Twine's map links.
import Phaser from 'phaser';
import { HEX } from '../theme.js';

// Link color: a soft blue, like the arrows on a Twine story map.
const TWINE_BLUE = 0x3a6ea5;

// Passages (platform runs) used both by the tiles and by the arrow drawing.
// [row, firstCol, lastCol]
const START = [14, 13, 18];
const LEFT_1 = [11, 8, 12];
const LEFT_2 = [8, 5, 10];
const RIGHT_1 = [11, 19, 23];
const RIGHT_2 = [8, 21, 26];
const END = [5, 11, 20];
const PASSAGES = [START, LEFT_1, LEFT_2, RIGHT_1, RIGHT_2, END];
const LINKS = [
  [START, LEFT_1], [START, RIGHT_1],
  [LEFT_1, LEFT_2], [RIGHT_1, RIGHT_2],
  [LEFT_2, END], [RIGHT_2, END],
];

function buildTiles() {
  const rows = Array.from({ length: 18 }, () => Array(32).fill('.'));
  // END is made of switch blocks (see objects), not tiles.
  for (const [r, a, b] of PASSAGES) if (r !== END[0]) for (let c = a; c <= b; c++) rows[r][c] = '-';
  rows[17].fill('#');
  return rows.map((r) => r.join(''));
}

export default {
  id: 'twine',
  tiles: buildTiles(),
  objects: [
    { type: 'exhibit', x: 13, y: 4, w: 6, signId: 'twine-exhibit', art: 'twine' },
    // The unwritten END passage: solid once all three pages are collected.
    { type: 'block', x: END[1], y: END[0], w: END[2] - END[1] + 1, id: 'twine-pages', color: 'blue', startsOn: false, oneWay: true },
    { type: 'pickup', x: 5, y: 7, group: 'twine-pages', look: 'page' },
    { type: 'pickup', x: 26, y: 7, group: 'twine-pages', look: 'page' },
    { type: 'pickup', x: 15, y: 10, group: 'twine-pages', look: 'page' },
    // A moving link between the two branch ends, under the END passage.
    { type: 'mover', x: 11, y: 8, w: 3, to: { x: 18, y: 8 }, period: 5.5, pause: 0.6, oneWay: true },
    // Required quote on easy ground.
    { type: 'sign', x: 4, y: 16, signId: 'twine-r6' },
    // One optional quote at the end of each branch.
    { type: 'sign', x: 6, y: 7, signId: 'twine-o8' },
    { type: 'sign', x: 25, y: 7, signId: 'twine-o9' },
    // Decoration.
    { type: 'prop', x: 0, y: 16, draw: 'plant' },
    { type: 'prop', x: 8, y: 16, draw: 'lamp' },
    { type: 'prop', x: 15, y: 13, draw: 'notebook' },
    { type: 'prop', x: 10, y: 10, draw: 'notebook' },
    { type: 'prop', x: 21, y: 10, draw: 'notebook' },
    { type: 'prop', x: 19, y: 4, draw: 'plant' },
    { type: 'prop', x: 24, y: 16, draw: 'bench' },
    { type: 'prop', x: 29, y: 16, draw: 'box' },
    { type: 'prop', x: 30, y: 16, draw: 'plant' },
  ],
  spawn: { fromLeft: { x: 1, y: 16 }, fromRight: { x: 30, y: 16 } },

  onCreate(scene) {
    // Twine-style map: a dashed outline around each passage and a curved arrow
    // from each passage to the next one, drawn behind everything.
    const T = 30;
    const g = scene.add.graphics().setDepth(4);
    const center = ([r, a, b]) => ({ x: ((a + b + 1) / 2) * T, y: r * T + 5 });
    g.lineStyle(2, HEX.cream, 0.55);
    for (const [r, a, b] of PASSAGES) {
      // Faint "passage card" behind each platform.
      g.fillStyle(HEX.cream, 0.18).fillRoundedRect(a * T - 4, r * T - 34, (b - a + 1) * T + 8, 46, 6);
    }
    for (const [from, to] of LINKS) {
      const p = center(from);
      const q = center(to);
      const start = new Phaser.Math.Vector2(p.x, p.y - 14);
      const end = new Phaser.Math.Vector2(q.x, q.y + 12);
      const ctrl = new Phaser.Math.Vector2((p.x + q.x) / 2 + (q.x > p.x ? -20 : 20), (p.y + q.y) / 2);
      const curve = new Phaser.Curves.QuadraticBezier(start, ctrl, end);
      g.lineStyle(2, TWINE_BLUE, 0.6);
      curve.draw(g, 24);
      // Arrowhead
      const t = curve.getTangent(1);
      const ax = end.x, ay = end.y;
      const left = new Phaser.Math.Vector2(-t.x * 9 - t.y * 5, -t.y * 9 + t.x * 5);
      const right = new Phaser.Math.Vector2(-t.x * 9 + t.y * 5, -t.y * 9 - t.x * 5);
      g.fillStyle(TWINE_BLUE, 0.6).fillTriangle(ax, ay, ax + left.x, ay + left.y, ax + right.x, ay + right.y);
    }
  },
};
