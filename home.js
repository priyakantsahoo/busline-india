import { styles } from "./terrain";
import { openingSize } from "./engine";
import { regions } from "./regions";
import {
  createIcons,
  BusFront,
  ArrowRight,
  ArrowLeft,
  Play,
  Plus,
  LogOut,
  ChevronRight,
  MapPin,
} from "lucide";
const screen = document.querySelector("#home"),
  page = document.querySelector("#menu");
const svg = (name) => `<i data-lucide="${name}"></i>`;
const ink = "#19243a",
  red = "#f04a3e",
  green = "#09a78d",
  purple = "#8051de",
  yellow = "#f6ae13",
  blue = "#2786d6";
const tracks = [
  [
    red,
    "M-20 162H164Q180 162 193 175L322 304Q335 317 335 339V480Q335 498 320 513L155 678Q140 693 120 693H-20",
  ],
  [
    green,
    "M265 -20V86Q265 104 250 119L137 232Q122 247 122 268V466Q122 486 139 503L319 683Q335 699 335 718V860",
  ],
  [purple, "M-20 405H385Q405 405 420 390L464 346Q478 332 478 315V240"],
  [
    yellow,
    "M1450 648H1258Q1238 648 1223 633L1085 495Q1070 480 1070 460V275Q1070 255 1085 240L1207 118Q1222 103 1240 103H1450",
  ],
  [green, "M1192 860V715Q1192 695 1177 680L993 496Q978 481 978 462V415"],
  [blue, "M1450 353H1275Q1255 353 1240 338L1077 175Q1062 160 1042 160H934"],
  [red, "M1305 -25V452Q1305 472 1290 487L1114 663Q1099 678 1079 678H951"],
  [
    purple,
    "M505 860V759Q505 739 520 724L554 690Q569 675 589 675H744Q764 675 779 690L932 843",
  ],
  [yellow, "M532 -20V88Q532 108 552 108H751Q771 108 786 93L907 -28"],
];
function station(x, y, label = "", type = "circle", dx = 0, dy = -34) {
  const shape =
    type === "square"
      ? '<rect x="-13" y="-13" width="26" height="26" rx="3"/>'
      : type === "triangle"
        ? '<path d="M0 -16L16 12H-16Z"/>'
        : '<circle r="12"/>';
  return `<g transform="translate(${x} ${y})" fill="white" stroke="${ink}" stroke-width="5" stroke-linejoin="round">${type === "hub" ? '<circle r="21"/>' : ""}${shape}<text x="${dx}" y="${dy}" fill="${ink}" stroke="#f8f6ee" stroke-width="6" paint-order="stroke" font-weight="900" font-size="20" text-anchor="middle">${label}</text></g>`;
}
function artwork() {
  const paths = tracks
    .map(
      ([c, d], i) =>
        `<path id="track${i}" d="${d}" stroke="${c}" stroke-width="13" fill="none" stroke-linecap="round"/>`,
    )
    .join("");
  const coaches = tracks
    .map(
      ([c], i) =>
        `<g><animateMotion dur="${12 + i * 1.5}s" begin="-${[4, 11, 5, 10, 9, 11, 14, 13, 17][i]}s" rotate="auto" repeatCount="indefinite"><mpath href="#track${i}"/></animateMotion><rect x="-24" y="-12" width="48" height="24" rx="6" fill="white" stroke="${ink}" stroke-width="3"/><rect x="-21" y="-9" width="42" height="18" rx="4" fill="${c}"/><path d="M-16 -7V7 M15 -7V7" stroke="${ink}" stroke-width="6"/><path d="M-10 -5H10 M-10 5H10" stroke="white" stroke-width="3" stroke-dasharray="5 3"/></g>`,
    )
    .join("");
  const stops = [
    [122, 405, "Raipur", "hub", 65, -22],
    [207, 162, "", "square"],
    [265, 62],
    [122, 290, "", "square"],
    [335, 405, "Ranchi", "hub", 0, 49],
    [335, 336],
    [478, 240, "", "triangle"],
    [238, 595, "", "square"],
    [335, 760],
    [92, 693, "", "triangle"],
    [661, 108, "", "square"],
    [934, 160],
    [1070, 255, "Patna", "circle", -58, -16],
    [1070, 430, "", "square"],
    [1155, 253, "", "triangle"],
    [1305, 353, "Kolkata", "hub", 0, 48],
    [1305, 103, "", "square"],
    [1305, 228],
    [978, 415, "", "triangle"],
    [1168, 578, "Bhubaneswar", "hub", 115, 6],
    [1192, 747, "", "square"],
    [951, 678, "", "triangle"],
    [667, 675, "Visakhapatnam", "square", 0, 46],
    [532, 108],
    [505, 795, "", "triangle"],
  ];
  document.querySelector("#art").innerHTML =
    `<svg viewBox="0 0 1440 820" preserveAspectRatio="xMidYMid slice">${paths}${coaches}${stops.map((p) => station(...p)).join("")}</svg>`;
}
artwork();
function read(r) {
  return JSON.parse(localStorage.getItem(r.key));
}
function preview(r) {
  const xs = r.cities.map((c) => c.x),
    ys = r.cities.map((c) => c.y);
  const k = Math.min(
    202 / (Math.max(...xs) - Math.min(...xs)),
    98 / (Math.max(...ys) - Math.min(...ys)),
  );
  const project = (c) => [
    120 + k * (c.x - (Math.min(...xs) + Math.max(...xs)) / 2),
    56 + k * (c.y - (Math.min(...ys) + Math.max(...ys)) / 2),
  ];
  const points = r.cities.map(project);
  const features = r.features
    .map(
      (f) =>
        `<polyline points="${f.points.map(project).join(" ")}" fill="none" stroke="${styles[f.kind][1]}" stroke-width="${Math.max(2, k * f.r * 2)}" stroke-linecap="round" stroke-linejoin="round"/>`,
    )
    .join("");
  return `<svg viewBox="0 0 240 112" class="mini" aria-hidden="true">${features}${points
    .map(
      ([x, y], i) =>
        `<circle cx="${x}" cy="${y}" r="${!i ? 6 : r.cities[i].size + 1.2}" fill="${!i ? "#ffcb38" : { T: purple, R: green, B: red }[r.cities[i].type]}" stroke="${!i ? ink : "white"}" stroke-width="1.5"/>`,
    )
    .reverse()
    .join("")}</svg>`;
}
const back = (dest = "home") =>
  `<button class="return" data-do="${dest}">${svg("arrow-left")} Back</button>`;
const button = (cmd, title, icon, primary = false, disabled = false) =>
  `<button data-do="${cmd}" class="choice ${primary ? "primary" : ""}" ${disabled ? "disabled" : ""}>${svg(icon)}${title}${svg("arrow-right")}</button>`;
export function home(launch) {
  let chosen;
  function display(view) {
    const saves = regions.filter((r) => localStorage.getItem(r.key));
    page.className = view;
    if (view === "home") {
      page.innerHTML = `<div class="wordmark">${svg("bus-front")}Busline</div><div class="subtitle">India Bus Tycoon</div><div class="choices">${button("new", "New Game", "plus", true)}${button("resume", "Resume", "play", false, !saves.length)}<button class="quit" data-do="exit">${svg("log-out")}Exit</button></div>`;
    } else if (view === "new" || view === "resume") {
      const resume = view === "resume";
      page.innerHTML =
        back() +
        `<h1>${resume ? "Resume game" : "Choose a region"}</h1><p>${resume ? "Select a saved network." : "Build a separate network in each region."}</p><div class="regions">${(resume
          ? saves
          : regions
        )
          .map((r) => {
            const save = read(r);
            return `<button class="regionCard" data-do="${resume ? "load" : "choose"}" data-id="${r.id}">${preview(r)}<b>${r.name}</b><small>${r.cities[0].name} · ${resume ? save.towns.filter((t) => !t.locked).length : openingSize}/${r.cities.length} stops</small><small class="states">${r.states.join(" · ")}</small>${save ? `<span>${save.bankrupt ? "Bankrupt · " : ""}Day ${1 + Math.floor(save.time / 1440)} · ${save.buses.length} buses</span>` : ""} </button>`;
          })
          .join("")}</div>`;
    } else if (view === "choose") {
      const existing = read(chosen);
      page.innerHTML =
        back("new") +
        `<h1>${chosen.name}</h1><p>Hub · ${chosen.cities[0].name}</p><small>${chosen.states.join(" · ")}</small>${preview(chosen)}<div class="choices"><p>₹1,25,000 · ${chosen.cities.length} regional stops</p><label>Map stops<select id="mapMode"><option value="growth">Auto grow · Start with ${openingSize}</option><option value="empty">All stops · ${chosen.cities.length}</option></select></label><small>Auto grow opens nearby stops as towns develop. Change this anytime in CEO board → Team.</small>${button("empty", "Start game", "play", true)}</div>${existing ? "<p>There’s already a saved game here.</p>" : ""}`;
    } else if (view === "replace") {
      page.innerHTML =
        back("choose") +
        `<h1>Replace save?</h1><p>Your existing ${chosen.name} network will be erased.<br>Other regions will be kept.</p><div class="choices">${button("replaceSave", "Replace and start", "play", true)}${button("choose", "Cancel", "arrow-left")}</div>`;
    } else if (view === "exit") {
      page.innerHTML = `<h1>Game closed</h1><p>You can safely close this tab.</p>${button("home", "Return home", "arrow-left", true)}`;
    }
    createIcons({
      icons: {
        BusFront,
        ArrowRight,
        ArrowLeft,
        Play,
        Plus,
        LogOut,
        ChevronRight,
        MapPin,
      },
      root: page,
    });
    screen.scrollTop = 0;
    if (view === "exit") document.querySelector("#art svg").pauseAnimations();
    else document.querySelector("#art svg").unpauseAnimations();
  }
  let mode;
  page.onclick = (e) => {
    const control = e.target.closest("button");
    if (!control) return;
    let { do: cmd, id } = control.dataset;
    if (id) chosen = regions.find((r) => r.id === id);
    if (cmd === "empty") {
      mode = page.querySelector("#mapMode").value;
      if (read(chosen)) return display("replace");
    }
    if (["load", "empty", "replaceSave"].includes(cmd)) {
      screen.hidden = true;
      document.querySelector("#art svg").pauseAnimations();
      launch(chosen, cmd === "load" ? "resume" : mode, read(chosen));
      return;
    }
    if (cmd === "exit" && window.opener) window.close();
    display(cmd);
  };
  return () => {
    screen.hidden = false;
    display("home");
  };
}
