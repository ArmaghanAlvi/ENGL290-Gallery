// Screen, grid and physics constants. Shared and frozen after T0.
export const TILE = 30;
export const COLS = 32;
export const ROWS = 18;
export const WIDTH = TILE * COLS; // 960
export const HEIGHT = TILE * ROWS; // 540

// Order of rooms is defined in src/rooms/index.js. These ids must match.
export const ROOM_IDS = [
  'entrance', 'games', 'twine', 'ai', 'marathon', 'classmates', 'mith', 'responses', 'making',
];

export const PHYS = {
  gravity: 1500,
  walkSpeed: 230,
  groundAccel: 3000,
  groundDecel: 3600,
  airAccel: 2000,
  airDecel: 1100,
  // Ice: slow to get going, slow to stop, slower still to turn around.
  iceSpeed: 270,
  iceAccel: 420,
  iceTurnAccel: 380,
  iceDecel: 150,
  jumpVelocity: 560, // about 3.5 tiles high
  doubleJumpFactor: 0.707, // half the height of the first jump
  maxFall: 650,
  wallSlideMaxFall: 80,
  wallJumpX: 260,
  wallJumpYFactor: 0.92,
  wallJumpLockMs: 160,
  coyoteMs: 100,
  bufferMs: 100,
};

export const PLAYER = {
  bodyWidth: 12,
  bodyHeight: 28,
  height: 30,
};
