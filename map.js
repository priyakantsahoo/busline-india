import { blend } from "./lighting";
import { leg, styles } from "./terrain";
import {
  offDuty,
  stopActivity,
  available,
  openCities,
  cities,
  region,
  state,
  busPoint,
  blockIndex,
  crewProgress,
  responsePoint,
  nextColor,
  models,
  isElectric,
  bodyType,
  nextRide,
} from "./engine";
const canvas = document.querySelector("canvas"),
  g = canvas.getContext("2d");
let w,
  h,
  z,
  x,
  y,
  target,
  hits = [],
  hover,
  follow,
  drawing;
export const mobile = () =>
  matchMedia("(max-width: 760px), (max-width: 1000px) and (max-height: 540px)")
    .matches;
const panel = document.querySelector("aside");
const visibleHeight = () => h - panel.offsetHeight;
const center = () =>
  mobile() ? [w * 0.5, (visibleHeight() + 36) / 2] : [w * 0.5 + 148, h * 0.5];
const coord = ({ x: a, y: b }) => [x + a * z, y + b * z];
function resize() {
  const previousWidth = w,
    previousHeight = h;
  let d = devicePixelRatio;
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  canvas.width = w * d;
  canvas.height = h * d;
  g.scale(d, d);
  if (previousWidth && mobile()) {
    // Keep the same map area in view as the phone rotates or browser bars resize.
    target = [x + (w - previousWidth) / 2, y + (h - previousHeight) / 2, z];
  } else fit();
  [x, y, z] = target;
}
export function focusHub() {
  if (
    state.expansion &&
    (!mobile() || region.id !== "east" || openCities().length > 6)
  )
    return fit();
  if (!mobile()) {
    if (region.id !== "east") return fit();
    follow = null;
    target = [w * 0.604, h * 0.6, Math.min(w / 574, h / 445)];
    return;
  }
  follow = null;
  const [X, Y] = center();
  const distances = cities
    .map((c) => Math.hypot(c.x, c.y))
    .sort((a, b) => a - b);
  target = [
    X,
    Y,
    Math.min(5, (Math.min(w, visibleHeight() - 36) * 0.5) / distances[6]),
  ];
}
export function fit(stops) {
  follow = null;
  let [X, Y] = center();
  if ((mobile() || state.expansion) && !stops)
    stops = openCities().map((c) => c.id);
  if (!stops) {
    const xs = cities.map((c) => c.x),
      ys = cities.map((c) => c.y);
    const left = Math.min(...xs),
      right = Math.max(...xs),
      top = Math.min(...ys),
      bottom = Math.max(...ys);
    const k = Math.min((w - 174) / (right - left), (h - 144) / (bottom - top));
    target = [
      w * 0.5 - (k * (left + right)) / 2,
      h * 0.49 - (k * (top + bottom)) / 2,
      k,
    ];
    return;
  }
  let list = stops.map((i) => cities[i]),
    xs = list.map((c) => c.x),
    ys = list.map((c) => c.y);
  let a = Math.min(...xs),
    b = Math.max(...xs),
    c = Math.min(...ys),
    d = Math.max(...ys);
  let k = Math.min(
    list.length === 1 ? Math.max(6, z) : 4,
    (mobile() ? w - 120 : Math.max(230, w - 530)) / (b - a || 1),
    (mobile() ? Math.max(50, visibleHeight() - 100) : h * 0.64) / (d - c || 1),
  );
  target = [X - (k * (a + b)) / 2, Y - (k * (c + d)) / 2, k];
}
export function track(bus) {
  follow = bus;
}
function zoom(f, a = center()[0], b = center()[1]) {
  follow = null;
  let k = Math.max(0.15, Math.min(12, z * f));
  target = [a + ((x - a) * k) / z, b + ((y - b) * k) / z, k];
}
function path(points, fill, stroke, width = 1) {
  g.beginPath();
  for (let p of points) g.lineTo(...p);
  paint(fill, stroke, width);
}
function paint(fill, stroke, width) {
  if (fill) {
    g.fillStyle = fill;
    g.fill();
  }
  if (stroke) {
    g.strokeStyle = stroke;
    g.lineWidth = width;
    g.stroke();
  }
}
function box(a, b, l, m, r, ...p) {
  g.beginPath();
  g.roundRect(a, b, l, m, r);
  paint(...p);
}
function circle(a, b, r, ...p) {
  g.beginPath();
  g.arc(a, b, r, 0, Math.PI * 2);
  paint(...p);
}
const ink = "#19243a";
let land, sky, paper, textInk, dim, dot, waterInk;
const terrainFill = {};
const nightTerrain = {
  river: "#204663",
  lake: "#205471",
  forest: "#18413e",
  valley: "#273d3b",
  mountain: "#35394e",
  desert: "#46394a",
};
function setLight(light) {
  sky = light;
  dim = sky.night > 0.49;
  textInk = dim ? "#edf5ff" : sky.warm > 0.4 ? "#442b3b" : ink;
  paper = dim ? "#132039" : sky.warm > 0.4 ? "#ffdfbc" : "#f8f6ee";
  const tint = (day, dusk, night) =>
    sky.night > 0 ? blend(dusk, night, sky.night) : blend(day, dusk, sky.warm);
  land = tint("#f8f6ee", "#ffdfbc", "#101d32");
  dot = tint("#deddd4", "#e5b18c", "#30445d");
  waterInk = tint("#b6e1ef", "#9ccdd9", "#2a6384");
  for (const [key, style] of Object.entries(styles)) {
    terrainFill[key] = tint(
      style[1],
      {
        river: "#7db4c9",
        lake: "#83becd",
        mountain: "#d5ad9f",
        forest: "#afc69d",
        desert: "#f3bf79",
        valley: "#d4ce92",
      }[key],
      nightTerrain[key],
    );
  }
}
function townLight(id, a, b, r) {
  if (
    sky.lamps === 0 ||
    state.towns[id].outage ||
    state.towns[id].closed ||
    a < -70 ||
    a > w + 70 ||
    b < -70 ||
    b > h + 70
  )
    return;
  const scale = cities[id].size,
    spread = r + scale * 10;
  g.save();
  g.globalAlpha = sky.lamps;
  const halo = g.createRadialGradient(a, b, r * 0.6, a, b, spread + 10);
  halo.addColorStop(0, "#ffb84246");
  halo.addColorStop(1, "#ffb84200");
  circle(a, b, spread + 10, halo);
  // Stable points tied to the town, so panning never makes lights flicker.
  if (z > 1.15)
    for (let i = 0; i < scale * 5; i++) {
      const angle = id * 13 + i * 2.4,
        d = r + 8 + ((i * 11 + id * 5) % (scale * 9));
      circle(
        a + Math.cos(angle) * d,
        b + Math.sin(angle) * d,
        i % 3 === 0 ? 1.25 : 0.85,
        i % 2 ? "#ffca71ac" : "#ffecbfa8",
      );
    }
  g.restore();
}
function beams(bus) {
  if (!sky.lamps || offDuty(bus) || bus.work || bus.powerWait || bus.r < 0)
    return;
  const [a, b, angle] = vehicle(bus);
  if (a < -95 || a > w + 95 || b < -95 || b > h + 95) return;
  g.save();
  g.translate(a, b);
  g.rotate(angle);
  const near = [12, 15, 16, 16, 15][bodyType(bus.m)],
    far = near + (bus.delay || bus.stuck ? 24 : Math.min(66, 38 + z * 6));
  g.globalAlpha = sky.lamps;
  const light = g.createLinearGradient(near, 0, far, 0);
  light.addColorStop(0, "#fffbdada");
  light.addColorStop(0.34, "#ffe49c75");
  light.addColorStop(1, "#ffdc8100");
  for (const sign of [-1, 1]) {
    const y = sign * 4;
    path(
      [
        [near, y - 1.8],
        [far, y - 11 + sign * 4],
        [far, y + 11 + sign * 4],
        [near, y + 1.8],
      ],
      light,
    );
  }
  g.restore();
}
function label(str, a, b, size, color, weight = 800, outline = false) {
  g.font = weight + " " + size + "px Nunito, sans-serif";
  g.textBaseline = "middle";
  if (outline) {
    g.strokeStyle = paper;
    g.lineWidth = 4;
    g.strokeText(str, a, b);
  }
  g.fillStyle = color;
  g.fillText(str, a, b);
}
const glyphs = Object.fromEntries(
  Object.entries(styles).map(([key, s]) => [key, new Path2D(s[3])]),
);
function symbol(kind, a, b, scale) {
  g.save();
  g.translate(a, b);
  g.scale(scale, scale);
  g.translate(-12, -12);
  g.strokeStyle = styles[kind][2];
  g.lineWidth = 2;
  g.stroke(glyphs[kind]);
  g.restore();
}
function terrain() {
  g.fillStyle = land;
  g.fillRect(0, 0, w, h);
  let step = z * 16;
  while (step < 19) step *= 2;
  if (sky.warm > 0) {
    const dawn = sky.minute < 720;
    const glow = g.createLinearGradient(dawn ? w : 0, h, dawn ? 0 : w, 0);
    glow.addColorStop(0, "#ffac539e");
    glow.addColorStop(0.56, "#ff94732a");
    glow.addColorStop(1, "#ad89c16e");
    g.globalAlpha = sky.warm;
    g.fillStyle = glow;
    g.fillRect(0, 0, w, h);
    g.globalAlpha = 1;
  }
  g.fillStyle = dot;
  for (let i = x % step; i < w; i += step)
    for (let j = y % step; j < h; j += step) g.fillRect(i, j, 1.5, 1.5);
  const captions = [];
  for (const water of [false, true]) {
    for (const { points, r, kind, name } of region.features) {
      if (water !== (kind === "river" || kind === "lake")) continue;
      const pts = points.map(coord),
        radius = Math.max(water ? 1.65 : 5, r * z);
      path(pts, null, terrainFill[kind], radius * 2);
      if (kind === "lake" || kind === "river") {
        path(pts, null, waterInk, radius * 1.35);
      }
      if (!water) {
        g.save();
        g.globalAlpha = 0.52;
        for (let j = 1; j < pts.length; j++) {
          const [a, b] = pts[j - 1],
            [c, d] = pts[j];
          const count = Math.max(1, Math.round(Math.hypot(c - a, d - b) / 32));
          for (let i = 0; i < count; i++) {
            const t = (i + 0.5) / count;
            const u = a + (c - a) * t,
              v = b + (d - b) * t;
            if (u < -20 || v < -20 || u > w + 20 || v > h + 20) continue;
            const size = Math.min(0.85, radius / 13);
            symbol(kind, u, v, size);
            if (radius > 28) {
              const angle = Math.atan2(d - b, c - a);
              for (const sign of [-1, 1]) {
                const off = sign * Math.min(42, radius * 0.58);
                symbol(
                  kind,
                  u + 8 - Math.sin(angle) * off,
                  v + Math.cos(angle) * off,
                  0.62,
                );
              }
            }
          }
        }
        g.restore();
      }
      const k = Math.floor(pts.length / 2),
        [a, b] = pts[k - 1],
        [c, d] = pts[k];
      captions.push({
        a: (a + c) / 2,
        b: (b + d) / 2 - radius - 9,
        name,
        kind,
      });
    }
  }
  return captions;
}
function captionsOnMap(captions, used) {
  g.textAlign = "center";
  for (const { a, b, name, kind } of captions) {
    g.font = "800 11px Nunito, sans-serif";
    const l = g.measureText(name).width / 2 + 4;
    for (const Y of [b, b + 28, b - 18]) {
      if (
        a - l < 0 ||
        a + l > w ||
        Y < 10 ||
        Y > h - 12 ||
        used.some(
          ([x, y, u, v]) => a + l > x && a - l < u && Y + 9 > y && Y - 9 < v,
        )
      )
        continue;
      label(name, a, Y, 11, dim ? "#adc7db" : styles[kind][2], 800, true);
      used.push([a - l, Y - 8, a + l, Y + 8]);
      break;
    }
  }
}
function crossing(p, color, used) {
  const [a, b] = coord(p);
  if (a < 0 || b < 0 || a > w || b > h) return;
  const bridge = p.kind === "river" || p.kind === "lake";
  if (bridge || p.kind === "mountain") {
    g.save();
    g.translate(a, b);
    g.rotate(p.angle);
    box(-12, -7, 24, 14, 3, bridge ? "white" : ink, ink, 1.5);
    box(-12, -4, 24, 8, 1, color);
    for (const i of [-9, 9])
      path(
        [
          [i, -8],
          [i, 8],
        ],
        null,
        bridge ? ink : "white",
        2,
      );
    g.restore();
  }
  if (z < 0.65) return;
  for (const [dx, dy] of [
    [-30, 0],
    [30, 0],
    [0, -30],
    [0, 30],
  ]) {
    const X = a + dx,
      Y = b + dy;
    if (
      X < 12 ||
      X > w - 12 ||
      Y < 12 ||
      Y > h - 12 ||
      cities.some((city) => {
        if (!available(city.id)) return false;
        const [u, v] = coord(city);
        return Math.hypot(u - X, v - Y) < 31;
      })
    )
      continue;
    if (
      used.some(
        ([x, y, u, v]) => X + 14 > x && X - 14 < u && Y + 14 > y && Y - 14 < v,
      )
    )
      continue;
    path(
      [
        [a + dx * 0.25, b + dy * 0.25],
        [X, Y],
      ],
      null,
      styles[p.kind][2],
      1.5,
    );
    circle(X, Y, 12, "white", styles[p.kind][2], 1.5);
    symbol(p.kind, X, Y, 0.8);
    used.push([X - 14, Y - 14, X + 14, Y + 14]);
    break;
  }
}
function segment(a, b) {
  return leg(region, a, b).points.map(coord);
}
// The cab points along the track. Keep the load gauge outside the livery.
function mapBus(bus) {
  const type = bodyType(bus.m),
    color = state.routes[bus.r].color;
  const half = [12, 15, 16, 16, 15][type],
    height = type === 3 ? 9 : 7;
  box(
    -half,
    -height,
    2 * half,
    2 * height,
    type === 2 ? 7 : 4,
    "white",
    ink,
    1.5,
  );
  box(
    2 - half,
    2 - height,
    2 * half - 4,
    2 * height - 4,
    type === 2 ? 6 : 2,
    color,
  );
  const glass = half - 6;
  box(glass, -height + 2, 4, 2 * height - 4, 2, ink);
  if (type === 0) {
    box(-9, -4, 2, 8, 1, ink);
    for (const y of [-4, 2]) box(-5, y, 8, 2, 1, "white");
  } else if (type === 2) {
    // Swept windscreen and twin rooftop AC fans.
    path(
      [
        [6, -5],
        [11, -3],
        [11, 3],
        [6, 5],
        [8, 0],
      ],
      ink,
    );
    for (const x of [-9, -2]) {
      circle(x, 0, 3, "white");
      circle(x, 0, 1.6, ink);
    }
  } else if (type === 4) {
    box(-11, -4, 17, 8, 2, ink);
    for (const x of [-9, -6, 4]) box(x, -2.5, 1.5, 5, 0.5, "#a5ff72");
  } else {
    const double = type === 3;
    box(2 - half, 2 - height, 2, 2 * height - 4, 1, ink);
    for (const y of double ? [-5, 1] : [-4, 2])
      for (let x = -half + 6; x < glass - 1; x += 6)
        box(x, y, 4, double ? 4 : 2, 0.6, "white");
  }
  if (isElectric(bus.m)) {
    g.save();
    g.translate(half - 8, 0);
    g.scale(0.9, 0.9);
    circle(1, 0, 5.5, ink);
    path(
      [
        [2, -5],
        [-3, 1],
        [0, 1],
        [-1, 5],
        [5, -1],
        [2, -1],
      ],
      "#bdff66",
    );
    g.restore();
  }
  if (sky.lamps && !offDuty(bus) && !bus.work && !bus.powerWait) {
    g.save();
    g.globalAlpha = sky.lamps;
    for (const sign of [-1, 1]) {
      const y = sign * (height - 3);
      circle(half, y, 3.8, "#ffe18f8a");
      circle(half, y, 1.95, "#fffbc6", "#ffce51", 0.9);
      circle(-half, y, 3.3, "#ff403557");
      circle(-half, y, 1.8, "#ff4744", "#ac192a", 0.7);
    }
    g.restore();
  }
  const fill = bus.load.length / models[bus.m][1];
  box(-half + 1, height + 1, half * 2 - 2, 6, 3, "white", ink, 1.2);
  if (fill)
    box(
      -half + 2.5,
      height + 2.5,
      (2 * half - 5) * fill,
      3,
      1.5,
      fill >= 0.9 ? "#ee5231" : "#009775",
    );
}

function vehicle(bus) {
  const p = busPoint(bus);
  return [...coord(p), p.angle + (!bus.rescue && bus.dir < 0 ? Math.PI : 0)];
}
const reducedFlash = matchMedia("(prefers-reduced-motion: reduce)");
const rescuePaint = {
  Ambulance: "#df3046",
  "Fire truck": "#d72e20",
  "Repair van": "#ea8900",
  "Charging van": "#067da7",
};
function drawCrew(c, kind, id) {
  if (!c) return;
  const [u, v] = coord(c),
    t = crewProgress(c),
    color = rescuePaint[c.kind],
    fire = c.kind === "Fire truck";
  const returning = c.homeAt != null,
    arrived = !returning && t === 1;
  const point = responsePoint(c, t),
    [X, Y] = coord(point);
  const dx = Math.cos(point.angle),
    offset = arrived ? 36 : 0;
  const x = X - Math.sin(point.angle) * offset,
    y = Y + dx * offset;
  g.save();
  if (!returning && fire) {
    g.save();
    g.translate(u, v);
    g.rotate(c.angle);
    box(-5, -17, 10, 34, 2, "white", ink, 1.6);
    for (let k = -16; k <= 9; k += 8)
      path(
        [
          [-4, k],
          [4, k + 3],
          [4, k + 7],
          [-4, k + 4],
        ],
        color,
      );
    g.restore();
  }
  g.translate(x, y);
  if (dx < 0 !== returning) g.scale(-1, 1);
  // Compact side profile with a separate cab and roof beacon.
  const body = fire ? color : "white";
  box(-17, -9, 24, 18, 4, body, ink, 1.8);
  box(5, -6, 12, 15, 3, color, ink, 1.8);
  box(8, -4, 7, 6, 1, "#d7f6ff");
  for (const wheel of [-10, 11]) {
    circle(wheel, 9, 4, ink);
    circle(wheel, 9, 1.6, "white");
  }
  if (fire) {
    for (const y of [-5, 3])
      path(
        [
          [-14, y],
          [2, y],
        ],
        null,
        "white",
        1.7,
      );
    for (let k = -13; k <= 2; k += 5)
      path(
        [
          [k, -5],
          [k, 3],
        ],
        null,
        "white",
        1.4,
      );
  } else if (c.kind === "Ambulance") {
    box(-12, -2, 13, 4, 1, color);
    box(-7.5, -6.5, 4, 13, 1, color);
  } else if (c.kind === "Charging van") {
    path(
      [
        [-7, -7],
        [0, -7],
        [-5, -1],
        [0, -1],
        [-10, 7],
        [-7, 1],
        [-12, 1],
      ],
      color,
    );
  } else {
    path(
      [
        [-11, 5],
        [-2, -4],
      ],
      null,
      ink,
      3.5,
    );
    circle(-11, 5, 2.5, ink);
    circle(-2, -4, 4, ink);
    path(
      [
        [-3, -8],
        [2, -8],
        [2, -3],
        [-2, -4],
      ],
      "white",
    );
  }
  const lit = !reducedFlash.matches && performance.now() % 680 < 320;
  const light =
    fire || c.kind === "Ambulance"
      ? "#ff2347"
      : c.kind === "Charging van"
        ? "#008dff"
        : "#ffab00";
  if (lit) {
    circle(8, -11, 11, light + "38");
    for (let i = -1; i <= 1; i++)
      path(
        [
          [8 + i * 6, -18 + Math.abs(i) * 2],
          [8 + i * 9, -22 + Math.abs(i) * 3],
        ],
        null,
        light,
        2,
      );
  }
  box(4, -14, 8, 7, 2, light, ink, 1.4);
  if (lit) circle(8, -11, 2.3, "white");
  g.restore();
  hits.push({ kind, id, a: x, b: y, r: 17 });
}
function line(s, color, draft, weather) {
  if (s.length < 2) return;
  g.beginPath();
  g.moveTo(...coord(cities[s[0]]));
  s.slice(1).forEach((id, i) => {
    let [p, q, r] = segment(s[i], id);
    g.arcTo(
      ...q,
      ...r,
      Math.min(13, Math.hypot(r[0] - q[0], r[1] - q[1]) * 0.7),
    );
    g.lineTo(...r);
  });
  if (draft) g.setLineDash([9, 7]);
  if (weather?.speed) paint(null, "#e7aa36", 17);
  paint(null, blend("#ffffff", "#435774", sky.night), 12);
  paint(null, color, 8);
  g.setLineDash([]);
}
// Reuse the same 16 px silhouettes in the station menu and on the map.
const facilities = {
  spare: [
    "#08785e",
    "M12.5 2H6A4 4 0 0 0 6 9.5H10A1 1 0 0 1 10 11.5H3.5V14H10A3.5 3.5 0 0 0 10 7H6A1.25 1.25 0 0 1 6 4.5H12.5Z",
  ],
  terminal: [
    "#2263bb",
    "M3 4Q3 2 5 2H11Q13 2 13 4V13H12V14H10V13H6V14H4V13H3ZM5 5V8H11V5ZM5 10V11.5H6.5V10ZM9.5 10V11.5H11V10Z",
  ],
  lounge: [
    "#8145ad",
    "M4 7V4Q4 2 6 2H10Q12 2 12 4V7H10V9H6V7ZM2 7H5V10H11V7H14V13H12V14H10V13H6V14H4V13H2Z",
  ],
  cafe: [
    "#ba4f16",
    "M2 2H3.5V6H4.5V2H6V6H7V2H8.5V7L6.4 9V14H4.1V9L2 7ZM13.5 2V14H11.5V10H10Q10 3 13.5 2",
  ],
  depot: [
    "#43536b",
    "M14 5A4.2 4.2 0 0 1 8.5 10L4 14.5L1.5 12L6 7.5A4.2 4.2 0 0 1 11 2L8 5L11 8Z",
  ],
  charger: ["#008367", "M9 1L2 9H7L6 15L14 6H9Z"],
};
const facilityGlyphs = Object.fromEntries(
  Object.entries(facilities).map(([k, [, d]]) => [k, new Path2D(d)]),
);
export function facilityIcon(key) {
  const [color, d] = facilities[key];
  return `<svg viewBox="0 0 16 16" aria-hidden="true"><rect width="16" height="16" rx="4" fill="${color}"/><path fill="white" fill-rule="evenodd" d="${d}"/></svg>`;
}
function stationBadges(id, a, b, r, used, standby) {
  const town = state.towns[id];
  const keys = Object.keys(facilities).filter(
    (k) => town.assets?.[k] || (!id && (k === "depot" || k === "charger")),
  );
  if (standby.has(id)) keys.push("spare");
  if (!keys.length) return;
  const half = keys.length * 7 + 1,
    gap = r + (town.transfer ? 16 : 11);
  for (const [x, y] of [
    [a, b - gap],
    [a, b + gap],
    [a + gap + half - 7, b],
    [a - gap - half + 7, b],
    [a, b - gap - 20],
    [a, b + gap + 20],
  ]) {
    if (
      x - half < 1 ||
      x + half > w - 1 ||
      y < 11 ||
      y > h - 11 ||
      used.some(
        ([l, t, u, v]) =>
          x + half > l && x - half < u && y + 8 > t && y - 8 < v,
      )
    )
      continue;
    used.push([x - half, y - 8, x + half, y + 8]);
    g.save();
    if (town.closed) g.globalAlpha = 0.55;
    box(x - half, y - 8, 2 * half, 16, 4, "white", "#19243a28");
    g.translate(x - half + 2, y - 6);
    g.scale(0.75, 0.75);
    for (const key of keys) {
      box(
        0,
        0,
        16,
        16,
        4,
        key === "charger" && town.outage ? "#c72c42" : facilities[key][0],
      );
      g.fillStyle = "white";
      g.fill(facilityGlyphs[key], "evenodd");
      if (key === "charger" && town.outage) {
        path(
          [
            [2, 2],
            [14, 14],
          ],
          null,
          ink,
          4,
        );
        path(
          [
            [2, 2],
            [14, 14],
          ],
          null,
          "white",
          2,
        );
      }
      g.translate(14 / 0.75, 0);
    }
    g.restore();
    return;
  }
}

function passengers(id, a, b) {
  const q = state.towns[id].q;
  if (!q.length) return;
  const count = Math.min(q.length, z < 2 ? 3 : 5);
  let width = count * 10 + 10 + String(q.length).length * 7,
    left = a - width / 2;
  box(left, b - 9, width, 18, 6, "#ffffff", "#d9dcd8", 1);
  for (let i = 0; i < count; i++) {
    const p = q[i],
      ride = nextRide(id, p),
      c = ride ? state.routes[ride.r].color : ink,
      x = left + 8 + i * 10;
    switch (cities[p.dest].type) {
      case "T":
        path(
          [
            [x, b - 4.5],
            [x - 4, b + 3.5],
            [x + 4, b + 3.5],
          ],
          c,
        );
        break;
      case "B":
        box(x - 3.5, b - 3.5, 7, 7, 1, c);
        break;
      default:
        circle(x, b, 3.7, c);
    }
  }
  g.textAlign = "left";
  label(String(q.length), left + count * 10 + 5, b + 0.5, 11, ink, 900);
}
const rupees = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
function drawStopActivity() {
  const now = performance.now(),
    placed = [];
  for (const [id, event] of stopActivity) {
    const age = now - event.start;
    if (age >= 2700) {
      stopActivity.delete(id);
      continue;
    }
    const [a, b] = coord(cities[id]);
    if (a < 0 || a > w || b < 0 || b > h) continue;
    const { on, off, fares } = event;
    const lift = reducedMotion.matches ? 0 : 16 * (1 - Math.exp(-age / 650));
    // The hub label changes sides near the right edge of a phone.
    const shift = id === 0 ? (mobile() && a + 165 > w ? 52 : -52) : 0;
    const X = Math.max(55, Math.min(w - 55, a + shift));
    const height = fares > 0 ? 44 : 26;
    const offset = 24 + height / 2 + lift;
    const candidates = [
      id === 0 ? offset : -offset,
      id === 0 ? -offset : offset,
      -offset - 49,
      offset + 49,
    ];
    const dy =
      candidates.find(
        (d) =>
          b + d > height / 2 + 2 &&
          b + d < h - height / 2 - 2 &&
          !hits.some(
            (h) =>
              h.kind === "city" &&
              Math.abs(h.a - X) < 65 &&
              Math.abs(h.b - b - d) < height / 2 + 14,
          ) &&
          !placed.some(
            ([x, y]) => Math.abs(x - X) < 106 && Math.abs(y - b - d) < 47,
          ),
      ) ?? (b < 90 ? offset : -offset);
    const Y = b + dy;
    placed.push([X, Y]);
    g.save();
    g.globalAlpha = Math.min(1, age / 100, (2700 - age) / 600);
    const edge = Y - (Math.sign(dy) * height) / 2;
    path(
      [
        [a, b + Math.sign(dy) * 14],
        [X, edge],
      ],
      null,
      ink,
      1.6,
    );
    g.shadowColor = "#19243a38";
    g.shadowBlur = 6;
    g.shadowOffsetY = 2;
    box(X - 51, Y - height / 2, 102, height, 10, ink, "white", 1.4);
    g.shadowColor = "transparent";
    g.textAlign = "center";
    if (fares > 0)
      label("+₹" + rupees.format(fares), X, Y - 8, 15, "#70efbd", 950);
    label(
      on + " on  ·  " + off + " off",
      X,
      Y + (fares > 0 ? 10 : 1),
      12,
      "white",
      800,
    );
    g.restore();
  }
}
export function render(draft, editing, heat, plan, light) {
  setLight(light);
  drawing = !!draft;
  if (follow?.r === -1) follow = null;
  if (follow) {
    let [a, b] = vehicle(follow),
      [A, B] = center(),
      k = Math.max(z, 3);
    target = [A - ((a - x) * k) / z, B - ((b - y) * k) / z, k];
  }
  x += (target[0] - x) * 0.16;
  y += (target[1] - y) * 0.16;
  z += (target[2] - z) * 0.16;
  g.lineJoin = g.lineCap = "round";
  hits = [];
  const captions = terrain();
  if (heat) {
    for (const city of cities) {
      if (!available(city.id)) continue;
      const n = state.towns[city.id].q.length;
      if (!n) continue;
      const [a, b] = coord(city),
        radius = 30 + Math.min(68, Math.sqrt(n) * 6);
      const glow = g.createRadialGradient(a, b, 0, a, b, radius);
      const hue = n >= 40 ? "#f94130" : n >= 15 ? "#ff9900" : "#12b68c";
      glow.addColorStop(0, hue + "bd");
      glow.addColorStop(1, hue + "00");
      circle(a, b, radius, glow);
    }
  }
  function accessRoad(trip) {
    if (!trip?.access) return;
    const pts = trip.access.map(coord);
    path(pts, null, "white", 8);
    path(pts, null, "#8895a6", 4);
  }
  for (const b of state.buses) {
    accessRoad(b.rescue);
    accessRoad(b.work?.crew);
  }
  for (const c of state.returning) accessRoad(c);
  for (const r of state.routes) accessRoad(r.weather?.crew);
  for (const t of state.towns) accessRoad(t.closed?.crew);
  let color = state.routes[editing]?.color ?? nextColor();
  state.routes.forEach((r, i) => {
    if (i === editing) return;
    line(r.stops, r.color, false, r.weather);
    const k = blockIndex(r);
    if (k >= 0) {
      const pts = segment(r.stops[k], r.stops[k + 1]);
      path(pts, null, "#fff1de", 13);
      path(pts, null, "#b52b2d", 8);
      path(pts, null, "#ffb651", 3);
    }
  });
  if (draft) line(draft, color, true);
  if (sky.lamps) for (const b of state.buses) if (b.r !== editing) beams(b);
  const used = [];
  for (const [index, route] of [
    ...state.routes,
    draft ? { stops: draft, color } : null,
  ].entries()) {
    if (!route || index === editing) continue;
    route.stops.slice(1).forEach((stop, i) => {
      for (const p of leg(region, route.stops[i], stop).phases)
        crossing(p, route.color, used);
    });
  }
  const showPills = z >= 1.2;
  const latest = state.expansion?.latest;
  const fresh = latest && state.time - latest.time < 360 ? latest.id : -1;
  const sparse = state.expansion && openCities().length <= 10;
  let labels = [];
  cities.forEach(({ id, name, size, type, label: side }, i) => {
    if (!available(i)) return;
    let [a, b] = coord(cities[i]),
      r =
        5 +
        size * 1.85 +
        Math.max(-2, (state.towns[i].dev - 30 - size * 8) * 0.09) +
        (state.towns[i].dev >= 85 ? 4 : state.towns[i].dev >= 65 ? 2 : 0);
    const featured =
      state.challenge?.dest === i && state.time < state.challenge.end;
    if (featured) {
      const pulse = reducedMotion ? 0 : 3 * Math.sin(performance.now() / 320);
      circle(a, b, r + 15 + pulse, "#f05b921f", "#cb2868", 2);
      circle(a, b, r + 10, null, "#cb2868", 2);
    }
    if (i === fresh) {
      const pulse = reducedMotion ? 0 : 2 * Math.sin(performance.now() / 300);
      circle(a, b, r + 9 + pulse, "#09a78d24", "#008473", 2);
    }
    let connected =
      i === fresh || featured || state.routes.some((r) => r.stops.includes(i));
    if (!sparse && !connected && z < 1.18 && size === 1 && !draft) return;
    if (!sparse && !connected && z < 0.75 && size === 2 && !draft) return;
    if (
      ["Gopalpur", "Chandipur"].includes(name) &&
      z < 3.4 &&
      !connected &&
      !draft
    )
      return;
    townLight(i, a, b, r);
    used.push([a - r - 3, b - r - 3, a + r + 3, b + r + 3]);
    hits.push({ a, b, id, kind: "city", r: r + 8 });
    const skipped = plan?.get(i) === "",
      nodeInk = skipped ? "#9099a5" : dim ? "#f3f7ff" : ink,
      fill = skipped ? "#dfe3e8" : dim ? "#1b3048" : "white";
    if (plan?.has(i)) {
      const radius = r + (state.towns[i].transfer ? 10 : 6);
      circle(a, b, radius + 1, "white", "white", 4);
      if (skipped) g.setLineDash([3, 4]);
      circle(
        a,
        b,
        radius,
        skipped ? "#eff1f4" : "#bcf6de",
        skipped ? "#99a1ad" : "#008663",
        skipped ? 2 : 3,
      );
      g.setLineDash([]);
    }
    if (hover === id || draft?.includes(i)) circle(a, b, r + 7, null, color, 3);
    if (state.towns[i].transfer)
      circle(a, b, r + 5, dim ? "#16223a" : "white", nodeInk, 2.7);
    if (!i) {
      circle(a, b, r, "#ffca32", nodeInk, 3);
      circle(a, b, 4, ink);
      g.font = "900 14px Nunito, sans-serif";
      const span = Math.ceil(g.measureText(name).width) + 43;
      const offsets = [
        [16, 32],
        [22, 0],
        [-span - 22, 0],
        [17, -34],
        [-span - 17, -34],
        [-span - 17, 34],
        [-span / 2, -44],
        [-span / 2, 44],
        [-span - 24, -52],
        [24, -52],
        [-span - 24, 52],
        [24, 52],
        [-span / 2, -72],
        [-span / 2, 72],
      ];
      for (let offset = 60; offset <= 144; offset += 12) {
        for (const side of [-1, 1])
          for (const shift of [0, -36, 36, -72, 72])
            offsets.push([shift - span / 2, side * offset]);
      }
      const centers = openCities().slice(1).map(coord);
      const [dx, dy] = offsets.reduce(
        (best, [dx, dy]) => {
          if (best[2] === 0) return best;
          const A = a + dx,
            B = b + dy;
          const offscreen = A < 4 || A + span > w - 4 || B < 18 || B + 18 > h;
          let score = offscreen ? 50 : 0;
          for (const [u, v] of centers) {
            if (u < A - 14 || u > A + span + 14) continue;
            if (Math.abs(v - B) < 29) score += 10;
            if (
              showPills &&
              state.towns[0].q.length &&
              Math.abs(v - B - 25) < 21
            )
              score += 2;
          }
          return score < best[2] ? [dx, dy, score] : best;
        },
        [0, 0, Infinity],
      );
      const A = a + dx,
        B = b + dy;
      if (Math.abs(dy) > 44) {
        const end = Math.max(A + 5, Math.min(a, A + span - 5));
        path(
          [
            [a + (end - a) * 0.33, b + dy * 0.33],
            [end, B],
          ],
          null,
          ink,
          1.7,
        );
      }
      used.push([A, B - 15, A + span, B + 15]);
      box(A, B - 15, span, 30, 7, ink, dim ? "#e9be65" : null, 1.5);
      g.textAlign = "left";
      label("★", A + 8, B, 17, "#ffd043");
      label(name, A + 29, B + 1, 14, "white", 900);
      if (showPills) passengers(0, A + span / 2, B + 25);
      if (showPills && state.towns[0].q.length)
        used.push([A + 32, B + 15, A + 114, B + 35]);
      return;
    }
    if (type === "R") circle(a, b, r, fill, nodeInk, 3.3);
    if (type === "B") box(a - r, b - r, r * 2, r * 2, 2.5, fill, nodeInk, 3.3);
    if (type === "T")
      path(
        [
          [a, b - r - 3],
          [a - r - 2, b + r],
          [a + r + 2, b + r],
          [a, b - r - 3],
        ],
        fill,
        nodeInk,
        3.3,
      );
    if (skipped)
      path(
        [
          [a - r * 0.45, b],
          [a + r * 0.45, b],
        ],
        null,
        "#737f8d",
        2.5,
      );
    labels.push({ id, a, b, r, side, size, name, connected });
  });
  labels
    .sort(
      (a, b) =>
        Number(!!plan?.has(b.id)) - Number(!!plan?.has(a.id)) ||
        b.connected - a.connected ||
        b.size - a.size,
    )
    .forEach(({ id, a, b, r, side, size, name, connected }) => {
      let font = size >= 3 ? 16 : size === 2 ? 14 : 13,
        weight = size >= 3 ? 900 : 780;
      g.font = weight + " " + font + "px Nunito, sans-serif";
      g.textAlign = "center";
      let l = g.measureText(name).width / 2 + 2;
      for (let dir of [side, "r", "l", "b", "t"]) {
        let A = a + (dir === "l" ? -1 : dir === "r" ? 1 : 0) * (r + 7 + l),
          B = b + (dir === "b" ? 1 : dir === "t" ? -1 : 0) * (r + 14);
        if (
          used.some(
            ([x, y, u, v]) => A + l > x && A - l < u && B + 9 > y && B - 9 < v,
          )
        )
          continue;
        if (A - l < 1 || A + l > w - 1) continue;
        if (name === "Dhenkanal" && dir !== "t") continue;
        if (name === "Deogarh" && dir === "l") continue;
        if (showPills && state.towns[id].q.length) {
          const offsets = dir === "t" ? [-20, 20] : [20, -20];
          const Y =
            B +
            (offsets.find(
              (d) =>
                !used.some(
                  ([x, y, u, v]) =>
                    A + 39 > x && A - 39 < u && B + d + 9 > y && B + d - 9 < v,
                ),
            ) ?? offsets[0]);
          passengers(id, A, Y);
          used.push([A - 40, Y - 9, A + 40, Y + 9]);
        }
        used.push([A - l, B - 9, A + l, B + 9]);
        g.textAlign = "center";
        label(
          name,
          A,
          B + 1,
          font,
          plan?.has(id)
            ? plan.get(id)
              ? dim
                ? "#76ffcf"
                : "#006c51"
              : dim
                ? "#a5b1c5"
                : "#77818f"
            : id === fresh
              ? dim
                ? "#76ffcf"
                : "#007866"
              : textInk,
          weight,
          true,
        );
        return;
      }
      if (connected && showPills) passengers(id, a, b - r - 16);
    });
  if (showPills) {
    const standby = new Set(
      state.buses
        .filter(
          (b) =>
            b.r === -1 &&
            b.base != null &&
            !b.work &&
            !b.special &&
            !b.booked &&
            !state.towns[b.base].closed,
        )
        .map((b) => b.base),
    );
    for (const hit of hits) {
      if (hit.kind === "city")
        stationBadges(hit.id, hit.a, hit.b, hit.r - 8, used, standby);
    }
  }
  captionsOnMap(captions, used);
  cities.forEach((city, i) => {
    if (!state.towns[i].closed) return;
    const [a, b] = coord(city);
    circle(a, b, 15, "#ba2b3e", "white", 2);
    path(
      [
        [a - 8, b],
        [a + 8, b],
      ],
      null,
      "white",
      4,
    );
  });
  state.buses.forEach((bus, id) => {
    if (bus.r === -1 || bus.r === editing) return;
    let [a, b, angle] = vehicle(bus);
    if (bus.stuck && bus.stuck.town == null) {
      a -= 25 * Math.sin(angle);
      b += 25 * Math.cos(angle);
    } else if (
      !bus.duty &&
      hits.some((h) => h.kind === "city" && Math.hypot(h.a - a, h.b - b) < 18)
    )
      return;
    if (bus.duty && !bus.work && !bus.powerWait) {
      const extra = bus.duty === "extra",
        text = extra ? "EXTRA" : bus.duty === "pickup" ? "PICKUP" : "MOVE";
      const width = extra ? 46 : bus.duty === "pickup" ? 51 : 42;
      box(
        a - width / 2,
        b - 31,
        width,
        16,
        5,
        extra ? "#08785e" : "#19243a",
        "white",
        1,
      );
      g.textAlign = "center";
      label(text, a, b - 23, 10, "white", 900);
    }
    if (bus.rescue) {
      g.textAlign = "center";
      label("SPARE", a, b - 22, 10, textInk, 900, true);
    }
    hits.push({ a, b, id, kind: "bus", r: 16 });
    g.save();
    g.translate(a, b);
    g.rotate(angle);
    mapBus(bus);
    g.restore();
    if (bus.work || bus.powerWait) {
      circle(
        a,
        b - 22,
        10,
        bus.work?.kind.endsWith("charge") ? "#156cc4" : "#a43823",
        "white",
        2,
      );
      g.textAlign = "center";
      label(
        bus.work?.kind.endsWith("charge") ? "⚡" : "!",
        a,
        b - 22,
        13,
        "white",
        900,
      );
    }
  });
  for (const c of state.returning) drawCrew(c, "city", c.base);
  state.towns.forEach((town, i) => drawCrew(town.closed?.crew, "city", i));
  state.routes.forEach((line, i) => drawCrew(line.weather?.crew, "route", i));
  state.buses.forEach((bus, i) => drawCrew(bus.work?.crew, "bus", i));
  if (showPills) drawStopActivity();
  let scale = document.querySelector("#scale"),
    n = z > 3 ? 20 : z < 1 ? 100 : 50;
  scale.style.width = n * z + "px";
  scale.innerText = n + " km";
}
export function setup(click) {
  resize();
  window.onresize = resize;
  document.querySelector("#plus").onclick = () => zoom(1.4);
  document.querySelector("#minus").onclick = () => zoom(0.72);
  document.querySelector("#fit").onclick = () => fit();
  canvas.onwheel = (e) => {
    e.preventDefault();
    zoom(Math.exp(-e.deltaY * 0.0016), e.offsetX, e.offsetY);
  };
  function hit(e) {
    const radius = e.pointerType === "touch" ? 23 : 0;
    const distance = (point) =>
      Math.hypot(e.offsetX - point.a, e.offsetY - point.b);
    return hits
      .filter(
        (point) =>
          (!drawing || point.kind === "city") &&
          distance(point) < Math.max(radius, point.r),
      )
      .sort((a, b) => distance(a) - distance(b))[0];
  }
  const pointers = new Map();
  let origin;
  function gesture() {
    const [a, b = a] = pointers.values();
    return {
      cx: (a.x + b.x) / 2,
      cy: (a.y + b.y) / 2,
      span: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)),
    };
  }
  function begin(moved) {
    origin = { ...gesture(), x, y, z, moved };
  }
  const point = (e) => ({ x: e.offsetX, y: e.offsetY });
  canvas.onpointerdown = (e) => {
    if (e.button !== 0) return;
    canvas.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, point(e));
    begin(pointers.size > 1);
    if (pointers.size > 1) {
      follow = null;
      target = [x, y, z];
    }
  };
  canvas.onpointermove = (e) => {
    if (!pointers.has(e.pointerId)) {
      if (e.pointerType === "mouse") {
        const h = hit(e);
        hover = h?.kind === "city" ? h.id : null;
        canvas.style.cursor = h ? "pointer" : "grab";
      }
      return;
    }
    pointers.set(e.pointerId, point(e));
    const { cx, cy, span } = gesture();
    if (
      !origin.moved &&
      Math.hypot(cx - origin.cx, cy - origin.cy) <
        (e.pointerType === "touch" ? 8 : 4)
    )
      return;
    origin.moved = true;
    hover = follow = null;
    canvas.style.cursor = "grabbing";
    // Keep the same map coordinate under the moving midpoint.
    z =
      pointers.size === 1
        ? origin.z
        : Math.max(0.15, Math.min(12, (origin.z * span) / origin.span));
    x = cx + ((origin.x - origin.cx) * z) / origin.z;
    y = cy + ((origin.y - origin.cy) * z) / origin.z;
    target = [x, y, z];
  };
  function release(e) {
    if (!pointers.delete(e.pointerId)) return;
    if (pointers.size) {
      begin(true);
      return;
    }
    canvas.style.cursor = "grab";
    if (
      e.type === "pointerup" &&
      !origin.moved &&
      Math.hypot(e.offsetX - origin.cx, e.offsetY - origin.cy) < 8
    ) {
      const h = hit(e);
      if (h) click(h.kind, h.id);
    }
  }
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      release;
}
