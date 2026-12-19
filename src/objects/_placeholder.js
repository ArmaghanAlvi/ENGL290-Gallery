// Helper for T0's stub objects: a labeled placeholder rectangle.
// Real versions (T4, T5) replace the stubs and don't need this file.
import { HEX, COLORS, makeText } from '../theme.js';

export function placeholder(scene, def, ctx, { w = 1, h = 1, color = HEX.accent, label } = {}) {
  const { x, y } = ctx.toPx(def.x, def.y);
  const pw = (def.w || w) * ctx.tile;
  const ph = h * ctx.tile;
  const c = scene.add.container(x, y - ph).setDepth(100);
  const g = scene.add.graphics();
  g.fillStyle(color, 0.35).fillRect(0, 0, pw, ph);
  g.lineStyle(2, color, 1).strokeRect(0, 0, pw, ph);
  const t = makeText(scene, pw / 2, ph / 2, label || def.type, { fontSize: '13px', color: COLORS.text }).setOrigin(0.5);
  c.add([g, t]);
  return c;
}
