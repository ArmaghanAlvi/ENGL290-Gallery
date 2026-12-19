// Link (T5): a small old terminal (or other drawing). "Enter/Space" (or a click)
// opens `url` in a new tab.
//
//   { type: 'link', x, y, url: 'https://...', label?: 'Play it', draw?: 'terminal' | 'arcade' }
//
// `label` is a short tag shown above the screen while the player is near it.
import Phaser from 'phaser';
import { HEX, COLORS, makeText } from '../theme.js';

const DRAW = {
  terminal(g, lit) {
    // monitor
    g.fillStyle(HEX.cream, 1).fillRoundedRect(-15, -38, 30, 26, 3);
    g.lineStyle(2, HEX.ground, 1).strokeRoundedRect(-15, -38, 30, 26, 3);
    g.fillStyle(HEX.text, 1).fillRect(-11, -34, 22, 16);
    // screen text lines, orange when lit
    g.fillStyle(lit ? HEX.accent : 0x6b8f4e, 1);
    g.fillRect(-9, -31, 12, 2).fillRect(-9, -27, 16, 2).fillRect(-9, -23, 7, 2);
    // stand + keyboard
    g.fillStyle(HEX.ground, 1).fillRect(-4, -12, 8, 5);
    g.fillStyle(HEX.platform, 1).fillRoundedRect(-14, -7, 28, 7, 2);
    g.lineStyle(1.5, HEX.ground, 1).strokeRoundedRect(-14, -7, 28, 7, 2);
  },
  arcade(g, lit) {
    g.fillStyle(HEX.platform, 1).fillRect(-13, -54, 26, 54);
    g.lineStyle(2, HEX.ground, 1).strokeRect(-13, -54, 26, 54);
    g.fillStyle(HEX.text, 1).fillRect(-9, -48, 18, 16);
    g.fillStyle(lit ? HEX.accent : 0x6b8f4e, 1).fillRect(-6, -44, 12, 8);
    g.fillStyle(HEX.cream, 1).fillRect(-11, -28, 22, 6);
    g.fillStyle(HEX.exit, 1).fillCircle(-4, -25, 2.5);
    g.fillStyle(HEX.ground, 1).fillRect(3, -27, 2, 4);
  },
};

export default {
  type: 'link',
  create(scene, def, ctx) {
    const t = ctx.tile;
    const { x, y } = ctx.toPx(def.x, def.y);
    const cx = x + t / 2;
    const draw = DRAW[def.draw] || DRAW.terminal;
    const tall = def.draw === 'arcade' ? 54 : 38;
    const c = scene.add.container(cx, y).setDepth(130);
    const g = scene.add.graphics();
    c.add(g);
    let lit = false;
    const redraw = () => { g.clear(); draw(g, lit); };
    redraw();

    let tag = null;
    if (def.label) {
      tag = makeText(scene, 0, -tall - 8, def.label, { fontSize: '15px', color: COLORS.ground })
        .setOrigin(0.5, 1).setAlpha(0);
      c.add(tag);
    }

    if (!def.url) console.warn('[link] A link needs a url.');
    const open = () => { if (def.url) window.open(def.url, '_blank', 'noopener'); };

    const zone = scene.add.zone(cx, y - tall / 2, t + 6, tall).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => { if (!ctx.api.isBusy()) open(); });

    ctx.addInteractable({
      getBounds: () => new Phaser.Geom.Rectangle(x - 4, y - t * 1.5, t + 8, t * 1.5),
      onInteract: open,
      setHighlight: (on) => {
        lit = on;
        redraw();
        if (tag) scene.tweens.add({ targets: tag, alpha: on ? 1 : 0, duration: 150 });
      },
      promptY: () => y - tall - (tag ? 30 : 6),
    });
    return c;
  },
};
