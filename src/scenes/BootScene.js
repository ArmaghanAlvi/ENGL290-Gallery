// Loads the font, the content file and any room art, then starts room 0.
// Shared and frozen after T0.
import Phaser from 'phaser';
import { WIDTH, HEIGHT } from '../config.js';
import { COLORS, FONT, makeText } from '../theme.js';
import { loadContent } from '../content/loadContent.js';
import { progress } from '../core/progress.js';
import { ROOMS } from '../rooms/index.js';

const BASE = import.meta.env.BASE_URL || './';

async function loadFont() {
  try {
    const face = new FontFace(FONT, `url(${BASE}fonts/PatrickHand.woff2)`);
    await face.load();
    document.fonts.add(face);
  } catch (err) {
    console.warn('[boot] Font failed to load, using fallback.', err);
  }
}

export class BootScene extends Phaser.Scene {
  constructor() {
    super('BootScene');
  }

  // Optional art: public/media/<art>.png for each exhibit. Only files that exist are loaded,
  // so missing art doesn't fill the console with errors.
  async loadMedia() {
    const arts = new Set();
    for (const room of ROOMS) {
      for (const o of room.objects || []) if (o.type === 'exhibit' && o.art) arts.add(o.art);
    }
    const found = await Promise.all([...arts].map(async (a) => {
      try {
        const res = await fetch(`${BASE}media/${a}.png`, { method: 'HEAD' });
        const type = res.headers.get('content-type') || '';
        return res.ok && type.startsWith('image/') ? a : null;
      } catch {
        return null;
      }
    }));
    const list = found.filter(Boolean);
    if (!list.length) return;
    list.forEach((a) => this.load.image(`media-${a}`, `${BASE}media/${a}.png`));
    await new Promise((resolve) => {
      this.load.once('complete', resolve);
      this.load.start();
    });
  }

  async create() {
    this.cameras.main.setBackgroundColor(COLORS.background);
    const label = this.add.text(WIDTH / 2, HEIGHT / 2, 'Loading…', { fontSize: '28px', color: COLORS.text }).setOrigin(0.5);
    try {
      const [content] = await Promise.all([loadContent(), loadFont(), this.loadMedia()]);
      this.registry.set('content', content);
      progress.init(content);
      if (import.meta.env.DEV) window.__gallery = { game: this.game, content, progress };
      label.destroy();
      this.scene.start('RoomScene', { index: 0, side: 'left' });
    } catch (err) {
      console.error('[boot] Could not start the gallery.', err);
      label.destroy();
      makeText(this, WIDTH / 2, HEIGHT / 2, 'Sorry, the gallery could not load.\nTry the "Read all text" link below.', {
        fontSize: '26px', align: 'center',
      }).setOrigin(0.5);
    }
  }
}

export default BootScene;
