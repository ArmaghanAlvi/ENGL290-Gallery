// Small "Enter/Space" tag shown above whatever the player can interact with.
// Shared and frozen after T0.
import { HEX, COLORS, makeText } from '../theme.js';

export class Prompt {
  constructor(scene, label = 'Enter/Space') {
    this.scene = scene;
    this.container = scene.add.container(0, 0).setDepth(800).setVisible(false);
    this.g = scene.add.graphics();
    this.text = makeText(scene, 0, 0, label, { fontSize: '16px', color: COLORS.text }).setOrigin(0.5);
    this.container.add([this.g, this.text]);
    this.setLabel(label);
  }

  setLabel(label) {
    if (label === this.label) return;
    this.label = label;
    this.text.setText(label);
    const w = this.text.width + 16;
    const h = 22;
    this.g.clear();
    this.g.fillStyle(HEX.cream, 1).fillRoundedRect(-w / 2, -h / 2, w, h, 6);
    this.g.lineStyle(2, HEX.accent, 1).strokeRoundedRect(-w / 2, -h / 2, w, h, 6);
  }

  /** Show centered at x, with its bottom at y. */
  show(x, y, label) {
    if (label) this.setLabel(label);
    this.container.setPosition(Math.round(x), Math.round(y - 14));
    this.container.setVisible(true);
  }

  hide() {
    this.container.setVisible(false);
  }

  destroy() {
    this.container.destroy();
  }
}

export default Prompt;
