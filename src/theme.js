// Palette and text helpers. Shared and frozen after T0.
export const COLORS = {
  background: '#C9A45C',
  ground: '#4A2F1B',
  platform: '#7A5230',
  cream: '#F3E9D2',
  text: '#2B1B0E',
  accent: '#E07B2A',
  exit: '#C0392B',
  ice: '#BFE3F0',
};

// Same colors as numbers, for Phaser Graphics.
export const HEX = Object.fromEntries(
  Object.entries(COLORS).map(([k, v]) => [k, parseInt(v.slice(1), 16)]),
);

export const FONT = 'Patrick Hand';

// Create crisp text in the gallery font. `style` is merged over the defaults.
export function makeText(scene, x, y, str, style = {}) {
  const t = scene.add.text(x, y, str, {
    fontFamily: `"${FONT}", sans-serif`,
    fontSize: '22px',
    color: COLORS.text,
    ...style,
  });
  t.setResolution(2);
  return t;
}
