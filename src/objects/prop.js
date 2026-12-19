// Decorative props drawn with Graphics. Not interactive.
//   { type: 'prop', x, y, draw: 'plant' | 'bench' | 'notebook' | 'terminal' | 'lamp' | 'box' }
// Unknown `draw` values get a labeled placeholder. Room tickets may add their own
// drawings inside their room's onCreate instead of editing this file.
import { HEX } from '../theme.js';
import { placeholder } from './_placeholder.js';

const DRAW = {
  plant(g, t) {
    g.fillStyle(HEX.platform, 1).fillRect(-8, -12, 16, 12);
    g.fillStyle(0x5b7a3a, 1);
    g.fillEllipse(-6, -20, 10, 18).fillEllipse(6, -21, 10, 18).fillEllipse(0, -26, 10, 18);
  },
  bench(g, t) {
    g.fillStyle(HEX.platform, 1).fillRect(-t, -14, 2 * t, 5);
    g.fillRect(-t + 4, -9, 4, 9).fillRect(t - 8, -9, 4, 9);
  },
  notebook(g) {
    g.fillStyle(HEX.cream, 1).fillRect(-9, -22, 18, 22);
    g.lineStyle(1.5, HEX.ground, 1).strokeRect(-9, -22, 18, 22);
    g.lineStyle(1, HEX.accent, 1);
    for (let i = 0; i < 4; i++) g.lineBetween(-5, -17 + i * 4, 6, -17 + i * 4);
  },
  terminal(g) {
    g.fillStyle(HEX.cream, 1).fillRect(-12, -26, 24, 20);
    g.lineStyle(2, HEX.ground, 1).strokeRect(-12, -26, 24, 20);
    g.fillStyle(HEX.text, 1).fillRect(-9, -23, 18, 13);
    g.fillStyle(HEX.ground, 1).fillRect(-4, -6, 8, 6);
  },
  lamp(g) {
    g.fillStyle(HEX.ground, 1).fillRect(-1, -40, 3, 40).fillRect(-6, -2, 12, 2);
    g.fillStyle(HEX.accent, 1).fillTriangle(-8, -38, 9, -38, 0, -48);
  },
  box(g) {
    g.fillStyle(HEX.platform, 1).fillRect(-10, -18, 20, 18);
    g.lineStyle(1.5, HEX.ground, 1).strokeRect(-10, -18, 20, 18);
  },
};

export default {
  type: 'prop',
  create(scene, def, ctx) {
    const fn = DRAW[def.draw];
    if (!fn) return placeholder(scene, def, ctx, { label: def.draw || 'prop' });
    const { x, y } = ctx.toPx(def.x, def.y);
    const g = scene.add.graphics({ x: x + ctx.tile / 2, y }).setDepth(90);
    fn(g, ctx.tile);
    return g;
  },
};
