// Pickup: a small floating thing to collect (a page, a star, a gear...). When every
// pickup of a group in the room is collected, the room gets `switch:<group>` { on: true }
// (so a set of pickups can open a door, start a mover or turn blocks on/off).
//
//   { type: 'pickup', x, y, group: 'pages', look: 'page' }   // look: page | star | gear | spark
//
// x, y = the tile it floats in. Collected pickups stay collected until the page is
// reloaded (leave and come back and the group is still done). A small "2/3" pops up
// as you collect them.
import { HEX, COLORS, makeText } from '../theme.js';

export const collected = new Set();

const LOOKS = {
  page(g) {
    g.fillStyle(HEX.cream, 1).fillRect(-7, -9, 14, 18);
    g.lineStyle(1.5, HEX.ground, 1).strokeRect(-7, -9, 14, 18);
    g.lineStyle(1, HEX.accent, 1);
    for (let i = 0; i < 3; i++) g.lineBetween(-4, -4 + i * 4, 4, -4 + i * 4);
  },
  star(g) {
    const pts = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 4.5 : 10;
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
    }
    g.fillStyle(0xe8c24a, 1).fillPoints(pts, true);
    g.lineStyle(1.5, HEX.ground, 1).strokePoints(pts, true);
  },
  gear(g) {
    g.fillStyle(0x9a9a9a, 1);
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4;
      g.fillCircle(Math.cos(a) * 8, Math.sin(a) * 8, 3);
    }
    g.fillCircle(0, 0, 8);
    g.lineStyle(1.5, HEX.ground, 1).strokeCircle(0, 0, 8);
    g.fillStyle(HEX.ground, 1).fillCircle(0, 0, 3);
  },
  spark(g) {
    g.fillStyle(0x7fd1e8, 1).fillCircle(0, 0, 7);
    g.lineStyle(2, 0xffffff, 0.9).lineBetween(-10, 0, 10, 0).lineBetween(0, -10, 0, 10);
    g.lineStyle(1.5, HEX.ground, 1).strokeCircle(0, 0, 7);
  },
};

export default {
  type: 'pickup',
  create(scene, def, ctx) {
    const t = ctx.tile;
    const { x, y } = ctx.toPx(def.x, def.y);
    const cx = x + t / 2;
    const cy = y - t / 2;
    const room = ctx.api.room.id;
    const group = def.group || 'pickups';
    const key = `${room}:${group}:${def.x},${def.y}`;
    // Count the group's members in this room.
    const members = (ctx.api.room.objects || []).filter((o) => o.type === 'pickup' && (o.group || 'pickups') === group);
    const total = members.length;
    const countDone = () => members.filter((o) => collected.has(`${room}:${group}:${o.x},${o.y}`)).length;

    const c = scene.add.container(cx, cy).setDepth(130);
    const glow = scene.add.circle(0, 0, 14, 0xfff3c4, 0.35);
    const g = scene.add.graphics();
    (LOOKS[def.look] || LOOKS.star)(g);
    c.add([glow, g]);
    const s = { c, cx, cy, key, group, total, countDone, taken: collected.has(key), seed: Math.random() * 6 };
    if (s.taken) c.setVisible(false);

    // Group already finished on an earlier visit: tell the room once everything is built.
    if (members[0] && members[0] === def && countDone() === total) {
      scene.time.delayedCall(0, () => ctx.api.emit(`switch:${group}`, { on: true, instant: true }));
    }
    return s;
  },

  update(s, scene, ctx, time) {
    if (s.taken) return;
    s.c.y = s.cy + Math.sin(time / 300 + s.seed) * 3;
    s.c.rotation = Math.sin(time / 500 + s.seed) * 0.15;
    const b = ctx.player.body;
    if (!(b.right > s.cx - 11 && b.left < s.cx + 11 && b.bottom > s.c.y - 11 && b.top < s.c.y + 11)) return;
    s.taken = true;
    collected.add(s.key);
    const done = s.countDone();
    scene.tweens.add({
      targets: s.c, y: s.c.y - 18, alpha: 0, scale: 1.6, duration: 260, ease: 'Quad.easeOut',
      onComplete: () => s.c.setVisible(false),
    });
    const label = makeText(scene, s.cx, s.c.y - 16, `${done}/${s.total}`, {
      fontSize: '18px', color: COLORS.text, backgroundColor: COLORS.cream, padding: { x: 4, y: 1 },
    }).setOrigin(0.5, 1).setDepth(700);
    scene.tweens.add({ targets: label, y: label.y - 24, alpha: 0, delay: 600, duration: 500, onComplete: () => label.destroy() });
    if (done === s.total) ctx.api.emit(`switch:${s.group}`, { on: true });
  },
};
