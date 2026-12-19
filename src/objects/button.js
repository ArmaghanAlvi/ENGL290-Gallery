// Floor button (T5). Pressed by standing on it. Emits `switch:<target>` with { on }.
//
//   { type: 'button', x, y, target: 'door-id', mode?: 'hold' | 'toggle', color?, id? }
//
// mode 'hold' (default): { on: true } when stepped on, { on: false } when the player steps off.
// mode 'toggle': each new step flips the state and emits the new { on }.
// x, y = the tile the button sits in (it lies flat on the floor below row y).
// The returned object has isOn() and press(on) (for room hooks).
import Phaser from 'phaser';
import { HEX } from '../theme.js';

// Optional `color` ties a switch to what it opens: give the button/lock and its door the
// same color so players can see which goes with which. Named colors: red, blue, green,
// purple, teal, gold, orange, or any '#RRGGBB'.
export const SWITCH_COLORS = { red: 0xC0392B, blue: 0x3B6FB6, green: 0x4E8F3A, purple: 0x7D4FA0, teal: 0x2E8C86, gold: 0xD9A520, orange: 0xE07B2A };
export function switchColor(c, fallback) {
  if (!c) return fallback;
  if (SWITCH_COLORS[c] != null) return SWITCH_COLORS[c];
  if (/^#[0-9a-f]{6}$/i.test(c)) return parseInt(c.slice(1), 16);
  return fallback;
}

export default {
  type: 'button',
  create(scene, def, ctx) {
    const t = ctx.tile;
    const { x, y } = ctx.toPx(def.x, def.y);
    const cx = x + t / 2;
    const g = scene.add.graphics({ x: cx, y }).setDepth(95);
    const capColor = switchColor(def.color, HEX.exit);
    const mode = def.mode === 'toggle' ? 'toggle' : 'hold';

    const state = { on: false, pressed: false };
    const draw = () => {
      g.clear();
      // base
      g.fillStyle(HEX.ground, 1).fillRoundedRect(-13, -5, 26, 5, 2);
      // cap: sinks while pressed, glows orange while on
      const capH = state.pressed ? 3 : 7;
      g.fillStyle(capColor, 1).fillRoundedRect(-9, -5 - capH, 18, capH + 1, 3);
      g.lineStyle(1.5, HEX.ground, 1).strokeRoundedRect(-9, -5 - capH, 18, capH + 1, 3);
      // little light on the base: lit while on
      g.fillStyle(state.on ? 0xFFF3A0 : HEX.ground, 1).fillCircle(10, -2.5, 1.6);
    };
    draw();

    const emit = () => {
      if (def.target) ctx.api.emit(`switch:${def.target}`, { on: state.on, source: def.id || 'button' });
    };
    g.isOn = () => state.on;
    g.press = (on) => {
      state.on = !!on;
      draw();
      emit();
    };
    g.__state = state;
    g.__mode = mode;
    // Zone the player's feet must be in to press it (a bit wider than the cap).
    g.__zone = new Phaser.Geom.Rectangle(cx - 14, y - 12, 28, 14);
    g.__draw = draw;
    g.__emit = emit;
    return g;
  },

  update(g, scene, ctx) {
    const p = ctx.player;
    const s = g.__state;
    const z = g.__zone;
    const feetOn = p.onGround && p.figure.container.visible
      && p.bottom >= z.top && p.bottom <= z.bottom + 2
      && p.body.right > z.left && p.body.left < z.right;
    if (feetOn === s.pressed) return;
    s.pressed = feetOn;
    if (g.__mode === 'hold') {
      s.on = feetOn;
      g.__emit();
    } else if (feetOn) {
      s.on = !s.on;
      g.__emit();
    }
    g.__draw();
  },
};
