// Room 3: AI & Responsibility.
// A "magic" fan lifts you to the right platform. Peek behind the curtain at its base
// and you'll find who is actually keeping it running (a little hand-cranking worker,
// drawn in onCreate), next to R9 on human labor behind AI.
// The exhibit is up on the left, past a long ceiling: touch the purple gravity orb above
// the right platform to fall up, walk the ceiling left, and touch the orb at its far end
// to drop onto the exhibit platform. Every orb toggles, so the way back works the same.
import { HEX } from '../theme.js';

const SERVER_LIGHTS = [0x6fd08c, 0x6fb7e0, 0xe0c46f];

export default {
  id: 'ai',
  tiles: [
    '........####################....', // 0
    '................................', // 1
    '................................', // 2
    '................................', // 3
    '................................', // 4
    '................................', // 5
    '.=========......................', // 6
    '................................', // 7
    '...................=========....', // 8
    '................................', // 9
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
    // The exhibit sits up on the left, behind a long ceiling: ride the fan, flip gravity,
    // walk the ceiling, flip back down onto the exhibit platform.
    { type: 'exhibit', x: 2, y: 5, w: 6, signId: 'ai-exhibit', art: 'ai' },
    // The fan: gust from the floor to just above the right platform.
    { type: 'fan', x: 28, y: 16, w: 2, height: 11 },
    // Gravity orbs (each one toggles): one above the right platform, two on the ceiling.
    { type: 'flip', x: 21, y: 4 },
    { type: 'flip', x: 23, y: 1 },
    { type: 'flip', x: 9, y: 1 },
    // A data stream (conveyor) on the right platform carries you toward the orb.
    { type: 'conveyor', x: 22, y: 7, w: 5, speed: -1.5 },
    // Required quote on the floor right beside the fan and its hidden worker.
    { type: 'sign', x: 25, y: 16, signId: 'ai-r9' },
    // Optional quote at the far end of the right platform (fan landing spot).
    { type: 'sign', x: 27, y: 7, signId: 'ai-o10' },
    // Decoration.
    { type: 'prop', x: 0, y: 16, draw: 'plant' },
    { type: 'prop', x: 4, y: 16, draw: 'terminal' },
    { type: 'prop', x: 6, y: 16, draw: 'terminal' },
    { type: 'prop', x: 15, y: 16, draw: 'bench' },
    { type: 'prop', x: 30, y: 16, draw: 'box' },
    { type: 'prop', x: 9, y: 5, draw: 'lamp' },
  ],
  spawn: { fromLeft: { x: 1, y: 16 }, fromRight: { x: 31, y: 16 } },

  onCreate(scene) {
    const T = 30;
    const floor = 17 * T;

    // A wall of "servers" on the left with blinking lights (color accents).
    const rack = scene.add.graphics().setDepth(5);
    const lights = [];
    for (let i = 0; i < 3; i++) {
      const x = 2 * T + i * 34;
      rack.fillStyle(HEX.ground, 0.9).fillRect(x, 7 * T, 28, 5 * T);
      rack.lineStyle(2, HEX.platform, 1).strokeRect(x, 7 * T, 28, 5 * T);
      for (let j = 0; j < 7; j++) {
        rack.fillStyle(HEX.platform, 1).fillRect(x + 4, 7 * T + 8 + j * 20, 20, 4);
        const dot = scene.add.circle(x + 22, 7 * T + 18 + j * 20, 2.5, SERVER_LIGHTS[(i + j) % 3]).setDepth(6);
        lights.push(dot);
      }
    }
    scene.time.addEvent({
      delay: 380,
      loop: true,
      callback: () => {
        for (const d of lights) d.setAlpha(Math.random() < 0.7 ? 1 : 0.25);
      },
    });

    // The "magic" fan's secret: a curtained booth under the platform where a
    // small figure turns a crank. The curtain is half open.
    const bx = 22 * T + 6;
    const bw = 2 * T;
    const bh = 52;
    const booth = scene.add.graphics().setDepth(85);
    booth.fillStyle(HEX.platform, 1).fillRect(bx, floor - bh, bw, bh);
    booth.fillStyle(HEX.text, 1).fillRect(bx + 3, floor - bh + 3, bw - 6, bh - 3);
    // Curtain (deep red accent), drawn half open.
    booth.fillStyle(0x8e2c3a, 1).fillRect(bx + 3, floor - bh + 3, 22, bh - 3);
    booth.lineStyle(1, 0x5e1a26, 1);
    for (let i = 1; i < 4; i++) booth.lineBetween(bx + 3 + i * 5.5, floor - bh + 4, bx + 3 + i * 5.5, floor);
    // Belt from the booth to the fan base.
    booth.lineStyle(2, HEX.cream, 0.7).lineBetween(bx + bw, floor - 10, 28 * T, floor - 10);

    // Worker: tiny stick figure with a crank that turns.
    const worker = scene.add.graphics().setDepth(86);
    const wx = bx + 40;
    const wy = floor - 4;
    const crankX = wx + 10;
    const crankY = wy - 20;
    let angle = 0;
    const drawWorker = () => {
      worker.clear();
      worker.lineStyle(2, HEX.cream, 1);
      worker.strokeCircle(wx, wy - 34, 5);
      worker.lineBetween(wx, wy - 29, wx, wy - 14); // body
      worker.lineBetween(wx, wy - 14, wx - 4, wy); // legs
      worker.lineBetween(wx, wy - 14, wx + 4, wy);
      const hx = crankX + Math.cos(angle) * 6;
      const hy = crankY + Math.sin(angle) * 6;
      worker.lineBetween(wx, wy - 25, hx, hy); // arm on the crank
      worker.lineStyle(2, HEX.accent, 1).lineBetween(crankX, crankY, hx, hy);
      worker.fillStyle(HEX.accent, 1).fillCircle(crankX, crankY, 2);
      // A drop of sweat, now and then.
      if (Math.sin(angle * 0.5) > 0.6) worker.fillStyle(0x6fb7e0, 1).fillCircle(wx + 7, wy - 38, 1.8);
    };
    drawWorker();
    scene.time.addEvent({
      delay: 60,
      loop: true,
      callback: () => { angle += 0.5; drawWorker(); },
    });
  },
};
