// Which exhibits the visitor has read to the end. Shared and frozen after T0.
// `total` = number of rooms in the YAML that have an exhibit (8 in the real gallery).

const seen = new Set();
let total = 0;
let exhibitIds = [];

export const progress = {
  init(content) {
    exhibitIds = content.rooms.filter((r) => r.exhibit && r.exhibit.id).map((r) => r.exhibit.id);
    total = exhibitIds.length;
  },
  markSeen(exhibitId) {
    seen.add(exhibitId);
  },
  has(exhibitId) {
    return seen.has(exhibitId);
  },
  get seen() {
    return seen.size;
  },
  get total() {
    return total;
  },
  get allSeen() {
    return total > 0 && seen.size >= total;
  },
  seenIds() {
    return [...seen];
  },
  /** Dev helper: mark every exhibit seen. */
  markAllSeen() {
    exhibitIds.forEach((id) => seen.add(id));
  },
  reset() {
    seen.clear();
  },
  toString() {
    return `Exhibits seen: ${seen.size}/${total} [${[...seen].join(', ')}]`;
  },
};

export default progress;
