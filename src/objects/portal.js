// Portal: walk into it and you come out of its partner portal, moving the same way.
//
//   { type: 'portal', x, y, id: 'blue-a', to: 'blue-b', color: 'blue' }
//   { type: 'portal', x, y, id: 'blue-b', to: 'blue-a', color: 'blue' }
//   { type: 'portal', ..., switchId: 'power', startsOn: false }   // dark until `switch:power` { on }
//
// x, y = the bottom tile (the portal is 1 tile wide and 2 tall, standing on the floor of
// row y + 1). Give each end its own id and point `to` at the other end. After a trip the
// portal you arrive in waits until you step out of it before it works again. A portal
// that is off (or whose partner is off) is drawn dark and does nothing.
import { HEX } from '../theme.js';
import { switchColor } from './button.js';

const W = 22;
const HGT = 54;

export default {
  type: 'portal',
  create(scene, def, ctx) {
    const t = ctx.tile;
    const { x, y } = ctx.toPx(def.x, def.y);
    const cx = x + t / 2;
    const cy = y - HGT / 2 - 2;
    const color = switchColor(def.color, 0x3b6fb6);
    const g = scene.add.graphics({ x: cx, y: cy }).setDepth(125);
    const s = {
      def, g, cx, cy, bottom: y, color, on: def.startsOn !== false, armed: true, swirl: Math.random() * 6,
    };
    if (def.switchId) {
      ctx.api.on(`switch:${def.switchId}`, (data = {}) => {
        const v = data.on !== false;
        s.on = def.startsOn === false ? v : !v;
        if (s.on && !data.instant) scene.tweens.add({ targets: g, scale: { from: 1.3, to: 1 }, duration: 260, ease: 'Back.Out' });
      });
    }
    return s;
  },

  update(s, scene, ctx, time, delta) {
    const partner = s.partner || (s.partner = findPartner(scene, s.def.to));
    const live = s.on && partner && partner.on;
    s.swirl += (delta / 1000) * (live ? 4 : 0.6);
    draw(s, live);

    const player = ctx.player;
    const pb = player.body;
    const inside = pb.right > s.cx - W / 2 + 3 && pb.left < s.cx + W / 2 - 3 && pb.bottom > s.cy - HGT / 2 + 6 && pb.top < s.cy + HGT / 2;
    if (!inside) { s.armed = true; return; }
    if (!s.armed || !live || player.frozen || player.modalLock) return;

    // Travel: come out of the partner, keeping sideways speed.
    const vx = pb.velocity.x;
    const g = player.gravityDir;
    player.teleport(partner.cx, partner.bottom);
    if (g !== 1) player.setGravityDir(g);
    pb.setVelocity(vx, 0);
    partner.armed = false;
    s.armed = false;
    for (const p of [s, partner]) {
      scene.tweens.add({ targets: p.g, scaleX: { from: 1.35, to: 1 }, duration: 220, ease: 'Quad.easeOut' });
    }
  },
};

function findPartner(scene, id) {
  const entry = (scene.objects || []).find((o) => o.def.type === 'portal' && o.def.id === id);
  return entry ? entry.obj : null;
}

function draw(s, live) {
  const g = s.g;
  g.clear();
  // Frame
  g.fillStyle(HEX.ground, 1).fillEllipse(0, 0, W + 8, HGT + 8);
  g.fillStyle(live ? s.color : 0x4a4a4a, live ? 0.95 : 0.8).fillEllipse(0, 0, W, HGT);
  // Swirl lines
  g.lineStyle(2, 0xffffff, live ? 0.55 : 0.15);
  for (let i = 0; i < 3; i++) {
    const a = s.swirl + (i * Math.PI * 2) / 3;
    const ry = (HGT / 2 - 6) * Math.sin(a);
    g.lineBetween(-W / 2 + 5, ry * 0.6, W / 2 - 5, ry);
  }
  g.lineStyle(2, live ? 0xffffff : 0x777777, live ? 0.8 : 0.4).strokeEllipse(0, 0, W, HGT);
}
