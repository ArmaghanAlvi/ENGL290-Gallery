// Ordered list of the 9 rooms (loop order). FROZEN after T0.
// Room 0 is the title screen / entrance / exit. Room 8's right edge loops to room 0.
import room00 from './room00-entrance.js';
import room01 from './room01-games.js';
import room02 from './room02-twine.js';
import room03 from './room03-ai.js';
import room04 from './room04-marathon.js';
import room05 from './room05-classmates.js';
import room06 from './room06-mith.js';
import room07 from './room07-responses.js';
import room08 from './room08-making.js';

export const ROOMS = [
  room00, room01, room02, room03, room04, room05, room06, room07, room08,
];

export default ROOMS;
