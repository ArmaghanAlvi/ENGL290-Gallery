// Exhibit: a picture frame (w tiles wide, 3 tiles tall) with a long plaque under it.
// The plaque is the interactive part. Reading it to the last page marks the
// exhibit as seen and fires 'exhibit:seen'.
//
//   { type: 'exhibit', x, y, w, signId, art }
// x, y = bottom-left tile of the plaque. The frame sits above it.
// If public/media/<art>.png exists it is drawn in the frame; otherwise a placeholder
// with the art title and main points.
import Phaser from 'phaser';
import { HEX, COLORS, makeText } from '../theme.js';

export default {
  type: 'exhibit',
  create(scene, def, ctx) {
    const t = ctx.tile;
    const w = (def.w || 6) * t;
    const { x, y } = ctx.toPx(def.x, def.y);
    const ex = ctx.api.content.signs[def.signId];
    const c = scene.add.container(x, y).setDepth(120);

    // Frame: 3 tiles tall, bottom edge 1.3 tiles above the floor.
    const fh = 3 * t;
    const fy = -fh - 1.3 * t;
    const g = scene.add.graphics();
    g.fillStyle(HEX.platform, 1).fillRect(-6, fy - 6, w + 12, fh + 12);
    g.fillStyle(HEX.ground, 1).fillRect(-2, fy - 2, w + 4, fh + 4);
    g.fillStyle(HEX.cream, 1).fillRect(0, fy, w, fh);
    c.add(g);

    const key = def.art ? `media-${def.art}` : null;
    if (key && scene.textures.exists(key)) {
      const img = scene.add.image(w / 2, fy + fh / 2, key);
      const s = Math.min(w / img.width, fh / img.height);
      img.setScale(s);
      c.add(img);
    } else {
      const title = (ex && ex.artTitle) || (ex ? '' : `Missing: ${def.signId}`);
      const pts = (ex && ex.mainPoints) || '';
      const tt = makeText(scene, w / 2, fy + 6, title, { fontSize: '17px', color: COLORS.accent, align: 'center', wordWrap: { width: w - 12, useAdvancedWrap: true } }).setOrigin(0.5, 0);
      c.add(tt);
      const pt = makeText(scene, w / 2, fy + 8 + tt.height, pts, { fontSize: '13px', align: 'center', wordWrap: { width: w - 14, useAdvancedWrap: true }, lineSpacing: 0 }).setOrigin(0.5, 0);
      // Shrink the main points until they fit inside the frame.
      for (let size = 13; size > 8 && pt.y + pt.height > fy + fh - 4; size--) pt.setFontSize(size);
      c.add(pt);
    }

    // Plaque
    const pg = scene.add.graphics();
    c.add(pg);
    let highlighted = false;
    const ph = 22;
    const py = -0.95 * t - ph / 2;
    const drawPlaque = () => {
      pg.clear();
      pg.fillStyle(HEX.ground, 1).fillRect(w / 2 - 3, py + ph, 6, -py - ph);
      pg.fillStyle(highlighted ? HEX.accent : HEX.cream, 1).fillRoundedRect(4, py, w - 8, ph, 4);
      pg.lineStyle(2, HEX.ground, 1).strokeRoundedRect(4, py, w - 8, ph, 4);
      const seen = ctx.api.progress.has(def.signId);
      label.setText(seen ? '✓ Exhibit' : 'Exhibit');
    };
    const label = makeText(scene, w / 2, py + ph / 2, 'Exhibit', { fontSize: '16px' }).setOrigin(0.5);
    c.add(label);
    drawPlaque();

    const open = async () => {
      await ctx.api.openSign(def.signId);
      drawPlaque();
    };
    const zone = scene.add.zone(x, y + fy - 6, w, -fy + 6).setOrigin(0).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => { if (!ctx.api.isBusy()) open(); });

    ctx.addInteractable({
      getBounds: () => new Phaser.Geom.Rectangle(x, y - 1.5 * t, w, 1.5 * t),
      onInteract: open,
      setHighlight: (on) => { highlighted = on; drawPlaque(); },
      promptY: () => y + py - 4,
      promptX: () => x + w / 2,
    });
    return c;
  },
};
