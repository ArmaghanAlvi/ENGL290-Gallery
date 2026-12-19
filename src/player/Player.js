// Player physics and controller. Shared and frozen after T0.
//
// Walk, jump, half-height double jump, wall slide, wall jump (uses up the double
// jump; another wall jump is allowed off a wall again), coyote time and jump
// buffer, ice friction. The drawing is StickFigure (T6).
//
// Useful for other tickets:
//   player.x, player.y (body center), player.bottom, player.headY
//   player.body (Arcade body), player.sprite (the physics game object)
//   player.freeze() / player.unfreeze() / player.frozen
//   player.state  ('idle' | 'walk' | 'jump' | 'fall' | 'wallslide')
//   player.facing (1 right, -1 left)
//   player.restoreDoubleJump()      (bounce pads)
//   player.setOnIce()               (call every frame the player stands on ice)
//   player.externalForceY           (px/s^2, reset every frame; fans add to it)
//   player.gravityDir               (1 normal, -1 flipped: walks on ceilings)
//   player.setGravityDir(dir)       (flip objects; reset when the player is teleported)
//   player.setVisible(v), player.teleport(x, bottomY), player.figure (StickFigure)
import Phaser from 'phaser';
import { PHYS, PLAYER } from '../config.js';
import { StickFigure } from './StickFigure.js';

const ICE_GRACE_MS = 60;

export class Player {
  /**
   * @param {Phaser.Scene} scene
   * @param {number} x center x in px
   * @param {number} bottomY feet y in px
   * @param {import('../core/input.js').Input} input
   */
  constructor(scene, x, bottomY, input) {
    this.scene = scene;
    this.input = input;
    this.sprite = scene.add.rectangle(x, bottomY - PLAYER.bodyHeight / 2, PLAYER.bodyWidth, PLAYER.bodyHeight, 0x000000, 0);
    scene.physics.add.existing(this.sprite);
    /** @type {Phaser.Physics.Arcade.Body} */
    this.body = this.sprite.body;
    this.body.setCollideWorldBounds(true);
    this.body.setMaxVelocityY(PHYS.maxFall);
    this.figure = new StickFigure(scene);

    this.facing = 1;
    this.state = 'idle';
    this.frozen = false;
    this.modalLock = false; // set by RoomScene while a text box is open
    this.canDoubleJump = true;
    this.lastGroundedAt = -Infinity;
    this.lastJumpPressAt = -Infinity;
    this.lastWallAt = -Infinity;
    this.wallDir = 0;
    this.lockXUntil = 0;
    this.onIce = false;
    this._iceAt = -Infinity;
    this.externalForceY = 0;
    this.gravityDir = 1;
    this.iceMomentum = false; // left the ground from ice: keep sliding through the air
    this.syncFigure();
  }

  get x() { return this.sprite.x; }
  get y() { return this.sprite.y; }
  get bottom() { return this.body.bottom; }
  // Top-most point of the figure (the feet when gravity is flipped).
  get headY() { return this.gravityDir === 1 ? this.body.bottom - PLAYER.height : this.body.top; }
  /** The y the feet are on: bottom normally, top when gravity is flipped. */
  get feetY() { return this.gravityDir === 1 ? this.body.bottom : this.body.top; }
  get onGround() {
    const b = this.body;
    return this.gravityDir === 1 ? (b.blocked.down || b.touching.down) : (b.blocked.up || b.touching.up);
  }

  /** 1 = normal gravity, -1 = flipped (falls up, walks on ceilings). */
  setGravityDir(dir) {
    const d = dir < 0 ? -1 : 1;
    if (d === this.gravityDir) return;
    this.gravityDir = d;
    this.body.setGravityY(d === 1 ? 0 : -2 * PHYS.gravity);
    // Keep a little of the current motion so the flip feels smooth, not a hard stop.
    this.body.setVelocityY(this.body.velocity.y * 0.3);
    this.canDoubleJump = true;
    this.lastGroundedAt = -Infinity;
  }

  freeze() {
    this.frozen = true;
    this.body.setVelocityX(0);
  }

  unfreeze() {
    this.frozen = false;
    this.lastJumpPressAt = -Infinity;
  }

  restoreDoubleJump() { this.canDoubleJump = true; }
  // Physics runs at a fixed 60 steps/s, so on a faster screen some frames have no physics
  // step (and no ice collision callback). Remember the last time ice was touched instead of
  // a one-frame flag, or ice only "works" on every other frame and never slides.
  setOnIce() { this._iceAt = this.scene.time.now; }

  setVisible(v) {
    this.figure.setVisible(v);
    return this;
  }

  teleport(x, bottomY) {
    this.setGravityDir(1);
    this.body.reset(x, bottomY - PLAYER.bodyHeight / 2);
    this.syncFigure();
  }

  update(time, delta) {
    const dt = delta / 1000;
    const body = this.body;
    const input = this.input;
    const grounded = this.onGround;
    this.onIce = this.scene.time.now - this._iceAt <= ICE_GRACE_MS && grounded && this.gravityDir === 1;
    if (grounded) this.iceMomentum = this.onIce;
    const g = this.gravityDir; // +1 normal, -1 flipped

    if (grounded) {
      this.lastGroundedAt = time;
      this.canDoubleJump = true;
    }

    // Horizontal input
    const locked = this.frozen || this.modalLock;
    let dir = 0;
    if (!locked) {
      if (input.isDown('left')) dir -= 1;
      if (input.isDown('right')) dir += 1;
    }
    if (time < this.lockXUntil) dir = 0;

    // Wall contact: in the air, pressing into a wall.
    const touchL = body.blocked.left || body.touching.left;
    const touchR = body.blocked.right || body.touching.right;
    const holdingL = !locked && input.isDown('left');
    const holdingR = !locked && input.isDown('right');
    let wallSliding = false;
    if (!grounded && ((touchL && holdingL) || (touchR && holdingR))) {
      this.wallDir = touchL && holdingL ? -1 : 1;
      this.lastWallAt = time;
      if (body.velocity.y * g > 0) wallSliding = true;
    }

    // Horizontal velocity with acceleration.
    const slippery = (grounded && this.onIce) || (!grounded && this.iceMomentum);
    const target = dir * (slippery ? PHYS.iceSpeed : PHYS.walkSpeed);
    let accel;
    const vx0 = body.velocity.x;
    const turning = dir !== 0 && vx0 !== 0 && Math.sign(vx0) !== dir;
    if (grounded) {
      if (this.onIce) accel = dir === 0 ? PHYS.iceDecel : (turning ? PHYS.iceTurnAccel : PHYS.iceAccel);
      else accel = dir !== 0 ? PHYS.groundAccel : PHYS.groundDecel;
    } else if (this.iceMomentum) {
      // Jumped off ice: the slide carries on through the air.
      accel = dir === 0 ? PHYS.iceDecel : PHYS.airAccel * 0.6;
    } else {
      accel = dir !== 0 ? PHYS.airAccel : PHYS.airDecel;
    }
    if (time >= this.lockXUntil) {
      const vx = body.velocity.x;
      const diff = target - vx;
      const step = accel * dt;
      body.setVelocityX(Math.abs(diff) <= step ? target : vx + Math.sign(diff) * step);
    }
    if (dir !== 0) this.facing = dir;

    // Jumping
    if (!locked && input.pressed('jump')) this.lastJumpPressAt = time;
    const buffered = time - this.lastJumpPressAt <= PHYS.bufferMs;
    if (buffered && !locked) {
      const coyote = time - this.lastGroundedAt <= PHYS.coyoteMs;
      if (grounded || coyote) {
        body.setVelocityY(-g * PHYS.jumpVelocity);
        this.lastGroundedAt = -Infinity;
        this.lastJumpPressAt = -Infinity;
      } else if (time - this.lastWallAt <= PHYS.coyoteMs) {
        // Wall jump: up and away from the wall. Uses up the double jump.
        body.setVelocityY(-g * PHYS.jumpVelocity * PHYS.wallJumpYFactor);
        body.setVelocityX(-this.wallDir * PHYS.wallJumpX);
        this.iceMomentum = false;
        this.facing = -this.wallDir;
        this.lockXUntil = time + PHYS.wallJumpLockMs;
        this.canDoubleJump = false;
        this.lastWallAt = -Infinity;
        this.lastJumpPressAt = -Infinity;
      } else if (this.canDoubleJump && input.pressed('jump')) {
        body.setVelocityY(-g * PHYS.jumpVelocity * PHYS.doubleJumpFactor);
        this.canDoubleJump = false;
        this.lastJumpPressAt = -Infinity;
      }
    }

    // Wall slide: slow fall.
    if (wallSliding && body.velocity.y * g > PHYS.wallSlideMaxFall) {
      body.setVelocityY(g * PHYS.wallSlideMaxFall);
    }

    // External vertical forces (fans).
    if (this.externalForceY) {
      body.setVelocityY(body.velocity.y + this.externalForceY * dt);
      this.externalForceY = 0;
    }

    // Animation state
    if (grounded) this.state = Math.abs(body.velocity.x) > 10 && dir !== 0 ? 'walk' : 'idle';
    else if (wallSliding) this.state = 'wallslide';
    else this.state = body.velocity.y * g < 0 ? 'jump' : 'fall';

    this.syncFigure();
  }

  syncFigure() {
    // Flipped gravity: draw the figure upside down with its feet on the body's top.
    this.figure.setPosition(Math.round(this.sprite.x), Math.round(this.feetY));
    this.figure.container.scaleY = this.gravityDir;
    // While wall sliding, face the wall so T6 can draw a hand on it.
    this.figure.setFacing(this.state === 'wallslide' ? this.wallDir : this.facing);
    this.figure.play(this.state);
  }

  destroy() {
    this.figure.destroy();
    this.sprite.destroy();
  }
}

export default Player;
