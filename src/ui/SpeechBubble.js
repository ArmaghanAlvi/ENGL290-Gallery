// Speech bubble anchored above the stick figure's head. Shared and frozen after T0.
//
//   const { finished, choice } = await SpeechBubble.open(scene, player, {
//     sections: ['Hello!'], hint: 'hit any button to continue',
//     choices: [{ label: 'Leave', value: 'leave' }, { label: 'Stay', value: 'stay' }],
//   });
//
// `anchor` is anything with x and a `headY` (or y) in pixels: usually the Player.
// Any key or click continues (unless there are choices on the last page).
import { WIDTH } from '../config.js';
import { HEX, COLORS, makeText } from '../theme.js';
import { TextPanel, paginate } from './TextPanel.js';

const W = 400;
const PAD = 14;
const LINE_H = 26;
const MAX_TEXT_H = 140; // about 5 lines
const BODY_STYLE = { fontSize: '22px', lineSpacing: 4, color: COLORS.text };

export class SpeechBubble extends TextPanel {
  constructor(scene, anchor, opts) {
    super(scene, { anyKey: true, hint: 'hit any button to continue', ...opts });
    this.anchor = anchor;
    this.pages = paginate(scene, opts.sections || [], BODY_STYLE, W - PAD * 2, MAX_TEXT_H);

    // Size the bubble to the tallest page so it doesn't jump around.
    const probe = makeText(scene, -9999, -9999, '', { ...BODY_STYLE, wordWrap: { width: W - PAD * 2, useAdvancedWrap: true } });
    let maxH = 0;
    for (const p of this.pages) { probe.setText(p); maxH = Math.max(maxH, probe.height); }
    probe.destroy();
    const choiceH = this.choices ? 30 : 0;
    this.h = Math.max(LINE_H, maxH) + PAD * 2 + 22 + choiceH;

    // Container origin = the tail tip (just above the head); the bubble sits above it.
    const c = scene.add.container(0, 0).setDepth(900);
    this.container = c;
    this.g = scene.add.graphics();
    c.add(this.g);
    this.bodyText = makeText(scene, 0, 0, '', { ...BODY_STYLE, wordWrap: { width: W - PAD * 2, useAdvancedWrap: true } });
    this.hintText = makeText(scene, 0, 0, '', { fontSize: '15px', color: COLORS.platform }).setOrigin(1, 1);
    this.pageText = makeText(scene, 0, 0, '', { fontSize: '15px', color: COLORS.platform }).setOrigin(0, 1);
    c.add([this.bodyText, this.hintText, this.pageText]);
    this.choiceTexts = (this.choices || []).map((ch, i) => {
      const t = makeText(scene, 0, 0, ch.label, { fontSize: '21px' }).setOrigin(0, 1);
      t.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        this.choiceIndex = i;
        this.renderChoices();
        this.advance();
      });
      c.add(t);
      return t;
    });
    this.layout();

    c.setScale(0.05);
    scene.tweens.add({ targets: c, scale: 1, duration: 220, ease: 'Back.Out' });
    scene.events.on('postupdate', this.layout, this);
    this.start();
  }

  layout() {
    if (this.closed) return;
    const ax = this.anchor.x;
    const ay = (this.anchor.headY != null ? this.anchor.headY : this.anchor.y) - 8;
    const c = this.container;
    c.setPosition(ax, ay);
    // Bubble rect in container space, clamped to stay on screen.
    let left = -W / 2;
    const minLeft = 8 - ax;
    const maxLeft = WIDTH - 8 - W - ax;
    left = Math.min(Math.max(left, minLeft), maxLeft);
    const top = -14 - this.h;
    if (this._lastLeft === left && this._lastTop === top) return;
    this._lastLeft = left;
    this._lastTop = top;

    const g = this.g;
    g.clear();
    g.fillStyle(0x000000, 0.15).fillRoundedRect(left + 3, top + 4, W, this.h, 16);
    g.fillStyle(HEX.cream, 1).fillRoundedRect(left, top, W, this.h, 16);
    g.lineStyle(3, HEX.ground, 1).strokeRoundedRect(left, top, W, this.h, 16);
    // Tail
    const tx = Math.min(Math.max(0, left + 24), left + W - 24);
    g.fillStyle(HEX.cream, 1).fillTriangle(tx - 10, top + this.h - 2, tx + 10, top + this.h - 2, 0, 0);
    g.lineStyle(3, HEX.ground, 1);
    g.lineBetween(tx - 10, top + this.h, 0, 0);
    g.lineBetween(tx + 10, top + this.h, 0, 0);

    this.bodyText.setPosition(left + PAD, top + PAD - 2);
    this.hintText.setPosition(left + W - PAD, top + this.h - 6);
    this.pageText.setPosition(left + PAD, top + this.h - 6);
    this.choiceTexts.forEach((t, i) => t.setPosition(left + PAD + i * 150, top + this.h - 26));
  }

  close(finished, choice) {
    this.scene.events.off('postupdate', this.layout, this);
    super.close(finished, choice);
  }

  /** Opens a bubble above `anchor` and returns a Promise of { finished, choice }. */
  static open(scene, anchor, opts) {
    if (scene.modal) scene.modal.close(false);
    const b = new SpeechBubble(scene, anchor, opts);
    scene.modal = b;
    b.onClose = () => {
      if (scene.modal === b) scene.modal = null;
      scene.lastModalCloseFrame = scene.game.loop.frame;
    };
    return b.promise;
  }
}

export default SpeechBubble;
