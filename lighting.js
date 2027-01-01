// Game minutes drive both twilight and the 24-hour dial. The map blends
// continuously while the interface uses the closest high-contrast palette.
const stops = [
  [0, 2],
  [285, 2],
  [320, 1],
  [390, 0],
  [1005, 0],
  [1095, 1],
  [1170, 2],
  [1440, 2],
];
const themes = ["day", "evening", "night"];
export function daylight(time, mode = "auto") {
  const minute = time % 1440;
  let level = themes.indexOf(mode);
  if (level < 0) {
    const i = stops.findIndex(([t]) => t > minute);
    const [a, x] = stops[i - 1],
      [b, y] = stops[i];
    const t = (minute - a) / (b - a);
    level = x + (y - x) * t * t * (3 - 2 * t);
  }
  const night = Math.max(0, level - 1),
    warm = 1 - Math.abs(level - 1);
  return {
    theme: themes[Math.round(level)],
    night,
    warm,
    lamps: Math.min(1, Math.max(0, (level - 0.66) * 1.3)),
    minute,
  };
}
export function blend(a, b, t) {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const x = parseInt(a.slice(1), 16),
    y = parseInt(b.slice(1), 16);
  const channel = (shift) =>
    Math.round(((x >> shift) & 255) * (1 - t) + ((y >> shift) & 255) * t);
  return `rgb(${channel(16)},${channel(8)},${channel(0)})`;
}
