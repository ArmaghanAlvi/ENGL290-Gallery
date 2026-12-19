// Keyboard and mouse input. Both control schemes are always active.
// Shared and frozen after T0.
//
// Uses window listeners (not Phaser keys) so held keys survive room changes,
// and so several systems can read the same "pressed this frame" state.

export const ACTIONS = {
  left: ['KeyA', 'ArrowLeft'],
  right: ['KeyD', 'ArrowRight'],
  up: ['KeyW', 'ArrowUp'],
  down: ['KeyS', 'ArrowDown'],
  jump: ['KeyW', 'ArrowUp'],
  interact: ['Enter', 'NumpadEnter', 'Space'],
  close: ['Escape'],
};

const PREVENT = new Set(['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']);

const held = new Set();
let pendingKeys = [];
let pendingClicks = 0;
let frameKeys = new Set();
let frameClicked = false;
let installed = false;

function install() {
  if (installed) return;
  installed = true;
  window.addEventListener('keydown', (e) => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    if (PREVENT.has(e.code)) e.preventDefault();
    if (!e.repeat) pendingKeys.push(e.code);
    held.add(e.code);
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => held.clear());
}

export class Input {
  /** @param {Phaser.Scene} scene */
  constructor(scene) {
    install();
    this.scene = scene;
    this.anyWaiters = [];
    // Start each room with a clean frame so a key that changed rooms isn't re-used.
    pendingKeys = [];
    pendingClicks = 0;
    this._onPointer = (pointer, currentlyOver) => {
      pendingClicks += 1;
      this._lastClickOverObject = currentlyOver && currentlyOver.length > 0;
    };
    scene.input.on('pointerdown', this._onPointer);
    scene.events.on('preupdate', this.beginFrame, this);
    scene.events.once('shutdown', this.destroy, this);
  }

  beginFrame() {
    frameKeys = new Set(pendingKeys);
    frameClicked = pendingClicks > 0;
    const clickOnObject = this._lastClickOverObject;
    pendingKeys = [];
    pendingClicks = 0;
    this._lastClickOverObject = false;
    if (this.anyWaiters.length && (frameKeys.size > 0 || (frameClicked && !clickOnObject))) {
      const waiters = this.anyWaiters;
      this.anyWaiters = [];
      waiters.forEach((fn) => fn());
    }
  }

  /** True while any key for the action is held. */
  isDown(action) {
    return ACTIONS[action].some((c) => held.has(c));
  }

  /** True on the frame a key for the action was pressed. */
  pressed(action) {
    return ACTIONS[action].some((c) => frameKeys.has(c));
  }

  /** True on the frame a key with this KeyboardEvent.code was pressed (e.g. 'KeyR', 'Digit3'). */
  pressedCode(code) {
    return frameKeys.has(code);
  }

  /** True if any key was pressed this frame. */
  anyKeyPressed() {
    return frameKeys.size > 0;
  }

  /** True if the mouse/touch was pressed this frame. */
  clicked() {
    return frameClicked;
  }

  /**
   * Resolves on the next key press or click. Clicks on interactive game objects
   * (like a button) are ignored, so they don't count as "any button".
   */
  onceAny(callback) {
    return new Promise((resolve) => {
      this.anyWaiters.push(() => {
        if (callback) callback();
        resolve();
      });
    });
  }

  destroy() {
    this.scene.input.off('pointerdown', this._onPointer);
    this.scene.events.off('preupdate', this.beginFrame, this);
    this.anyWaiters = [];
  }
}
