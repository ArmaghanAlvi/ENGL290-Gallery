// Quote or note sign: a small board on a post. Highlights when the player stands
import Phaser from 'phaser';
// in front of it, shows "Enter/Space", and opens its text on interact or click.
//
//   { type: 'sign', x, y, signId, id? }
// Returns a container with setSignId(newId) / getSignId() to swap which sign it shows,
// and setAlt(bool) / isAlt() to show a note sign's altText instead of its text.
import { HEX, makeText, COLORS } from '../theme.js';

export default {
  type: 'sign',
  create(scene, def, ctx) {
    const { x, y } = ctx.toPx(def.x, def.y);
    const t = ctx.tile;
    const c = scene.add.container(x + t / 2, y).setDepth(150);
    const g = scene.add.graphics();
    c.add(g);
    let signId = def.signId;
    let useAlt = false;
    let highlighted = false;

    const draw = () => {
      const sign = ctx.api.content.signs[signId];
      const isQuote = sign && sign.kind === 'quote';
      g.clear();
      // post
      g.fillStyle(HEX.ground, 1).fillRect(-2, -18, 4, 18);
      // board
      const bw = 26;
      const bh = 20;
      g.fillStyle(highlighted ? HEX.accent : HEX.cream, 1).fillRoundedRect(-bw / 2, -18 - bh, bw, bh, 3);
      g.lineStyle(2, HEX.ground, 1).strokeRoundedRect(-bw / 2, -18 - bh, bw, bh, 3);
      // scribbles: quote marks for quotes, lines for notes
      g.lineStyle(1.5, HEX.text, 0.8);
      if (isQuote) {
        mark.setText('“ ”');
        mark.setVisible(true);
      } else {
        mark.setVisible(false);
        for (let i = 0; i < 3; i++) g.lineBetween(-8, -32 + i * 5, 8 - i * 3, -32 + i * 5);
      }
      if (sign && sign.required) g.fillStyle(HEX.exit, 1).fillCircle(bw / 2 - 2, -18 - bh + 2, 3);
    };
    const mark = makeText(scene, 0, -26, '“ ”', { fontSize: '24px', color: COLORS.text }).setOrigin(0.5);
    c.add(mark);
    draw();

    const open = () => ctx.api.openSign(signId, { alt: useAlt });
    const zone = scene.add.zone(x + t / 2, y - 20, t, 40).setInteractive({ useHandCursor: true });
    zone.on('pointerdown', () => { if (!ctx.api.isBusy()) open(); });

    ctx.addInteractable({
      getBounds: () => new Phaser.Geom.Rectangle(x, y - t * 1.5, t, t * 1.5),
      onInteract: open,
      setHighlight: (on) => { highlighted = on; draw(); },
      promptY: () => y - 40,
    });

    c.setSignId = (id) => { signId = id; draw(); };
    c.getSignId = () => signId;
    // For note signs with altText (rule toggles): show altText instead of text.
    c.setAlt = (on) => { useAlt = !!on; draw(); };
    c.isAlt = () => useAlt;
    return c;
  },
};
