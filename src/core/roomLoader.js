// Turns a room module's ASCII grid into rectangles for physics and drawing.
// Shared and frozen after T0.
//
// '#' ground (solid), '=' platform (solid), '-' one-way platform (land on it from above),
// '~' ice (solid, slippery), '.' (or anything else) empty.
import { COLS, ROWS, TILE } from '../config.js';

const KINDS = { '#': 'ground', '=': 'platform', '-': 'oneway', '~': 'ice' };

/**
 * @returns {{ runs: Array<{kind:string, col:number, row:number, len:number, x:number, y:number, w:number, h:number}> }}
 */
export function parseTiles(room) {
  const rows = room.tiles || [];
  if (rows.length !== ROWS) {
    console.error(`[room ${room.id}] tiles has ${rows.length} rows, expected ${ROWS}.`);
  }
  const runs = [];
  for (let r = 0; r < ROWS; r++) {
    const line = (rows[r] || '').padEnd(COLS, '.');
    if (line.length !== COLS) {
      console.error(`[room ${room.id}] row ${r} has ${line.length} chars, expected ${COLS}.`);
    }
    let c = 0;
    while (c < COLS) {
      const kind = KINDS[line[c]];
      if (!kind) { c++; continue; }
      let len = 1;
      while (c + len < COLS && KINDS[line[c + len]] === kind) len++;
      runs.push({ kind, col: c, row: r, len, x: c * TILE, y: r * TILE, w: len * TILE, h: TILE });
      c += len;
    }
  }
  return { runs };
}

/** Tile position (column, row the object stands in) to pixel bottom-left. */
export function toPx(x, y) {
  return { x: x * TILE, y: (y + 1) * TILE };
}
