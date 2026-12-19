// Hand-drawn key diagrams for the entrance (T2): WASD + Enter on the left,
// Arrows + Space on the right. Both schemes always work.
import { HEX, COLORS, makeText } from '../../theme.js';
import { seeded, sketchRoundedRect } from './sketch.js';

const KEY = 36;
const GAP = 6;

function drawKey(scene, g, rand, x, y, w, label, fontSize = '20px') {
  // Little shadow, then the key cap.
  sketchRoundedRect(g, x + 2, y + 4, w, KEY, { fill: HEX.ground, fillAlpha: 0.25, rand });
  sketchRoundedRect(g, x, y, w, KEY, { fill: HEX.cream, line: HEX.text, rand });
  return makeText(scene, x + w / 2, y + KEY / 2 - 1, label, { fontSize }).setOrigin(0.5);
}

/** A cross of four keys (top, then left/down/right) and a wide action key under or beside it. */
function drawCluster(scene, g, rand, left, top, keys, action, caption) {
  const texts = [];
  const rowW = KEY * 3 + GAP * 2;
  texts.push(drawKey(scene, g, rand, left + KEY + GAP, top, KEY, keys[0]));
  keys.slice(1).forEach((k, i) => {
    texts.push(drawKey(scene, g, rand, left + i * (KEY + GAP), top + KEY + GAP, KEY, k));
  });
  const ax = left + rowW + 18;
  const ay = top + KEY + GAP;
  texts.push(drawKey(scene, g, rand, ax, ay, action.w, action.label, '18px'));
  const capStyle = { fontSize: '17px', color: COLORS.ground };
  texts.push(makeText(scene, left + rowW / 2, top + KEY * 2 + GAP + 10, caption.move, capStyle).setOrigin(0.5, 0));
  texts.push(makeText(scene, ax + action.w / 2, top + KEY * 2 + GAP + 10, caption.action, capStyle).setOrigin(0.5, 0));
  return texts;
}

/**
 * Builds both key diagrams, hidden (alpha 0). Returns { show(animate), destroy() }.
 * @param {Phaser.Scene} scene
 */
export function createControlsSketch(scene) {
  const rand = seeded(290);
  const container = scene.add.container(0, 0).setDepth(20).setAlpha(0);
  const g = scene.add.graphics();
  container.add(g);

  const top = 272;
  container.add(drawCluster(scene, g, rand, 40, top, ['W', 'A', 'S', 'D'],
    { label: 'Enter', w: 70 }, { move: 'move · W jumps', action: 'read / talk' }));
  container.add(drawCluster(scene, g, rand, 660, top, ['↑', '←', '↓', '→'],
    { label: 'Space', w: 92 }, { move: 'move · ↑ jumps', action: 'read / talk' }));

  return {
    container,
    show(animate = true) {
      if (!animate) {
        container.setAlpha(1);
        return;
      }
      container.y = 10;
      scene.tweens.add({ targets: container, alpha: 1, y: 0, duration: 700, ease: 'Sine.Out' });
    },
    destroy() {
      container.destroy();
    },
  };
}
