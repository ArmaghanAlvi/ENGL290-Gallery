// Bottom-of-screen cream text box. Shared and frozen after T0.
//
//   const { finished, choice } = await DialogBox.open(scene, {
//     title: 'Optional title', sections: ['page group 1', 'page group 2'],
//     choices: [{ label: 'Open source', value: 'open' }, { label: 'Close', value: 'close' }],
//   });
//
// Text is split into pages automatically. Each section starts on a new page.
// Enter/Space (or click) continues, Esc closes. While open, scene.modal is set,
// which freezes the player.
import { WIDTH, HEIGHT } from '../config.js';
import { HEX, COLORS, makeText } from '../theme.js';
import { TextPanel, paginate } from './TextPanel.js';

const BOX = { x: 30, w: WIDTH - 60, h: 232, pad: 20 };
const BODY_STYLE = { fontSize: '25px', lineSpacing: 4, color: COLORS.text };

export class DialogBox extends TextPanel {
  constructor(scene, opts) {
    super(scene, opts);
    const y = HEIGHT - BOX.h - 16;
    const c = scene.add.container(0, 0).setDepth(1000).setScrollFactor(0);
    this.container = c;

    const g = scene.add.graphics();
    g.fillStyle(0x000000, 0.18).fillRoundedRect(BOX.x + 4, y + 5, BOX.w, BOX.h, 14);
    g.fillStyle(HEX.cream, 1).fillRoundedRect(BOX.x, y, BOX.w, BOX.h, 14);
    g.lineStyle(3, HEX.ground, 1).strokeRoundedRect(BOX.x, y, BOX.w, BOX.h, 14);
    c.add(g);

    let top = y + BOX.pad - 4;
    if (opts.title) {
      c.add(makeText(scene, BOX.x + BOX.pad, top, opts.title, { fontSize: '20px', color: COLORS.accent }));
      top += 26;
    }
    const bodyWidth = BOX.w - BOX.pad * 2;
    const bottomReserve = 30;
    this.pages = paginate(scene, opts.sections || [], BODY_STYLE, bodyWidth, y + BOX.h - bottomReserve - top);

    this.bodyText = makeText(scene, BOX.x + BOX.pad, top, '', { ...BODY_STYLE, wordWrap: { width: bodyWidth, useAdvancedWrap: true } });
    this.hintText = makeText(scene, BOX.x + BOX.w - BOX.pad, y + BOX.h - 10, '', { fontSize: '17px', color: COLORS.platform }).setOrigin(1, 1);
    this.pageText = makeText(scene, BOX.x + BOX.pad, y + BOX.h - 10, '', { fontSize: '17px', color: COLORS.platform }).setOrigin(0, 1);
    c.add([this.bodyText, this.hintText, this.pageText]);

    this.choiceTexts = (this.choices || []).map((ch, i) => {
      const t = makeText(scene, BOX.x + BOX.pad + 60 + i * 200, y + BOX.h - 12, ch.label, { fontSize: '22px' }).setOrigin(0, 1);
      t.setInteractive({ useHandCursor: true }).on('pointerdown', () => {
        this.choiceIndex = i;
        this.renderChoices();
        this.advance();
      });
      c.add(t);
      return t;
    });

    // Clicking the box also continues (but not on the last page when there are choices).
    const hit = scene.add.zone(BOX.x, y, BOX.w, BOX.h).setOrigin(0).setInteractive();
    hit.on('pointerdown', () => { if (!(this.onLastPage && this.choices)) this.advance(); });
    c.addAt(hit, 0);
    this.useGlobalClick = false; // the hit zone handles clicks

    this.start();
  }

  /** Opens a dialog and returns a Promise of { finished, choice }. */
  static open(scene, opts) {
    if (scene.modal) scene.modal.close(false);
    const box = new DialogBox(scene, opts);
    scene.modal = box;
    box.onClose = () => {
      if (scene.modal === box) scene.modal = null;
      scene.lastModalCloseFrame = scene.game.loop.frame;
    };
    return box.promise;
  }
}

/** Shows a titled block of text (for example the curator's note). */
export function openText(scene, title, text) {
  return DialogBox.open(scene, { title, sections: [text] });
}

export default DialogBox;
