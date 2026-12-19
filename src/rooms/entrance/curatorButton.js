// "Curator's Note" tab in the top-right corner of the entrance (T2).
// Click it or press C. The text comes from meta.curatorNote in gallery.yaml and opens in
// one scrollable window (ScrollPanel).
import { WIDTH } from '../../config.js';
import { HEX, COLORS, makeText } from '../../theme.js';
import { seeded, sketchRoundedRect } from './sketch.js';

/**
 * @param {Phaser.Scene} scene
 * @param {() => void} onOpen
 */
export function createCuratorButton(scene, onOpen) {
  const label = makeText(scene, 0, 0, "Curator's Note", { fontSize: '19px' }).setOrigin(0.5);
  const hint = makeText(scene, 0, 0, '(C)', { fontSize: '14px', color: COLORS.platform }).setOrigin(0, 0.5);
  const w = Math.ceil(label.width) + 44;
  const h = 34;
  const x = WIDTH - 14 - w;
  const y = 10;

  const c = scene.add.container(x, y).setDepth(950);
  const g = scene.add.graphics();
  const draw = (hover) => {
    const rand = seeded(7);
    g.clear();
    sketchRoundedRect(g, 2, 4, w, h, { r: 5, fill: HEX.ground, fillAlpha: 0.25, rand });
    sketchRoundedRect(g, 0, 0, w, h, { r: 5, fill: HEX.cream, line: hover ? HEX.accent : HEX.platform, lineWidth: hover ? 3 : 2, rand });
    // A folded corner, like a paper tab.
    g.fillStyle(HEX.background, 1).fillTriangle(w - 10, 0, w, 0, w, 10);
    g.fillStyle(0xe2d3b2, 1).fillTriangle(w - 10, 0, w, 10, w - 10, 10);
  };
  draw(false);
  label.setPosition(w / 2 - 10, h / 2);
  hint.setPosition(w / 2 - 10 + label.width / 2 + 5, h / 2 + 1);
  c.add([g, label, hint]);

  // Clicks on an interactive object don't count as "press any button" (see Input.onceAny).
  const hit = scene.add.zone(0, 0, w, h).setOrigin(0).setInteractive({ useHandCursor: true });
  c.add(hit);
  hit.on('pointerover', () => draw(true));
  hit.on('pointerout', () => draw(false));
  hit.on('pointerdown', () => onOpen());
  return c;
}
