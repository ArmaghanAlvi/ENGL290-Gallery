// Sliding door (T5): a 1 x 3 tile solid block that slides up into its frame to open.
//
//   { type: 'door', x, y, id: 'door-id', startsOpen?: false, h?: 3, color? }
// `color` (see button.js) tints the stripe to match its button or lock.
//
// Listens for `switch:<id>` with { on, instant? }. on: true flips it away from its
// starting state (a closed door opens; a startsOpen door closes); on: false puts it back.
// x, y = bottom-left tile. If the player is standing in the doorway when it should
// close, it waits until they step out.
// The returned container has open(), close(), isOpen() for room hooks.
import { HEX } from '../theme.js';
import { switchColor } from './button.js';

const SLIDE_MS = 260;

export default {
  type: 'door',
  create(scene, def, ctx) {
    const t = ctx.tile;
    const h = (def.h || 3) * t;
    const w = t;
    const { x, y } = ctx.toPx(def.x, def.y);
    const top = y - h;
    const stripe = switchColor(def.color, HEX.accent);
    const startsOpen = !!def.startsOpen;

    const c = scene.add.container(x, top).setDepth(110);
    const frame = scene.add.graphics();
    // Frame: dark posts and lintel that stay put.
    frame.fillStyle(HEX.ground, 1).fillRect(-3, -6, w + 6, 6);
    frame.fillStyle(HEX.ground, 0.55).fillRect(-3, 0, 3, h).fillRect(w, 0, 3, h);
    const panel = scene.add.graphics();
    c.add([panel, frame]);
    // Mask so the panel disappears into the lintel when it slides up.
    const maskShape = scene.make.graphics({ x, y: top, add: false });
    maskShape.fillStyle(0xffffff).fillRect(0, 0, w, h);
    panel.setMask(maskShape.createGeometryMask());

    const drawPanel = () => {
      panel.clear();
      panel.fillStyle(HEX.platform, 1).fillRect(1, 0, w - 2, h);
      panel.lineStyle(2, HEX.ground, 1).strokeRect(2, 1, w - 4, h - 2);
      // Planks
      panel.lineStyle(1.5, HEX.ground, 0.6);
      for (let i = 1; i < 3; i++) panel.lineBetween(4, (h * i) / 3, w - 4, (h * i) / 3);
      // Orange stripe so doors read as "switchable"
      panel.fillStyle(stripe, 1).fillRect(w / 2 - 3, h / 2 - 8, 6, 16);
      panel.lineStyle(1, HEX.ground, 1).strokeRect(w / 2 - 3, h / 2 - 8, 6, 16);
    };
    drawPanel();

    // Physics body: a static rectangle the player collides with while closed.
    const block = scene.add.rectangle(x + w / 2, top + h / 2, w, h).setVisible(false);
    scene.physics.add.existing(block, true);
    ctx.addSolid(block);

    const state = { open: startsOpen, wantOpen: startsOpen, tween: null };
    const setPanel = (frac) => { panel.y = -frac * h; }; // 0 = closed, 1 = open
    setPanel(startsOpen ? 1 : 0);
    block.body.enable = !startsOpen;

    const playerInDoorway = () => {
      const pb = ctx.player.body;
      return pb.right > x + 1 && pb.left < x + w - 1 && pb.bottom > top && pb.top < y;
    };

    const apply = (open, instant) => {
      state.wantOpen = open;
      if (open === state.open) return;
      if (!open && playerInDoorway()) return; // retried in update()
      state.open = open;
      if (state.tween) state.tween.stop();
      if (open) block.body.enable = false;
      else block.body.enable = true;
      const to = open ? 1 : 0;
      if (instant) {
        setPanel(to);
        return;
      }
      const from = -panel.y / h;
      state.tween = scene.tweens.addCounter({
        from, to, duration: SLIDE_MS * Math.abs(to - from), ease: 'Sine.easeInOut',
        onUpdate: (tw) => setPanel(tw.getValue()),
      });
    };

    if (def.id) {
      ctx.api.on(`switch:${def.id}`, (data = {}) => {
        const on = data.on !== false;
        apply(startsOpen ? !on : on, !!data.instant);
      });
    }

    c.open = (instant) => apply(true, instant);
    c.close = (instant) => apply(false, instant);
    c.isOpen = () => state.open;
    c.__state = state;
    c.__apply = apply;
    c.on('destroy', () => maskShape.destroy());
    return c;
  },

  update(c) {
    const s = c.__state;
    if (s.wantOpen !== s.open) c.__apply(s.wantOpen, false);
  },
};
