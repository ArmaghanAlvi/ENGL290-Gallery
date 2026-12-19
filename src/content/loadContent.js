// Fetches and validates the gallery text. Shared by the game and reader page.
// All words the player reads come from public/content/gallery.yaml.
import yaml from 'js-yaml';
import { ROOM_IDS } from '../config.js';

const BASE = import.meta.env.BASE_URL || './';

async function fetchYaml(path) {
  const res = await fetch(`${BASE}${path}`, { cache: 'no-cache' });
  if (!res.ok) throw new Error(`${path}: HTTP ${res.status}`);
  const type = res.headers.get('content-type') || '';
  const body = await res.text();
  // Dev servers can answer a missing file with index.html. Treat that as missing.
  if (type.includes('text/html') || /^\s*<!doctype html/i.test(body)) {
    throw new Error(`${path}: not found`);
  }
  return yaml.load(body);
}

/**
 * Loads content/gallery.yaml, or content/sample-gallery.yaml if that's missing.
 * Returns the parsed YAML plus lookup tables:
 *   content.meta, content.rooms (array),
 *   content.roomById[id], content.signs[signId] (exhibits included, with kind 'exhibit'),
 *   content.source ('gallery' | 'sample'), content.errors (array of strings)
 */
export async function loadContent() {
  let data;
  let source = 'gallery';
  try {
    data = await fetchYaml('content/gallery.yaml');
  } catch (err) {
    console.warn(`[content] Could not load content/gallery.yaml (${err.message}). Using content/sample-gallery.yaml instead.`);
    source = 'sample';
    data = await fetchYaml('content/sample-gallery.yaml');
  }
  const content = indexContent(data || {});
  content.source = source;
  content.errors.forEach((e) => console.error(`[content] ${e}`));
  return content;
}

export function indexContent(data) {
  const errors = [];
  const meta = data.meta || {};
  const rooms = Array.isArray(data.rooms) ? data.rooms : [];
  if (!data.meta) errors.push('Missing "meta" section.');
  if (!rooms.length) errors.push('Missing "rooms" list.');
  for (const key of ['title', 'welcome', 'exitPrompt', 'exitThanks', 'curatorNote']) {
    if (meta[key] == null) errors.push(`meta.${key} is missing.`);
  }

  const roomById = {};
  const signs = {};
  const addSign = (sign, room, where) => {
    if (!sign || !sign.id) {
      errors.push(`A sign in room "${room.id}" (${where}) has no id.`);
      return;
    }
    if (signs[sign.id]) errors.push(`Duplicate sign id "${sign.id}".`);
    signs[sign.id] = { ...sign, roomId: room.id };
  };

  rooms.forEach((room, i) => {
    if (!room.id) {
      errors.push(`Room #${i} has no id.`);
      return;
    }
    if (roomById[room.id]) errors.push(`Duplicate room id "${room.id}".`);
    roomById[room.id] = room;
    if (ROOM_IDS[i] !== room.id) {
      errors.push(`Room #${i} is "${room.id}", expected "${ROOM_IDS[i]}" (rooms must be in loop order).`);
    }
    if (room.exhibit) {
      addSign({ ...room.exhibit, kind: 'exhibit', title: room.title, number: room.number }, room, 'exhibit');
      if (!room.exhibit.text) errors.push(`Exhibit "${room.exhibit.id}" has no text.`);
    }
    (room.signs || []).forEach((s, j) => {
      addSign(s, room, `signs[${j}]`);
      if (s.kind === 'quote' && (!s.text || !s.citation)) {
        errors.push(`Quote sign "${s.id}" needs text and citation.`);
      }
      if (s.url && !/^https:\/\//.test(s.url)) errors.push(`Sign "${s.id}" url should start with https://`);
    });
  });
  ROOM_IDS.forEach((id) => {
    if (!roomById[id]) errors.push(`Room "${id}" is missing.`);
  });

  return { ...data, meta, rooms, roomById, signs, errors };
}
