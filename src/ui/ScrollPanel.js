// A large window that shows a whole text at once (no paging). If the text is taller
// than the window, it scrolls: mouse wheel / trackpad, Up/Down (W/S or arrows), or drag
// the scrollbar. Esc (or the × button) closes it. Used for the curator's note.
//
//   const { finished } = await ScrollPanel.open(scene, { title, text });
//
// While open it is `scene.modal`, so the player is frozen like with other text boxes.
import { WIDTH, HEIGHT } from '../config.js';
import { HEX, COLORS, makeText } from '../theme.js';

const M = 40; // margin around the window
const PAD = 26;
const TITLE_H = 40;
const FOOT_H = 30;
const BAR_W = 8;
const KEY_SPEED = 520; // px/s while Up/Down is held
const BODY_STYLE = { fontSize: '23px', lineSpacing: 6, color: COLORS.text };

export class ScrollPanel {
  constructor(scene, opts) {
    this.scene = scene;
    this.closed = false;
    this.promise = new Promise((resolve) => (this._resolve = resolve));
    const x = M;
    const y = M - 14;
    const w = WIDTH - M * 2;
    const h = HEIGHT - M * 2 + 6;
    const c = scene.add.container(0, 0).setDepth(1000).setScrollFactor(0);
    this.container = c;

    // Dim the room behind; clicking outside the window does nothing.
    const dim = scene.add.rectangle(0, 0, WIDTH, HEIGHT, 0x2b1b0e, 0.35).setOrigin(0).setInteractive();
    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.18).fillRoundedRect(x + 5, y + 6, w, h, 16);
    g.fillStyle(HEX.cream, 1).fillRoundedRect(x, y, w, h, 16);
    g.lineStyle(3, HEX.ground, 1).strokeRoundedRect(x, y, w, h, 16);
    c.add([dim, g]);
    if (opts.title) c.add(makeText(scene, x + PAD, y + 14, opts.title, { fontSize: '26px', color: COLORS.accent }));

    // Close button (×) in the corner.
    const closeBtn = makeText(scene, x + w - 18, y + 12, '×', { fontSize: '30px', color: COLORS.platform })
      .setOrigin(1, 0).setInteractive({ useHandCursor: true });
    closeBtn.on('pointerover', () => closeBtn.setColor(COLORS.accent));
    closeBtn.on('pointerout', () => closeBtn.setColor(COLORS.platform));
    closeBtn.on('pointerdown', () => this.close(true));
    c.add(closeBtn);

    // Text viewport.
    this.view = { x: x + PAD, y: y + TITLE_H + 8, w: w - PAD * 2 - BAR_W - 10, h: h - TITLE_H - 8 - FOOT_H - 6 };
    const v = this.view;
    this.body = makeText(scene, v.x, v.y, String(opts.text || '').replace(/\r/g, '').trim(), {
      ...BODY_STYLE, wordWrap: { width: v.w, useAdvancedWrap: true },
    });
    const maskShape = scene.make.graphics({ add: false });
    maskShape.fillStyle(0xffffff).fillRect(v.x, v.y, v.w + 4, v.h);
    this.body.setMask(maskShape.createGeometryMask());
    this.maskShape = maskShape;
    c.add(this.body);

    this.maxScroll = Math.max(0, this.body.height - v.h + 4);
    this.scroll = 0;

    // Scrollbar (only when needed).
    this.bar = scene.add.graphics();
    c.add(this.bar);
    const bx = v.x + v.w + 10;
    this.barTrack = { x: bx, y: v.y, h: v.h };
    if (this.maxScroll > 0) {
      const hit = scene.add.zone(bx - 6, v.y, BAR_W + 12, v.h).setOrigin(0).setInteractive({ useHandCursor: true });
      const scrollTo = (py) => {
        const thumbH = this.thumbH();
        const t = (py - v.y - thumbH / 2) / (v.h - thumbH);
        this.setScroll(t * this.maxScroll);
      };
      hit.on('pointerdown', (p) => { this.dragging = true; scrollTo(p.y); });
      scene.input.on('pointermove', this._onMove = (p) => { if (this.dragging && p.isDown) scrollTo(p.y); });
      scene.input.on('pointerup', this._onUp = () => { this.dragging = false; });
      c.add(hit);
    }
    scene.input.on('wheel', this._onWheel = (p, objs, dx, dy) => this.setScroll(this.scroll + dy * 0.6));

    const hint = this.maxScroll > 0 ? 'Scroll: mouse wheel or ↑/↓ · Esc to close' : 'Esc to close';
    c.add(makeText(scene, x + w - PAD, y + h - 10, hint, { fontSize: '17px', color: COLORS.platform }).setOrigin(1, 1));

    this.drawBar();
    this.openedFrame = scene.game.loop.frame;
    scene.events.on('update', this.update, this);
    scene.events.once('shutdown', () => this.close(false), this);
  }

  thumbH() {
    const v = this.view;
    return Math.max(30, v.h * (v.h / (v.h + this.maxScroll)));
  }

  setScroll(s) {
    this.scroll = Math.max(0, Math.min(this.maxScroll, s));
    this.body.y = this.view.y - this.scroll;
    this.drawBar();
  }

  drawBar() {
    const b = this.bar;
    b.clear();
    if (this.maxScroll <= 0) return;
    const { x, y, h } = this.barTrack;
    b.fillStyle(HEX.platform, 0.18).fillRoundedRect(x, y, BAR_W, h, 4);
    const th = this.thumbH();
    const ty = y + (h - th) * (this.scroll / this.maxScroll);
    b.fillStyle(HEX.platform, 0.85).fillRoundedRect(x, ty, BAR_W, th, 4);
  }

  update(time, delta) {
    if (this.closed) return;
    const input = this.scene.inputs;
    if (!input || this.scene.game.loop.frame === this.openedFrame) return;
    if (input.pressed('close')) { this.close(true); return; }
    const dt = delta / 1000;
    if (input.isDown('up')) this.setScroll(this.scroll - KEY_SPEED * dt);
    if (input.isDown('down')) this.setScroll(this.scroll + KEY_SPEED * dt);
  }

  close(finished = false) {
    if (this.closed) return;
    this.closed = true;
    const scene = this.scene;
    scene.events.off('update', this.update, this);
    scene.input.off('wheel', this._onWheel);
    if (this._onMove) scene.input.off('pointermove', this._onMove);
    if (this._onUp) scene.input.off('pointerup', this._onUp);
    if (this.container && this.container.scene) this.container.destroy();
    this.maskShape.destroy();
    this._resolve({ finished: !!finished, choice: null });
    if (this.onClose) this.onClose();
  }

  /** Opens the window and returns a Promise of { finished }. */
  static open(scene, opts) {
    if (scene.modal) scene.modal.close(false);
    const panel = new ScrollPanel(scene, opts);
    scene.modal = panel;
    panel.onClose = () => {
      if (scene.modal === panel) scene.modal = null;
      scene.lastModalCloseFrame = scene.game.loop.frame;
    };
    return panel.promise;
  }
}

export default ScrollPanel;
