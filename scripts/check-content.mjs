// Content check (T10). Run with `npm run check`.
// Verifies that:
//   - every signId used in a room file exists in public/content/gallery.yaml
//   - every Required quote R1-R12 appears exactly once
//   - every url in the content file is https
//   - there are exactly 8 exhibits
// Also warns (without failing) about signs in the YAML that no room places.
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import yaml from 'js-yaml';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const data = yaml.load(readFileSync(join(root, 'public/content/gallery.yaml'), 'utf8'));
const errors = [];
const warnings = [];

// Index the content file.
const signs = new Map(); // id -> { sign, roomId }
const exhibits = [];
for (const room of data.rooms || []) {
  if (room.exhibit) {
    exhibits.push(room.exhibit.id);
    signs.set(room.exhibit.id, { sign: { ...room.exhibit, kind: 'exhibit' }, roomId: room.id });
  }
  for (const s of room.signs || []) {
    if (signs.has(s.id)) errors.push(`Duplicate sign id "${s.id}".`);
    signs.set(s.id, { sign: s, roomId: room.id });
  }
}

// Sign ids used by room files: object defs and openSign() calls.
const roomDir = join(root, 'src/rooms');
const used = new Map(); // id -> [files]
const files = readdirSync(roomDir, { recursive: true }).filter((f) => String(f).endsWith('.js'));
for (const f of files) {
  const src = readFileSync(join(roomDir, String(f)), 'utf8');
  const re = /(?:signId:\s*|openSign\(\s*)['"]([\w-]+)['"]/g;
  let m;
  while ((m = re.exec(src))) {
    if (!used.has(m[1])) used.set(m[1], []);
    used.get(m[1]).push(String(f));
  }
}
for (const [id, where] of used) {
  if (!signs.has(id)) errors.push(`Sign id "${id}" (used in ${where.join(', ')}) is not in gallery.yaml.`);
}
for (const [id, { roomId }] of signs) {
  if (!used.has(id)) warnings.push(`Sign "${id}" (room "${roomId}") is in gallery.yaml but no room places it.`);
}

// Required quotes R1-R12: exactly once each, and marked required.
const quoteCount = {};
for (const { sign } of signs.values()) {
  if (sign.kind === 'quote' && sign.quoteId) {
    quoteCount[sign.quoteId] = (quoteCount[sign.quoteId] || 0) + 1;
    if (/^R\d+$/.test(sign.quoteId) && sign.required !== true) errors.push(`Quote ${sign.quoteId} ("${sign.id}") should have required: true.`);
  }
}
for (let i = 1; i <= 12; i++) {
  const n = quoteCount[`R${i}`] || 0;
  if (n !== 1) errors.push(`Required quote R${i} appears ${n} times (expected exactly 1).`);
}
// And each required quote must actually be placed in a room.
for (const [id, { sign }] of signs) {
  if (sign.required && !used.has(id)) errors.push(`Required quote ${sign.quoteId} ("${id}") is not placed in any room.`);
}

// Every url anywhere in the content file is https.
(function walk(node, path) {
  if (Array.isArray(node)) node.forEach((v, i) => walk(v, `${path}[${i}]`));
  else if (node && typeof node === 'object') {
    for (const [k, v] of Object.entries(node)) {
      if (k === 'url' && typeof v === 'string' && !v.startsWith('https://')) errors.push(`${path}.${k} is not https: ${v}`);
      walk(v, `${path}.${k}`);
    }
  }
}(data, 'gallery'));
// Links placed directly in room files too.
for (const f of files) {
  const src = readFileSync(join(roomDir, String(f)), 'utf8');
  for (const m of src.matchAll(/url:\s*['"]([^'"]+)['"]/g)) {
    if (!m[1].startsWith('https://')) errors.push(`src/rooms/${f}: link url is not https: ${m[1]}`);
  }
}

if (exhibits.length !== 8) errors.push(`Expected 8 exhibits, found ${exhibits.length}.`);

for (const w of warnings) console.warn(`warning: ${w}`);
if (errors.length) {
  for (const e of errors) console.error(`error: ${e}`);
  console.error(`\nContent check failed with ${errors.length} error(s).`);
  process.exit(1);
}
const quotes = Object.keys(quoteCount).length;
console.log(`Content check passed: ${exhibits.length} exhibits, ${signs.size} signs (${quotes} distinct quotes), ${used.size} sign ids used in rooms.`);
