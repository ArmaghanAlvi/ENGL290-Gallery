// Room 4: Critical Making Marathon.
// Theme: bounce pads and laps. One-way shelves climb up in 3-tile steps to the exhibit
// shelf; the bounce pads are the quick way up. A pad on the tall pillar launches you to
// the baton shelf, and a shuttle runs across the top left. Three stars ("laps") are spread
// over the top half; collecting all three opens the gold gate to O4 at the top right.
// Next to the exhibit, a small Earth cycles through the three projected futures (names
// come from the `marathon-earth` note in gallery.yaml).
import Phaser from 'phaser';
import { HEX, COLORS, makeText } from '../theme.js';

// Color schemes for the Earth prop: [ocean, land, outline]. Index 0 is today's Earth;
// 1-3 match `futures` in the marathon-earth note, in order.
const EARTH_SCHEMES = [
  [0x6f9fc4, 0x6f9a4a, 0x2b1b0e], // today
  [0xc99a5b, 0x8a5a2b, 0x4a2f1b], // dried-up
  [0x6b6660, 0x3a3532, 0x8b2a1f], // post-nuclear
  [0x4f9fd0, 0x3f9a3a, 0x24502a], // green and lush
];

function drawEarth(g, r, scheme, highlighted) {
  const [ocean, land, outline] = scheme;
  g.clear();
  // stand
  g.fillStyle(HEX.ground, 1).fillRect(-3, -14, 6, 14).fillRect(-12, -3, 24, 3);
  // glow when the player can interact
  if (highlighted) g.fillStyle(HEX.accent, 0.35).fillCircle(0, -14 - r, r + 6);
  // globe
  const cy = -14 - r;
  g.fillStyle(ocean, 1).fillCircle(0, cy, r);
  g.fillStyle(land, 1);
  g.fillEllipse(-6, cy - 6, 14, 10).fillEllipse(7, cy + 2, 10, 14).fillEllipse(-4, cy + 10, 8, 5);
  g.lineStyle(2, outline, 1).strokeCircle(0, cy, r);
}

export default {
  id: 'marathon',
  tiles: [
    '................................', // 0
    '................................', // 1
    '................................', // 2
    '................................', // 3
    '................................', // 4
    '..............------........====', // 5
    '................................', // 6
    '................................', // 7
    '........................---.....', // 8
    '................................', // 9
    '................................', // 10
    '..........==----------..........', // 11
    '..........==....................', // 12
    '..........==....................', // 13
    '......==..==...........---......', // 14
    '......==..==....................', // 15
    '......==..==....................', // 16
    '################################', // 17
  ],
  objects: [
    // Ground floor: the Required quote on easy ground, then two pillars to hop.
    { type: 'prop', x: 1, y: 16, draw: 'plant' },
    { type: 'sign', x: 3, y: 16, signId: 'marathon-r10' },
    { type: 'prop', x: 7, y: 13, draw: 'notebook' }, // on the short pillar
    { type: 'bounce', x: 8, y: 16, power: 6 }, // between the pillars: up to the tall pillar
    // Under the exhibit shelf (one-way, so the pad launches you up through it).
    { type: 'prop', x: 13, y: 16, draw: 'box' },
    { type: 'prop', x: 16, y: 16, draw: 'bench' },
    { type: 'bounce', x: 19, y: 16, power: 6 },
    // Right side: a bounce pad up to the floating ledges, or climb the steps.
    { type: 'bounce', x: 25, y: 16, power: 9 },
    // A pad on top of the tall pillar launches you to the baton shelf (row 5).
    { type: 'bounce', x: 10, y: 10, power: 6 },
    // A shuttle across the top left.
    { type: 'mover', x: 4, y: 4, w: 3, to: { x: 9, y: 4 }, period: 5, pause: 0.7, oneWay: true },
    // Three laps (stars). Collect them all to open the gate to O4.
    { type: 'pickup', x: 16, y: 3, group: 'marathon-laps', look: 'star' },
    { type: 'pickup', x: 4, y: 2, group: 'marathon-laps', look: 'star' },
    { type: 'pickup', x: 25, y: 7, group: 'marathon-laps', look: 'star' },
    { type: 'block', x: 27, y: 1, w: 1, h: 4, id: 'marathon-laps', color: 'gold' },
    { type: 'prop', x: 29, y: 16, draw: 'lamp' },

    // Exhibit shelf (row 11): note sign, exhibit, Earth (drawn in onCreate).
    { type: 'sign', x: 12, y: 10, signId: 'marathon-earth' },
    { type: 'exhibit', x: 13, y: 10, w: 6, signId: 'marathon-exhibit', art: 'marathon' },

    // Top right: the Optional quote, behind the gold gate until all three laps are done.
    { type: 'sign', x: 30, y: 4, signId: 'marathon-o4' },
  ],
  spawn: { fromLeft: { x: 1, y: 16 }, fromRight: { x: 30, y: 16 } },

  onCreate(scene, api) {
    const t = 30;

    // Marathon bunting across the top: a little color for the event feel.
    const flagColors = [HEX.accent, 0x4f9fd0, 0x3f9a3a, HEX.exit, 0xe8c24a];
    const bunting = scene.add.graphics().setDepth(5);
    bunting.lineStyle(1.5, HEX.ground, 0.8);
    const sag = (x) => 22 + 14 * Math.sin((x / 960) * Math.PI * 3) ** 2;
    for (let x = 0; x < 960; x += 8) bunting.lineBetween(x, sag(x), x + 8, sag(x + 8));
    for (let i = 0, x = 12; x < 950; x += 34, i++) {
      bunting.fillStyle(flagColors[i % flagColors.length], 0.9);
      bunting.fillTriangle(x, sag(x), x + 16, sag(x + 16), x + 8, sag(x + 8) + 16);
    }

    const cx = 21 * t; // globe centered on the column 20/21 boundary, right of the exhibit
    const baseY = 11 * t; // top of the exhibit shelf
    const r = 17;
    const note = api.content.signs['marathon-earth'];
    const futures = (note && Array.isArray(note.futures) && note.futures) || [];

    let index = 0; // 0 = today's Earth; 1..3 = futures
    let highlighted = false;
    const g = scene.add.graphics({ x: cx, y: baseY }).setDepth(140);
    const label = makeText(scene, cx, baseY - 14 - 2 * r - 10, '', {
      fontSize: '16px', color: COLORS.text, backgroundColor: COLORS.cream, padding: { x: 4, y: 1 }, align: 'center',
    }).setOrigin(0.5, 1).setDepth(141).setVisible(false);

    const redraw = () => drawEarth(g, r, EARTH_SCHEMES[index], highlighted);
    redraw();

    const cycle = () => {
      const count = Math.min(futures.length, EARTH_SCHEMES.length - 1) || 3;
      index = (index % count) + 1;
      redraw();
      const name = futures[index - 1];
      label.setText(name || '').setVisible(!!name);
      scene.tweens.add({ targets: g, scaleX: { from: 0.85, to: 1 }, scaleY: { from: 0.85, to: 1 }, duration: 220, ease: 'Back.Out' });
    };

    scene.ctx.addInteractable({
      getBounds: () => new Phaser.Geom.Rectangle(cx - t / 2 - 6, baseY - 2 * t, t + 12, 2 * t),
      onInteract: cycle,
      setHighlight: (on) => { highlighted = on; redraw(); },
      promptY: () => baseY - 14 - 2 * r - 34,
    });

    // Clicking the globe works too.
    const zone = scene.add.zone(cx, baseY - 14 - r, 2 * r + 8, 2 * r + 14).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => { if (!api.isBusy()) cycle(); });
  },
};
