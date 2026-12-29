import {
  stopActivity,
  cities,
  region,
  state,
  position,
  nextColor,
  models,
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
  drag;
const mobile = () => innerWidth <= 760;
const center = () =>
  mobile() ? [w * 0.5, h * 0.33] : [w * 0.5 + 148, h * 0.5];
const coord = ({ x: a, y: b }) => [x + a * z, y + b * z];
const geo = (a, b) => [x + (a - 85.82) * 104 * z, y + (20.3 - b) * 111 * z];
function resize() {
  let d = devicePixelRatio;
  w = canvas.clientWidth;
  h = canvas.clientHeight;
  canvas.width = w * d;
  canvas.height = h * d;
  g.scale(d, d);
  fit();
  [x, y, z] = target;
}
export function fit(stops) {
  follow = null;
  let [X, Y] = center();
  if (!stops && region.id !== "odisha") {
    const xs = cities.map((c) => c.x),
      ys = cities.map((c) => c.y);
    const left = Math.min(...xs),
      right = Math.max(...xs),
      top = Math.min(...ys),
      bottom = Math.max(...ys);
    let k = mobile()
      ? Math.min(w / 215, h / (bottom - top + 60))
      : Math.min((w - 174) / (right - left), (h - 144) / (bottom - top));
    target = mobile()
      ? [w * 0.52, h * 0.49, k]
      : [
          w * 0.5 - (k * (left + right)) / 2,
          h * 0.49 - (k * (top + bottom)) / 2,
          k,
        ];
    return;
  }
  if (!stops) {
    let k = mobile() ? Math.min(w / 344, h / 460) : Math.min(w / 574, h / 445);
    target = [w * 0.604, h * 0.6, k];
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
    4,
    (mobile() ? w - 120 : Math.max(230, w - 530)) / (b - a || 1),
    (mobile() ? h * 0.45 : h * 0.64) / (d - c || 1),
  );
  target = [X - (k * (a + b)) / 2, Y - (k * (c + d)) / 2, k];
}
export function track(bus) {
  follow = bus;
}
function zoom(f, a = center()[0], b = center()[1]) {
  follow = null;
  let k = Math.max(0.4, Math.min(12, z * f));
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
const ink = "#19243a",
  land = "#f8f6ee";
function label(str, a, b, size, color, weight = 800, outline = false) {
  g.font = weight + " " + size + "px Nunito, sans-serif";
  g.textBaseline = "middle";
  if (outline) {
    g.strokeStyle = land;
    g.lineWidth = 4;
    g.strokeText(str, a, b);
  }
  g.fillStyle = color;
  g.fillText(str, a, b);
}
const borders = [
  [
    [87.43, 21.55],
    [87.32, 21.78],
    [87.15, 21.8],
    [87.22, 22.07],
    [86.91, 22.09],
    [86.78, 22.27],
    [86.45, 22.34],
    [86.24, 22.14],
    [86, 22.08],
    [85.82, 22.01],
    [85.61, 22.1],
    [85.35, 22.04],
    [85.22, 22.26],
    [84.98, 22.49],
    [84.69, 22.42],
    [84.4, 22.53],
    [84.03, 22.34],
    [83.9, 22.15],
    [83.64, 22.04],
    [83.48, 21.75],
    [83.24, 21.62],
    [83.15, 21.37],
    [82.79, 21.35],
    [82.56, 20.84],
    [82.35, 20.68],
    [82.42, 20.31],
    [82.7, 20.12],
    [82.34, 19.84],
    [82.06, 19.88],
    [82.3, 19.45],
    [82.15, 18.91],
    [81.4, 18.1],
    [81.5, 17.8],
    [81.9, 17.95],
    [82.24, 18.2],
    [82.6, 18.28],
    [83, 18.58],
    [83.32, 18.45],
    [83.53, 18.82],
    [83.89, 18.77],
    [84.07, 18.93],
    [84.34, 18.87],
    [84.48, 19.13],
    [84.85, 19.17],
  ],
  [
    [84.03, 22.34],
    [84.17, 22.8],
    [83.96, 23.3],
    [83.2, 24],
  ],
  [
    [86.78, 22.27],
    [86.85, 22.68],
    [86.5, 22.87],
    [86.01, 23.11],
    [86.45, 23.7],
  ],
];
function terrain() {
  g.fillStyle = land;
  g.fillRect(0, 0, w, h);
  let step = z * 16;
  while (step < 19) step *= 2;
  g.fillStyle = "#deddd4";
  for (let i = x % step; i < w; i += step)
    for (let j = y % step; j < h; j += step) g.fillRect(i, j, 1.5, 1.5);
  if (region.id !== "odisha") {
    path(
      region.river.map(([u, v]) => [x + u * z, y + v * z]),
      null,
      "#b8dfec",
      5,
    );
    return;
  }
  for (let river of [
    [
      [82, 21.99],
      [83, 21.83],
      [83.78, 21.67],
      [84, 21.45],
      [83.91, 21.2],
      [83.93, 20.97],
      [84.34, 20.87],
      [84.73, 20.68],
      [85.19, 20.52],
      [85.53, 20.44],
      [85.89, 20.48],
      [86.15, 20.4],
      [86.52, 20.39],
      [86.7, 20.26],
    ],
    [
      [85.89, 20.48],
      [86.32, 20.23],
      [86.45, 20.1],
    ],
    [
      [84.8, 22.48],
      [84.86, 22.17],
      [85.03, 21.91],
      [84.98, 21.45],
      [85.31, 21.09],
      [85.42, 20.83],
      [86.12, 20.78],
      [86.55, 20.67],
      [87, 20.74],
    ],
  ])
    path(
      river.map((p) => geo(...p)),
      null,
      "#c1e3ee",
      3.6,
    );
  path(
    [
      [85.12, 19.67],
      [85.31, 19.77],
      [85.47, 19.9],
      [85.57, 19.88],
      [85.62, 19.76],
      [85.5, 19.7],
      [85.31, 19.64],
      [85.23, 19.55],
    ].map((p) => geo(...p)),
    "#acd9eb",
  );
  g.setLineDash([6, 6]);
  for (let b of borders)
    path(
      b.map((p) => geo(...p)),
      null,
      "#bdbeb5",
      1.6,
    );
  g.setLineDash([]);
  for (let [lon, lat] of [
    [84.4, 22],
    [85.68, 22],
    [86.43, 21.76],
    [84.53, 21.2],
    [83.36, 21.9],
    [84.69, 20.27],
    [83.75, 19.75],
    [84.31, 19.53],
    [83, 20.35],
    [83, 18.6],
    [85.41, 21.34],
    [82.2, 21.58],
    [86.76, 22.6],
    [87.77, 22.16],
    [85.94, 20.98],
    [83.7, 20.33],
  ]) {
    let [a, b] = geo(lon, lat);
    for (let [u, v, r] of [
      [-12, 1, 7],
      [10, -4, 7],
      [1, 6, 9],
      [20, 6, 5],
    ]) {
      let A = a + u,
        B = b + v;
      path(
        [
          [A - r * 0.72, B + r * 0.6],
          [A, B - r],
          [A + r * 0.72, B + r * 0.6],
        ],
        "#aec9a3",
      );
      path(
        [
          [A, B + r * 0.6],
          [A, B + r],
        ],
        null,
        "#9eb794",
        2,
      );
    }
  }
  g.textAlign = "center";
  for (let [name, a, b] of [
    ["ODISHA", 84.76, 20.58],
    ["JHARKHAND", 85.39, 22.92],
    ["WEST BENGAL", 87.78, 22.03],
    ["ANDHRA PRADESH", 83.77, 18.46],
    ["CHHATTISGARH", 82.26, 20.99],
  ])
    label(
      name.split("").join(" "),
      ...geo(a, b),
      name === "ODISHA" ? 19 : 14,
      "#bebeb3",
      850,
    );
}
function segment(a, b) {
  let [u, v] = coord(cities[a]),
    [U, V] = coord(cities[b]),
    dx = U - u,
    dy = V - v,
    d = Math.min(Math.abs(dx), Math.abs(dy));
  return [
    [u, v],
    [u + Math.sign(dx) * d, v + Math.sign(dy) * d],
    [U, V],
  ];
}
function vehicle(bus) {
  let [a, b] = position(bus),
    pts = bus.dir > 0 ? segment(a, b) : segment(b, a);
  let [p, q, r] = pts,
    L = (p, q) => Math.hypot(q[0] - p[0], q[1] - p[1]),
    l = L(p, q),
    m = L(q, r),
    t = (bus.dir > 0 ? bus.t : 1 - bus.t) * (l + m);
  if (t > l) {
    t -= l;
    l = m;
    p = q;
    q = r;
  }
  return [
    p[0] + ((q[0] - p[0]) * t) / l,
    p[1] + ((q[1] - p[1]) * t) / l,
    Math.atan2(q[1] - p[1], q[0] - p[0]) + (bus.dir < 0 ? Math.PI : 0),
  ];
}
function line(s, color, draft) {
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
  paint(null, "white", 12);
  paint(null, color, 8);
  g.setLineDash([]);
}
function passengers(id, a, b) {
  const q = state.towns[id].q;
  if (!q.length) return;
  const count = Math.min(q.length, z < 1.2 ? 3 : 5);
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
export function render(draft, editing, heat) {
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
  terrain();
  if (heat) {
    for (const city of cities) {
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
  let color = state.routes[editing]?.color ?? nextColor();
  state.routes.forEach((r, i) => {
    if (i !== editing) line(r.stops, r.color);
  });
  if (draft) line(draft, color, true);
  let used = [],
    labels = [];
  cities.forEach(({ id, name, size, type, label: side }, i) => {
    let [a, b] = coord(cities[i]),
      r =
        5 +
        size * 1.85 +
        Math.max(-2, (state.towns[i].dev - 30 - size * 8) * 0.09);
    let connected = state.routes.some((r) => r.stops.includes(i));
    if (!connected && z < 1.18 && size === 1 && !draft) return;
    if (!connected && z < 0.75 && size === 2 && !draft) return;
    if (
      ["Gopalpur", "Chandipur"].includes(name) &&
      z < 3.4 &&
      !connected &&
      !draft
    )
      return;
    used.push([a - r - 3, b - r - 3, a + r + 3, b + r + 3]);
    hits.push({ a, b, id, kind: "city", r: r + 8 });
    if (hover === id || draft?.includes(i)) circle(a, b, r + 7, null, color, 3);
    if (state.towns[i].transfer) circle(a, b, r + 5, "white", ink, 2.7);
    if (!i) {
      circle(a, b, r, "#ffca32", ink, 3);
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
      const centers = cities.slice(1).map(coord);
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
            if (state.towns[0].q.length && Math.abs(v - B - 25) < 21)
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
      box(A, B - 15, span, 30, 7, ink);
      g.textAlign = "left";
      label("★", A + 8, B, 17, "#ffd043");
      label(name, A + 29, B + 1, 14, "white", 900);
      passengers(0, A + span / 2, B + 25);
      if (state.towns[0].q.length) used.push([A + 32, B + 15, A + 114, B + 35]);
      return;
    }
    if (type === "R") circle(a, b, r, "white", ink, 3.3);
    if (type === "B") box(a - r, b - r, r * 2, r * 2, 2.5, "white", ink, 3.3);
    if (type === "T")
      path(
        [
          [a, b - r - 3],
          [a - r - 2, b + r],
          [a + r + 2, b + r],
          [a, b - r - 3],
        ],
        "white",
        ink,
        3.3,
      );
    labels.push({ id, a, b, r, side, size, name, connected });
  });
  labels
    .sort((a, b) => b.connected - a.connected || b.size - a.size)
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
        if (state.towns[id].q.length) {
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
        label(name, A, B + 1, font, ink, weight, true);
        return;
      }
      if (connected) passengers(id, a, b - r - 16);
    });
  state.buses.forEach((bus, id) => {
    if (bus.r === -1 || bus.r === editing) return;
    let [a, b, angle] = vehicle(bus);
    if (
      hits.some((h) => h.kind === "city" && Math.hypot(h.a - a, h.b - b) < 18)
    )
      return;
    hits.push({ a, b, id, kind: "bus", r: 16 });
    g.save();
    g.translate(a, b);
    g.rotate(angle);
    box(-16, -8, 32, 16, 4, "white", ink, 2);
    box(-14, -6, 28, 12, 3, state.routes[bus.r].color);
    box(8, -5, 4, 10, 1, ink);
    box(-12, -5, 3, 10, 1, ink);
    for (let j = -7; j < 7; j += 5)
      for (let k of [-5, 3]) box(j, k, 4, 2, 0.6, "white");
    const fill = bus.load.length / models[bus.m][1];
    box(-15, 9, 30, 7, 3, "white", ink, 1.3);
    if (fill)
      box(-13.5, 10.5, 27 * fill, 4, 1.5, fill >= 0.9 ? "#ee5231" : "#009775");
    g.restore();
  });
  drawStopActivity();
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
    return hits
      .filter((h) => Math.hypot(e.offsetX - h.a, e.offsetY - h.b) < h.r)
      .sort(
        (a, b) =>
          Math.hypot(e.offsetX - a.a, e.offsetY - a.b) -
          Math.hypot(e.offsetX - b.a, e.offsetY - b.b),
      )[0];
  }
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { a: e.offsetX, b: e.offsetY, x, y };
  };
  canvas.onpointermove = (e) => {
    let h = hit(e);
    hover = h?.kind === "city" ? h.id : null;
    canvas.style.cursor = h ? "pointer" : drag ? "grabbing" : "grab";
    if (drag) {
      let dx = e.offsetX - drag.a,
        dy = e.offsetY - drag.b;
      if (Math.hypot(dx, dy) > 4 || drag.moved) {
        follow = null;
        drag.moved = true;
        target = [(x = drag.x + dx), (y = drag.y + dy), z];
      }
    }
  };
  canvas.onpointercancel = () => (drag = null);
  canvas.onpointerup = (e) => {
    if (drag && !drag.moved) {
      let h = hit(e);
      if (h) click(h.kind, h.id);
    }
    drag = null;
  };
}
