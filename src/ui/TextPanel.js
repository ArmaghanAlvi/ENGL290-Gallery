// Shared logic for DialogBox and SpeechBubble: pagination, choices, input, promise.
// Shared and frozen after T0.
import { makeText, COLORS } from '../theme.js';

/**
 * Splits sections of text into pages that fit in `maxHeight` px at `width` px.
 * Each section starts on a new page. Blank lines (paragraph breaks) are kept
 * inside a page but dropped at the top of a page.
 */
export function paginate(scene, sections, style, width, maxHeight) {
  const probe = makeText(scene, -9999, -9999, '', { ...style, wordWrap: { width, useAdvancedWrap: true } });
  // Measure the real line height of this font so pages never overflow.
  probe.setText('Ag');
  const one = probe.height;
  probe.setText('Ag\nAg');
  const lineH = probe.height - one;
  const maxLines = Math.max(1, Math.floor((maxHeight - one) / lineH) + 1);
  const pages = [];
  for (const section of sections) {
    if (section == null || String(section).trim() === '') continue;
    const lines = probe.getWrappedText(String(section).replace(/\r/g, '').trim());
    let page = [];
    for (const line of lines) {
      if (page.length === 0 && line.trim() === '') continue;
      page.push(line);
      if (page.length >= maxLines) {
        pages.push(page);
        page = [];
      }
    }
    while (page.length && page[page.length - 1].trim() === '') page.pop();
    if (page.length) pages.push(page);
  }
  probe.destroy();
  return pages.length ? pages.map((p) => p.join('\n')) : [''];
}

/**
 * Base class. Subclasses build `this.container`, `this.bodyText`, `this.hintText`,
 * `this.pageText` and `this.choiceTexts`, and call `this.start()`.
 *
 * opts: { sections: string[], choices?: [{label, value}], hint?: string,
 *         lastHint?: string, anyKey?: boolean (any key advances),
 *         defaultChoice?: number (index selected when the choices appear) }
 */
export class TextPanel {
  constructor(scene, opts) {
    this.scene = scene;
    this.opts = opts;
    this.choices = opts.choices && opts.choices.length ? opts.choices : null;
    this.choiceIndex = this.choices ? Math.min(Math.max(0, opts.defaultChoice | 0), this.choices.length - 1) : 0;
    this.page = 0;
    this.pages = [''];
    this.closed = false;
    this.promise = new Promise((resolve) => (this._resolve = resolve));
  }

  get onLastPage() {
    return this.page >= this.pages.length - 1;
  }

  start() {
    // Ignore the key/click that opened this panel.
    this.openedFrame = this.scene.game.loop.frame;
    this.showPage(0);
    this.scene.events.on('update', this.update, this);
    this.scene.events.once('shutdown', () => this.close(false), this);
  }

  showPage(i) {
    this.page = i;
    this.bodyText.setText(this.pages[i]);
    if (this.pageText) {
      this.pageText.setText(this.pages.length > 1 ? `${i + 1}/${this.pages.length}` : '');
    }
    const last = this.onLastPage;
    const showChoices = last && this.choices;
    (this.choiceTexts || []).forEach((t) => t.setVisible(!!showChoices));
    if (showChoices) this.renderChoices();
    if (this.hintText) {
      let hint = this.opts.hint || 'Enter/Space to continue';
      if (last) hint = showChoices ? '←/→ choose · Enter/Space select' : (this.opts.lastHint || this.opts.hint || 'Enter/Space to close');
      this.hintText.setText(hint);
    }
  }

  renderChoices() {
    this.choiceTexts.forEach((t, i) => {
      const on = i === this.choiceIndex;
      t.setText(on ? `▶ ${this.choices[i].label}` : `   ${this.choices[i].label}`);
      t.setColor(on ? COLORS.accent : COLORS.text);
    });
  }

  advance() {
    if (!this.onLastPage) {
      this.showPage(this.page + 1);
      return;
    }
    const choice = this.choices ? this.choices[this.choiceIndex].value : null;
    this.close(true, choice);
  }

  update() {
    if (this.closed) return;
    const input = this.scene.inputs;
    if (!input || this.scene.game.loop.frame === this.openedFrame) return;
    if (input.pressed('close')) {
      this.close(this.onLastPage, null);
      return;
    }
    if (this.onLastPage && this.choices) {
      if (input.pressed('left')) { this.choiceIndex = (this.choiceIndex + this.choices.length - 1) % this.choices.length; this.renderChoices(); return; }
      if (input.pressed('right')) { this.choiceIndex = (this.choiceIndex + 1) % this.choices.length; this.renderChoices(); return; }
      if (input.pressed('interact')) this.advance();
      return;
    }
    if (input.pressed('interact') || (this.opts.anyKey && input.anyKeyPressed()) || (this.useGlobalClick !== false && input.clicked())) {
      this.advance();
    }
  }

  /** Close the panel. Resolves the promise with { finished, choice }. */
  close(finished = false, choice = null) {
    if (this.closed) return;
    this.closed = true;
    this.scene.events.off('update', this.update, this);
    if (this.container && this.container.scene) this.container.destroy();
    this._resolve({ finished: !!finished, choice });
    if (this.onClose) this.onClose();
  }
}
