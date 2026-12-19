// Read-all-text page. Renders every word of public/content/gallery.yaml as plain,
// accessible HTML. No portfolio text lives here: only small UI labels.
import { loadContent } from '../content/loadContent.js';

const main = document.getElementById('reader');

// Small DOM helper. Text is always set with textContent, never innerHTML.
function el(tag, attrs = {}, ...children) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else node.setAttribute(k, v);
  }
  for (const child of children.flat()) {
    if (child == null || child === false) continue;
    node.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
  return node;
}

// Blank lines in the YAML separate paragraphs.
function paragraphs(text, attrs = {}) {
  return String(text ?? '')
    .trim()
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s*\n\s*/g, ' ').trim())
    .filter(Boolean)
    .map((p) => el('p', { ...attrs, text: p }));
}

function hasContent(room) {
  return Boolean(room.exhibit) || (room.signs || []).length > 0;
}

function roomAnchor(room) {
  return `room-${room.id}`;
}

function roomHeading(room) {
  const label = room.number != null ? `Room ${room.number}: ` : '';
  return el('h2', { id: `${roomAnchor(room)}-heading` },
    label ? el('span', { class: 'room-number', text: label }) : null,
    room.title || room.id);
}

function renderQuote(sign) {
  const sourceLabel = sign.citation || sign.url || '';
  const cite = sign.url
    ? el('cite', {}, el('a', { href: sign.url, target: '_blank', rel: 'noopener' }, sourceLabel))
    : el('cite', { text: sourceLabel });
  const quote = el('blockquote', {},
    ...paragraphs(sign.text),
    sourceLabel ? el('footer', {}, '— ', cite) : null);
  const connection = sign.connection
    ? el('p', { class: 'connection' }, el('span', { class: 'label', text: 'Connection: ' }), String(sign.connection).trim())
    : null;
  return el('li', { class: 'sign sign-quote', id: `sign-${sign.id}` }, quote, connection);
}

function renderNote(sign) {
  const extra = [];
  if (sign.altText) extra.push(...paragraphs(sign.altText));
  if (sign.url) {
    extra.push(el('p', {}, el('a', { href: sign.url, target: '_blank', rel: 'noopener', text: sign.url })));
  }
  return el('li', { class: 'sign sign-note', id: `sign-${sign.id}` },
    el('h4', { text: 'Sign' }),
    ...paragraphs(sign.text),
    ...extra);
}

function renderExhibit(exhibit) {
  return el('section', { class: 'exhibit', 'aria-labelledby': `exhibit-${exhibit.id}` },
    el('h3', { id: `exhibit-${exhibit.id}`, text: exhibit.artTitle ? `Exhibit: ${exhibit.artTitle}` : 'Exhibit' }),
    exhibit.mainPoints ? el('p', { class: 'main-points' },
      el('span', { class: 'label', text: 'Main points: ' }), String(exhibit.mainPoints).trim()) : null,
    ...paragraphs(exhibit.text));
}

function renderRoom(room) {
  const signs = room.signs || [];
  return el('section', { class: 'paper room', id: roomAnchor(room), 'aria-labelledby': `${roomAnchor(room)}-heading` },
    roomHeading(room),
    room.exhibit ? renderExhibit(room.exhibit) : null,
    signs.length ? el('section', { class: 'room-signs', 'aria-labelledby': `${roomAnchor(room)}-signs` },
      el('h3', { id: `${roomAnchor(room)}-signs`, text: 'Signs in this room' }),
      el('ul', { class: 'signs' }, signs.map((s) => (s.kind === 'quote' ? renderQuote(s) : renderNote(s))))) : null,
    el('p', { class: 'back-to-top' }, el('a', { href: '#contents', text: 'Back to contents' })));
}

function render(content) {
  const { meta, rooms } = content;
  const shown = rooms.filter(hasContent);
  if (meta.title) document.title = `${meta.title}: Read All Text`;

  const intro = el('section', { class: 'paper intro' },
    el('h1', { text: meta.title || 'Gallery' }),
    ...paragraphs(meta.welcome, { class: 'welcome' }));

  const tocItems = shown.map((room) => el('li', {},
    el('a', { href: `#${roomAnchor(room)}` },
      room.number != null ? `Room ${room.number}: ` : '',
      room.title || room.id,
      room.exhibit && room.exhibit.artTitle ? ` (${room.exhibit.artTitle})` : '')));
  if (meta.curatorNote) tocItems.push(el('li', {}, el('a', { href: '#curators-note', text: "Curator's Note" })));
  const toc = el('nav', { class: 'paper toc', id: 'contents', 'aria-labelledby': 'contents-heading' },
    el('h2', { id: 'contents-heading', text: 'Contents' }),
    el('ol', {}, tocItems));

  const note = meta.curatorNote
    ? el('section', { class: 'paper curator-note', id: 'curators-note', 'aria-labelledby': 'curators-note-heading' },
      el('h2', { id: 'curators-note-heading', text: "Curator's Note" }),
      ...paragraphs(meta.curatorNote),
      el('p', { class: 'back-to-top' }, el('a', { href: '#contents', text: 'Back to contents' })))
    : null;

  main.replaceChildren(intro, toc, ...shown.map(renderRoom), ...(note ? [note] : []));

  // Respect a #room-xyz link now that the anchors exist.
  if (location.hash) {
    const target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
    if (target) target.scrollIntoView();
  }
}

loadContent()
  .then(render)
  .catch((err) => {
    console.error('[reader]', err);
    main.replaceChildren(el('p', { class: 'error', role: 'alert',
      text: `Sorry, the gallery text could not be loaded (${err.message}). Please refresh the page.` }));
  });
