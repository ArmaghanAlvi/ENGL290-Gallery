// Hand-drawn style stick figure (T6). Public API (frozen by T0):
//   constructor(scene), container, setPosition(x, bottomY), setFacing(dir),
//   play(state), wave() -> Promise, enterDoor() -> Promise, setVisible(v),
//   setAlpha(a), destroy().
//
// States: 'idle' | 'walk' | 'jump' | 'fall' | 'wallslide'.
// Size: 30 px tall, feet at the container's origin (0, 0), facing +x when facing = 1.
//
// The figure is a tiny skeleton: each state is a pose (joint angles) that may
// change over time. Switching states blends from the previous pose for a short
// moment, so movement never snaps. Angles are in radians, 0 = straight down,
// positive = toward the facing direction.
import { HEX } from '../theme.js';

const LINE = 2.4;            // stroke width
const HEAD_R = 4.6;
const NECK_Y = -20.8;        // top of torso (feet at 0, head top at -30)
const HIP_Y = -12;
const THIGH = 6.2;
const SHIN = 6.0;
const UPPER_ARM = 4.8;
const FOREARM = 4.6;
const BLEND_MS = 90;         // pose cross-fade when the state changes
const LAND_MS = 140;         // little squash after landing
const WAVE_MS = 1000;

// Hand-drawn wobble for the head outline: fixed jitter so it doesn't shimmer.
const HEAD_PTS = (() => {
  const pts = [];
  const n = 16;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = HEAD_R + Math.sin(i * 2.7) * 0.28 + Math.cos(i * 1.3) * 0.18;
    pts.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
  }
  return pts;
})();

// Pose fields: lean (torso tilt), bob (vertical body offset, + = down),
// legs: hipF/kneeF (front leg), hipB/kneeB (back leg),
// arms: shF/elF (front arm), shB/elB (back arm).
// Knees bend backward (shin angle = hip - knee); elbows bend forward (forearm = shoulder + elbow).
const POSES = {
  idle(t) {
    const breathe = Math.sin(t * 2.4);
    return {
      lean: 0, bob: breathe * 0.45 + 0.2,
      hipF: 0.13, kneeF: 0.05, hipB: -0.13, kneeB: 0.05,
      shF: 0.16 + breathe * 0.04, elF: 0.18, shB: -0.16 - breathe * 0.04, elB: 0.18,
    };
  },
  walk(t) {
    const p = t * 13;
    const s = Math.sin(p);
    const c = Math.cos(p);
    return {
      lean: 0.08, bob: Math.abs(c) * -0.9 + 0.9,
      hipF: 0.5 * s, kneeF: 0.75 * Math.max(0, c),
      hipB: -0.5 * s, kneeB: 0.75 * Math.max(0, -c),
      shF: -0.45 * s, elF: 0.35, shB: 0.45 * s, elB: 0.35,
    };
  },
  jump(t) {
    const w = Math.sin(t * 10) * 0.08;
    return {
      lean: 0.05, bob: 0,
      hipF: 0.85, kneeF: 1.35, hipB: -0.1, kneeB: 0.75,
      shF: 2.15 + w, elF: 0.35, shB: -2.15 - w, elB: -0.35,
    };
  },
  fall(t) {
    const f = Math.sin(t * 13);
    return {
      lean: -0.04, bob: 0,
      hipF: 0.3, kneeF: 0.35, hipB: -0.18, kneeB: 0.15,
      shF: 1.85 + f * 0.25, elF: 0.4, shB: -1.85 + f * 0.25, elB: -0.4,
    };
  },
  // Facing points at the wall (Player sets facing = wallDir), so the front hand
  // reaches forward to the wall at about x = +6.
  wallslide(t) {
    const j = Math.sin(t * 22) * 0.05;
    return {
      lean: -0.22, bob: 0,
      hipF: 1.0, kneeF: 1.45, hipB: -0.05, kneeB: 0.25,
      shF: 2.25 + j, elF: -0.85, shB: 1.1, elB: 0.6,
    };
  },
};

const KEYS = ['lean', 'bob', 'hipF', 'kneeF', 'hipB', 'kneeB', 'shF', 'elF', 'shB', 'elB'];

function lerpPose(a, b, k) {
  const out = {};
  for (const key of KEYS) out[key] = a[key] + (b[key] - a[key]) * k;
  return out;
}

// Point at distance len from (x, y) along angle a (0 = down, + = forward).
function limb(x, y, a, len) {
  return { x: x + Math.sin(a) * len, y: y + Math.cos(a) * len };
}

export class StickFigure {
  constructor(scene) {
    this.scene = scene;
    this.container = scene.add.container(0, 0).setDepth(500);
    this.g = scene.add.graphics();
    this.container.add(this.g);
    this.state = 'idle';
    this.facing = 1;
    this.t = 0;
    this.stateT = 0;              // ms since the current state began
    this.blendFrom = null;        // pose snapshot to cross-fade from
    this.blendT = BLEND_MS;
    this.pose = POSES.idle(0);
    this.landT = LAND_MS;         // ms since last landing
    this.waveT = WAVE_MS;         // ms since a wave began (>= WAVE_MS = not waving)
    this.forceWalk = false;       // used by enterDoor()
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
    if (!POSES[state] || state === this.state) return this;
    const prev = this.state;
    this.blendFrom = { ...this.pose };
    this.blendT = 0;
    this.state = state;
    this.stateT = 0;
    if ((prev === 'fall' || prev === 'wallslide') && (state === 'idle' || state === 'walk')) this.landT = 0;
    return this;
  }

  /** Waves the front arm for about a second. Returns a Promise when done. */
  wave() {
    this.waveT = 0;
    return new Promise((r) => this.scene.time.delayedCall(WAVE_MS, r));
  }

  /** Walks into a door (steps "into" the screen: shrinks a bit and fades). Returns a Promise. */
  enterDoor() {
    this.forceWalk = true;
    const g = this.g;
    return new Promise((r) => {
      this.scene.tweens.add({ targets: g, scaleX: 0.8, scaleY: 0.8, y: -3, duration: 650, ease: 'Sine.easeIn' });
      this.scene.tweens.add({
        targets: this.container,
        alpha: 0,
        delay: 150,
        duration: 500,
        onComplete: () => {
          this.forceWalk = false;
          g.setScale(1).setY(0);
          r();
        },
      });
    });
  }

  setVisible(v) { this.container.setVisible(v); return this; }
  setAlpha(a) { this.container.setAlpha(a); return this; }

  tick(time, delta) {
    const dt = Math.min(delta, 50);
    this.t += dt;
    this.stateT += dt;
    this.blendT += dt;
    this.landT += dt;
    this.waveT += dt;
    if (this.container.visible) this.draw();
  }

  computePose() {
    const t = this.t / 1000;
    const state = this.forceWalk ? 'walk' : this.state;
    let pose = POSES[state](t);
    if (this.blendFrom && this.blendT < BLEND_MS) {
      const k = this.blendT / BLEND_MS;
      pose = lerpPose(this.blendFrom, pose, k * k * (3 - 2 * k));
    }
    // Landing squash: knees bend and body dips, then springs back.
    if (this.landT < LAND_MS) {
      const s = Math.sin((this.landT / LAND_MS) * Math.PI);
      pose.bob += s * 2.2;
      pose.kneeF += s * 0.7; pose.hipF += s * 0.35;
      pose.kneeB += s * 0.7; pose.hipB += s * 0.35;
    }
    // Wave overrides the front arm (keeps whatever the legs are doing).
    if (this.waveT < WAVE_MS) {
      const k = Math.min(1, this.waveT / 120, (WAVE_MS - this.waveT) / 150);
      const target = { shF: 2.25, elF: 0.4 + Math.sin(this.waveT / 1000 * 15) * 0.4 };
      pose.shF += (target.shF - pose.shF) * k;
      pose.elF += (target.elF - pose.elF) * k;
    }
    return pose;
  }

  draw() {
    const g = this.g;
    const p = (this.pose = this.computePose());
    g.clear();
    g.lineStyle(LINE, HEX.text, 1);
    g.fillStyle(HEX.text, 1);

    const hip = { x: 0, y: HIP_Y + p.bob * 0.6 };
    const neck = limb(hip.x, hip.y, Math.PI - p.lean, HIP_Y - NECK_Y);
    neck.y += p.bob * 0.4;
    const shoulder = { x: neck.x + (hip.x - neck.x) * 0.22, y: neck.y + (hip.y - neck.y) * 0.22 };
    const headC = limb(neck.x, neck.y, Math.PI - p.lean * 1.2, HEAD_R + 0.4);

    const seg = (a, b) => g.lineBetween(a.x, a.y, b.x, b.y);
    const joint = (pt) => g.fillCircle(pt.x, pt.y, LINE / 2);
    const drawLimb = (root, a1, len1, a2, len2) => {
      const mid = limb(root.x, root.y, a1, len1);
      const end = limb(mid.x, mid.y, a2, len2);
      seg(root, mid); seg(mid, end);
      joint(mid); joint(end);
      return end;
    };

    // Back limbs first so the front ones sit on top.
    drawLimb(hip, p.hipB, THIGH, p.hipB - p.kneeB, SHIN);
    drawLimb(shoulder, p.shB, UPPER_ARM, p.shB + p.elB, FOREARM);

    // Torso.
    seg(hip, neck);
    joint(hip); joint(neck);

    drawLimb(hip, p.hipF, THIGH, p.hipF - p.kneeF, SHIN);
    drawLimb(shoulder, p.shF, UPPER_ARM, p.shF + p.elF, FOREARM);

    // Head: cream fill, wobbly hand-drawn outline, one eye to show facing.
    g.fillStyle(HEX.cream, 1);
    g.beginPath();
    g.moveTo(headC.x + HEAD_PTS[0].x, headC.y + HEAD_PTS[0].y);
    for (let i = 1; i < HEAD_PTS.length; i++) g.lineTo(headC.x + HEAD_PTS[i].x, headC.y + HEAD_PTS[i].y);
    g.closePath();
    g.fillPath();
    g.strokePath();
    const blink = (this.t % 3600) < 110;
    g.fillStyle(HEX.text, 1);
    if (blink) g.fillRect(headC.x + 1.2, headC.y - 0.9, 2.2, 0.8);
    else g.fillCircle(headC.x + 2, headC.y - 0.6, 0.95);
  }

  destroy() {
    this.scene.events.off('update', this.tick, this);
    this.container.destroy();
  }
}

export default StickFigure;
