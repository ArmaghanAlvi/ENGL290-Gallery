// Placeholder stick figure. T6 replaces the drawing and animations, but must keep
// this public API: constructor(scene), setPosition(x, bottomY), setFacing(dir),
// play(state), wave(), enterDoor(), setVisible(v), setAlpha(a), destroy(),
// and the `container` property.
//
// States: 'idle' | 'walk' | 'jump' | 'fall' | 'wallslide'.
// Size: 30 px tall, feet at the bottom of the container's origin (0, 0).
import { HEX } from '../theme.js';

export class StickFigure {
  constructor(scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 0).setDepth(500);
    this.g = scene.add.graphics();
    this.container.add(this.g);
    this.state = 'idle';
    this.facing = 1;
    this.waveUntil = 0;
    this.t = 0;
    scene.events.on('update', this.tick, this);
    scene.events.once('shutdown', () => scene.events.off('update', this.tick, this));
    this.draw();
  }

  setPosition(x, bottomY) {
    this.container.setPosition(x, bottomY);
    return this;
  }

  setFacing(dir) {
    if (dir === 0 || dir === this.facing) return this;
    this.facing = dir > 0 ? 1 : -1;
    this.container.scaleX = this.facing;
    return this;
  }

  play(state) {
    this.state = state;
    return this;
  }

  /** Waves one arm for about a second. Returns a Promise when done. */
  wave() {
    this.waveUntil = this.scene.time.now + 1000;
    return new Promise((r) => this.scene.time.delayedCall(1000, r));
  }

  /** Fades the figure out (as if walking through a door). Returns a Promise. */
  enterDoor() {
    return new Promise((r) => {
      this.scene.tweens.add({ targets: this.container, alpha: 0, duration: 400, onComplete: r });
    });
  }

  setVisible(v) { this.container.setVisible(v); return this; }
  setAlpha(a) { this.container.setAlpha(a); return this; }

  tick(time, delta) {
    this.t += delta;
    this.draw();
  }

  draw() {
    const g = this.g;
    const s = this.state;
    const t = this.t / 1000;
    g.clear();
    g.lineStyle(2.5, HEX.text, 1);
    // Feet at y=0, head on top. Total height 30.
    const hipY = -12;
    const neckY = -21;
    const headR = 4.5;
    const bob = s === 'idle' ? Math.sin(t * 2.5) * 0.6 : 0;
    // Head
    g.strokeCircle(0, neckY - headR + bob, headR);
    // Body
    g.lineBetween(0, neckY + bob, 0, hipY);
    // Legs
    let swing = 0;
    if (s === 'walk') swing = Math.sin(t * 16) * 5;
    if (s === 'jump') { g.lineBetween(0, hipY, -4, -3); g.lineBetween(0, hipY, 5, -5); }
    else if (s === 'fall') { g.lineBetween(0, hipY, -5, 0); g.lineBetween(0, hipY, 4, -2); }
    else { g.lineBetween(0, hipY, -3 + swing, 0); g.lineBetween(0, hipY, 3 - swing, 0); }
    // Arms
    const shoulderY = neckY + 3 + bob;
    const waving = this.scene.time.now < this.waveUntil;
    if (waving) {
      const a = Math.sin(t * 14) * 3;
      g.lineBetween(0, shoulderY, 6 + a, shoulderY - 9);
      g.lineBetween(0, shoulderY, -5, shoulderY + 7);
    } else if (s === 'wallslide') {
      g.lineBetween(0, shoulderY, 6, shoulderY - 4);
      g.lineBetween(0, shoulderY, 6, shoulderY + 3);
    } else if (s === 'jump' || s === 'fall') {
      g.lineBetween(0, shoulderY, -6, shoulderY - 5);
      g.lineBetween(0, shoulderY, 6, shoulderY - 5);
    } else {
      g.lineBetween(0, shoulderY, -4 - swing * 0.6, shoulderY + 8);
      g.lineBetween(0, shoulderY, 4 + swing * 0.6, shoulderY + 8);
    }
  }

  destroy() {
    this.scene.events.off('update', this.tick, this);
    this.container.destroy();
  }
}

export default StickFigure;
