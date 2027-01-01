import { daylight } from "./lighting";
import {
  preferences,
  saveSettings,
  audioActive,
  sound,
  networkSounds,
  updateVolume,
} from "./sound";
import { leg, styles } from "./terrain";
import { home } from "./home";
import {
  createIcons,
  BusFront,
  Wallet,
  Users,
  Bus,
  Sun,
  Sunset,
  Moon,
  Clock,
  Settings2,
  Volume2,
  VolumeX,
  Pause,
  CircleHelp,
  Scan,
  Network,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Plus,
  ArrowLeft,
  Route,
  X,
  MapPin,
  TrendingUp,
} from "lucide";
import {
  state,
  resetGame,
  setGrowth,
  appointManager,
  emptyRun,
  keepsSpares,
  setReserve,
  routeSpares,
  validRun,
  partnerTracks,
  startPartnerRun,
  decideTrip,
  tripNet,
  startRun,
  runCandidates,
  companyBoard,
  managerReview,
  engineering,
  engineeringThreshold,
  bankStatus,
  loanQuote,
  borrow,
  settleLoan,
  debtStatus,
  postponeOrders,
  pettyTarget,
  treasury,
  setFunding,
  reclaimVP,
  fundEngineering,
  approveProjects,
  deferProject,
  stopReason,
  stopActivity,
  callPlan,
  requiredCall,
  setCall,
  launchCandidate,
  managedLaunch,
  due,
  needsCover,
  accidentRisk,
  ageDays,
  onboardFares,
  blockIndex,
  protection,
  serviceResults,
  busy,
  condition,
  fleetRequests,
  requestQuote,
  usedRequestQuote,
  buyUsedRequests,
  buyRequests,
  serviceInterval,
  serviceDue,
  serviceTimeLeft,
  serviceQuote,
  bookService,
  failureRisk,
  salePrice,
  sellBus,
  listings,
  marketQuote,
  buyMarket,
  buyUsed,
  electricRange,
  chargeIdle,
  festival,
  acceptFestival,
  chooseFestival,
  festivalOptions,
  hostOpen,
  openCities,
  expansionGoal,
  festivalBus,
  region,
  startRegion,
  crewHourly,
  operatingMargin,
  baseRate,
  vehicleRates,
  serviceFees,
  fareRate,
  ticketPrice,
  maxPremium,
  setPremium,
  forecast,
  results,
  queuePreview,
  permit,
  sourceType,
  growthGoal,
  editRoute,
  offDuty,
  headway,
  period,
  detach,
  duplicate,
  deleteRoute,
  refund,
  cities,
  models,
  isElectric,
  bodyType,
  chargePerKm,
  services,
  dist,
  lengthOf,
  sector,
  tier,
  capacity,
  attraction,
  roadRates,
  road,
  tripCost,
  requestFacility,
  upgrades,
  interchangeFee,
  addBus,
  buyIdle,
  terminals,
  setBase,
  rescueTeam,
  waiting,
  canMove,
  moveBus,
  create,
  tick,
  position,
  colors,
} from "./engine";
import {
  facilityIcon,
  mobile,
  focusHub,
  fit,
  track,
  setup,
  render,
} from "./map";
const $ = (s) => document.querySelector(s),
  panel = $("aside"),
  { routes, buses, towns } = state;
let speed = 1,
  view = "Routes",
  id = 0,
  draft = null,
  model = 1,
  service = 0,
  proposed = 0,
  collapsed = true,
  editing = null,
  heat = false,
  insert = null,
  timer;
const money = (v) => "₹" + Math.round(v).toLocaleString("en-IN"),
  icon = (name) => '<i data-lucide="' + name + '"></i>';
function toast(s) {
  $("#toast").textContent = s;
  clearTimeout(timer);
  timer = setTimeout(() => ($("#toast").textContent = ""), 3000);
}
// Side profiles share a baseline so the mini keeps its shorter wheelbase.
function coach(modelId, color) {
  const m = bodyType(modelId);
  const ink = "#16273f";
  const paint =
    color ?? ["#ee922b", "#5480c2", "#805aca", "#e34551", "#00a87b"][m];
  const windows = (x, y, count, width, height) =>
    Array.from(
      { length: count },
      (_, i) =>
        `<rect x="${x + i * (width + 2)}" y="${y}" width="${width}" height="${height}" rx="1.5" fill="${ink}"/>`,
    ).join("");
  const mini = m === 0;
  const rear = mini ? 17 : 4,
    front = mini ? 83 : 96;
  const wheels = mini
    ? [30, 70]
    : m === 2
      ? [18, 31, 81]
      : [21, m === 4 ? 78 : 60];
  let body, trim;
  switch (m) {
    case 0: // City Mini, raised cab and short bonnet
      body = "M17 40V19Q17 13 23 13H60Q65 13 67 17L74 28L81 30Q83 31 83 35V40Z";
      trim = `${windows(21, 17, 3, 9, 11)}<path d="M55 17H61Q63 17 65 20L70 28H55Z"/><path fill="white" d="M18 31H57L62 34H18Z"/>`;
      break;
    case 1: // Standard Coach
      body = "M4 40V15Q4 10 10 10H87Q92 10 93 15L96 27V40Z";
      trim = `${windows(8, 14, 6, 9, 13)}<path d="M74 14H84V37H74ZM87 14Q90 14 90 17L92 27H87Z"/><path fill="white" d="M5 30H73V33H5Z"/>`;
      break;
    case 2: // AC Cruiser, panoramic glazing and twin rear axles
      body = "M4 40V14Q4 9 10 9H73Q86 9 90 18L96 32V40Z";
      trim = `<path d="M24 9L29 4H59L65 9Z M8 13H71L75 24H48L38 27H8Z M75 13Q84 13 87 20L91 30H82Z"/><path fill="#486784" d="M23 13H33L24 27H14ZM37 13H41L32 27H28Z"/><path fill="white" d="M5 30H39L51 26H78L55 29L42 34H5Z"/>`;
      break;
    case 3: // Double Decker
      body = "M4 40V8Q4 2 11 2H85Q93 2 94 10L96 27V40Z";
      trim = `${windows(8, 6, 6, 10, 9)}${windows(8, 21, 5, 10, 10)}<path d="M80 6H86Q90 6 91 15H80ZM68 21H80V38H68ZM83 21H92L93 31H83Z"/><path fill="white" d="M5 17H94V19H5Z"/>`;
      break;
    case 4: // Electric Coach, battery pack and high-voltage badge
      body = "M4 40V17Q4 11 11 11H83Q92 11 94 21L96 31V40Z";
      trim = `<rect x="22" y="5" width="48" height="6" rx="2"/>${windows(8, 15, 3, 9, 12)}${windows(59, 15, 2, 9, 12)}<path d="M81 15Q90 14 92 29H81Z"/><path fill="white" d="M5 30H80V33H5Z"/><circle cx="49" cy="25" r="12"/><path fill="#a5ff72" d="M50 15L41 27H48L46 35L57 22H50L54 15Z"/>`;
  }
  return `<svg class="coach" data-model="${modelId}" viewBox="0 0 100 50" aria-hidden="true" fill="${ink}">
    <ellipse cx="50" cy="45" rx="${front - 49}" ry="3" opacity=".12"/>
    <path d="${body}" fill="${paint}" stroke="${ink}" stroke-width="1.8" stroke-linejoin="round"/>
    ${trim}
    ${isElectric(modelId) && m !== 4 ? '<circle cx="40" cy="23" r="12" stroke="white" stroke-width="1.5"/><path fill="#a5ff72" d="M41 13L32 25H39L37 33L48 20H41L45 13Z"/>' : ""}
    <rect x="${rear}" y="34" width="4" height="5" rx="1" fill="#ff5350"/>
    <rect x="${front - 6}" y="33" width="6" height="4" rx="1" fill="#fff2ac"/>
    ${wheels.map((x) => `<g transform="translate(${x} 40)"><circle r="6.5"/><circle r="3.5" fill="#dce7f2"/><circle r="1.5"/></g>`).join("")}
  </svg>`;
}
const btn = (cmd, txt, cls = "action", disabled = false) =>
  `<button class="${cls}" data-cmd="${cmd}" ${disabled ? "disabled" : ""}>${txt}</button>`;
const row = (cmd, title, sub, end = "") =>
  btn(
    cmd,
    `<span>${title}<small>${sub}</small></span>${end}${icon("chevron-right")}`,
    "row",
  );
const name = (i) => cities[i].name,
  range = (s) => name(s[0]) + " → " + name(s.at(-1)),
  fleet = (r) => buses.filter((b) => b.r === r);
const demandLine = (i) => `<span class="demand" data-demand="${i}"></span>`;
const loadLine = (i) => `<span class="load" data-load="${i}"></span>`;
const saveNow = () => {
  debtStatus();
  localStorage.setItem(region.key, JSON.stringify(state));
};
const goalText = (i) =>
  `${towns[i].qualified ?? 0}/${growthGoal(i)} from ${sourceType(i) === "B" ? "trading" : "residential"} towns`;
const availableIdle = (b) => b.terminal == null && !busy(b);
const idleChoices = (cmd) =>
  fleet(-1)
    .filter(availableIdle)
    .map((b) =>
      row(
        cmd + " " + buses.indexOf(b),
        "Bus " + (buses.indexOf(b) + 1) + " · " + models[b.m][0],
        services[b.s][0] +
          " · " +
          models[b.m][1] +
          " seats · " +
          `<span data-idlefare="${buses.indexOf(b)}">${rate(fareRate(b.m, b.s, draft ? proposed : routes[id].premium))}</span>` +
          "/km · " +
          (draft ? money(permit(draft)) : "Free"),
        coach(b.m),
      ),
    )
    .join("");
const kms = (n) => Math.floor(n).toLocaleString("en-IN") + " km";
const chargeText = (b) =>
  Math.round((100 * b.range) / electricRange) +
  "% · " +
  kms(b.range) +
  " range";
function scheduleControls(b) {
  return `<details class="schedule"><summary>VP auto service <b>Health ≤ ${engineeringThreshold(b)}%</b></summary><small>Engineering books service at this threshold, 10,000 km or five days, whichever comes first. Spares and repeat repairs get earlier checks. If cash is short, booking retries automatically.</small></details>`;
}
function coverInfo(b) {
  if (!needsCover(b)) return "";
  const team = rescueTeam(b);
  if (team.length) {
    const seats = team.reduce((n, s) => n + (s.rescue ? models[s.m][1] : 0), 0);
    const missing = Math.max(0, b.load.length - seats);
    return (
      '<small class="cover">' +
      team
        .map(
          (s) =>
            name(s.base) +
            " · Bus " +
            (buses.indexOf(s) + 1) +
            (s.rescue
              ? " · " +
                models[s.m][1] +
                " seats · ETA " +
                duration(s.rescue.left)
              : " · On route"),
        )
        .join("<br>") +
      (missing ? "<br>" + missing + " riders awaiting another spare" : "") +
      "</small>"
    );
  }
  const required = buses.filter((o) => o.r === b.r && needsCover(o)).length;
  const covering = buses.filter(
    (o) => o.r === b.r && o.relief && !busy(o) && o.pending == null,
  );
  return `<small class="cover">${covering.length ? "Cover · " + covering.map((o) => "Bus " + (buses.indexOf(o) + 1)).join(", ") : "No idle replacement"}${required > covering.length ? " · Waiting for a spare" : ""}</small>`;
}
function serviceLedger(book) {
  const labels = {
    maintenance: "Maintenance",
    charging: "Charging",
    spares: "Spare buses",
  };
  return (
    '<h4>Service P&amp;L</h4><div class="serviceLedger"><span>Jobs</span><span>Revenue</span><span>Cost</span><span>Profit</span>' +
    Object.entries(labels)
      .map(([key, title]) => {
        const { jobs, fees, costs } = book[key];
        return (
          "<b>" +
          title +
          " · " +
          jobs +
          "</b><div>" +
          money(fees) +
          "</div><div>" +
          money(costs) +
          "</div><strong>" +
          money(fees - costs) +
          "</strong>"
        );
      })
      .join("") +
    "</div><small>Routes and idle buses pay these fees. Company totals exclude internal transfers and retain the actual cost of providing service.</small>"
  );
}
function dispatchText(event) {
  if (!event.crew) return "";
  return (
    "<br>" +
    crewText(event.crew) +
    (event.fee != null
      ? "<br>" +
        kms(event.crew.km) +
        " one way · " +
        money(event.fee) +
        " dispatch"
      : "")
  );
}

function expenseList(sum) {
  const rows = [
    ["servicing", "Periodic service"],
    ["breakdownCost", "Breakdown repairs"],
    ["accidentCost", "Accident repairs"],
    ["recovery", "Mobile charging"],
    ["disruptionCost", "Fire dispatch"],
    ["chargingCost", "Station charging"],
    ["spareCost", "Spare call-outs"],
    ["penalties", "Refund penalties"],
  ];
  const prior =
    sum("upkeep") - rows.slice(0, -1).reduce((n, [key]) => n + sum(key), 0);
  return (
    '<div class="maintenanceCosts">' +
    rows
      .map(([key, title]) => `<span>${title}<b>${money(sum(key))}</b></span>`)
      .join("") +
    (prior > 0 ? `<span>Earlier upkeep<b>${money(prior)}</b></span>` : "") +
    "</div>"
  );
}
function crewText(c) {
  if (!c) return "";
  return (
    (c.owned ? "Company " : "") +
    c.kind +
    " · " +
    (c.homeAt != null
      ? "Returning to " + name(c.base) + " · " + duration(c.homeAt - state.time)
      : "From " +
        name(c.base) +
        " · " +
        (c.arrival > state.time
          ? "ETA " + duration(c.arrival - state.time)
          : c.kind === "Fire truck"
            ? "Road blocked"
            : "On site"))
  );
}
function remainingServiceTime(b) {
  const mins = Math.ceil(serviceTimeLeft(b));
  return mins >= 1440
    ? Math.floor(mins / 1440) + "d " + duration(mins % 1440)
    : duration(mins);
}
function statusText(b) {
  if (b.vpService) return "VP service requested";
  if (b.powerWait) return "Waiting for charger power";
  if (
    b.work?.kind === "Fast charge" &&
    towns[b.work.station ?? (b.r < 0 ? 0 : position(b)[0])].outage
  )
    return "Charging paused · Power outage";
  if (b.special && b.r === -1) return "Reserved for " + festival().place;
  if (b.rescue && !b.stuck)
    return "Spare from " + name(b.base) + " · ETA " + duration(b.rescue.left);
  if (b.work?.crew)
    return crewText(b.work.crew) + " · " + Math.ceil(b.work.left) + " min work";
  if (b.retreat)
    return "Returning to " + name(position(b)[1]) + " · Road blocked";
  if (b.stuck) {
    const held = b.stuck;
    return (
      (held.town == null
        ? "Waiting at " + name(position(b)[0])
        : "Stop closed") +
      " · " +
      duration(held.until - state.time) +
      " left" +
      (held.waiting
        ? " · Waiting for help"
        : held.loss
          ? " · " +
            money(held.loss) +
            " fares lost (" +
            (held.percent ?? 50) +
            "%)"
          : "")
    );
  }
  if (b.work) return b.work.kind + " · " + Math.ceil(b.work.left) + " min";
  if (b.run && !offDuty(b)) return runText(b);
  if (offDuty(b)) return "Parked · Local resumes at 06:00";
  if (b.special)
    return b.pending === -1
      ? "Festival over · Final drop-offs"
      : "Festival special · " + duration(b.special - state.time) + " left";
  if (b.duty === "position")
    return b.reserveRoute == null
      ? "Returning to fleet"
      : "Repositioning to " + name(b.target);
  if (b.duty === "pickup") return "Extra pickup at " + name(b.target);
  if (b.duty === "extra") return "Extra service · " + b.load.length + " aboard";
  if (b.relief)
    return b.pending === -1
      ? "Relief · returning after drop-offs"
      : b.originalService != null
        ? "Workshop cover"
        : "Relief bus";
  if (
    due(b) &&
    !routes[b.r]?.manager?.enabled &&
    b.pending == null &&
    state.cash < serviceQuote(b).price
  )
    return "Service due · low balance";
  if (b.booked) return "Service booked · after drop-offs";
  return serviceDue(b)
    ? "Service due"
    : "Service in " +
        kms(Math.ceil(serviceInterval - b.sinceService)) +
        " or " +
        remainingServiceTime(b);
}
function vehicleCard(b) {
  const health = condition(b);
  const battery = isElectric(b.m)
    ? `<div class="gauge"><span>Battery · +15% fares</span><b>${chargeText(b)}</b></div><progress class="battery" max="${electricRange}" value="${b.range}"></progress>`
    : "";
  const loss = b.incident;
  const incident = loss
    ? `<small class="danger">Last ${loss.crash ? "accident" : "breakdown"} · ${loss.riders} aboard<br>${loss.percent != null ? loss.percent + "% fare loss · " + loss.helped + " reached early by spares<br>" : ""}${money(loss.refund)} refunded + ${money(loss.penalty)} penalty + ${money(loss.repair)} repair</small>`
    : "";
  return `<div class="inspection"><div class="gauge"><b>${kms(b.km)}</b><b>${health}% health</b></div><progress max="100" value="${health}"></progress>${battery}<strong class="${busy(b) || serviceDue(b) ? "danger" : ""}">${statusText(b)}</strong>
  <small>${b.used ? "Pre-owned · " : ""}Age ${ageDays(b)} days · ${b.repairs} breakdowns · ${b.accidents ?? 0} accidents<br>${kms(b.sinceService)} since service · ${b.services} services<br>${(100 * failureRisk(b)).toFixed(1)}% breakdown · ${(100 * accidentRisk(b)).toFixed(2)}% accident risk per 100 km</small>${coverInfo(b)}<small>Spent on service ${money(b.servicing || 0)} · Breakdowns ${money(b.breakdownCost || 0)} · Accidents ${money(b.accidentCost || 0)}</small>
  ${b.r === -1 ? "" : `<small>Fares on board ${money(onboardFares(b))} · ${protection(routes[b.r])}% route protection</small>`}${incident}</div>`;
}
function serviceLabel(b) {
  const quote = serviceQuote(b);
  return (
    (b.r === -1 && (b.pinned || b.reserveRoute != null)
      ? "Request VP service · "
      : "Send for service · ") +
    money(quote.price) +
    " · " +
    quote.minutes +
    " min"
  );
}
function spareSelector(b) {
  const bases = terminals();
  if (b.r !== -1 || !bases.length) return "";
  const current = b.base != null ? name(b.base) : "Idle fleet";
  return (
    '<label>Spare terminal<select id="spareBase" ' +
    (busy(b) ? "disabled" : "") +
    '><option value="-1" ' +
    (!b.pinned ? "selected" : "") +
    ">Auto · " +
    (b.pinned ? "Choose automatically" : current) +
    "</option>" +
    bases
      .map(
        (c) =>
          '<option value="' +
          c.id +
          '" ' +
          (towns[c.id].closed ? "disabled " : "") +
          (b.pinned && b.base === c.id ? "selected" : "") +
          ">" +
          c.name +
          (towns[c.id].closed ? " · Closed" : "") +
          "</option>",
      )
      .join("") +
    "</select></label><small>Pin this coach to a terminal or select Auto to make it available to route managers.</small>"
  );
}
function garage(b) {
  return (
    spareSelector(b) +
    '<div id="inspection"></div>' +
    (b.serviceNet
      ? "<small>Spare service profit · " + money(b.serviceNet) + "</small>"
      : "") +
    scheduleControls(b) +
    (!busy(b) && !b.relief && b.pending == null
      ? btn("maintain", serviceLabel(b), "action secondary")
      : "") +
    (b.r === -1 && isElectric(b.m) && b.range < electricRange && !busy(b)
      ? btn(
          "topUp",
          "Charge at hub · " +
            money(Math.ceil(chargePerKm * (electricRange - b.range))),
          "action secondary",
        )
      : "") +
    (b.r === -1 && b.terminal == null && !busy(b)
      ? btn("sell", "Sell bus · " + money(salePrice(b)), "quiet danger")
      : b.r !== -1 && b.terminal == null
        ? "<small>Resale " + money(salePrice(b)) + " · Detach to sell.</small>"
        : "")
  );
}
let basket = [],
  marketDay = -1,
  marketHealth = "0",
  marketBudget = "";
function market() {
  const day = Math.floor(state.time / 1440);
  if (day !== marketDay) {
    basket = models.map(() => 0);
    marketDay = day;
  }
  const stock = listings();
  return `<div class="tradeForm"><div class="limits">
 <label>Min. health (%)<input type="number" min="0" max="100" inputmode="numeric" id="marketHealth" value="${marketHealth}"></label>
 <label>Budget (₹)<input type="number" min="0" inputmode="numeric" id="marketBudget" placeholder="Available cash" value="${marketBudget}"></label></div></div>
 <small>${stock.length} available · Restocks at midnight · Delivered to idle fleet.</small>
 ${models
   .map(([name, seats], m) => {
     const rows = stock
       .filter((o) => o.m === m)
       .sort((a, b) => condition(b) - condition(a) || a.price - b.price);
     const prices = rows.map((o) => o.price);
     return `<div class="listing stockCard">${coach(m)}<b>${name}</b>
     <small>${seats} seats · <strong>${rows.length} available</strong></small>
     ${
       rows.length
         ? `<div class="stockLine"><span>${money(Math.min(...prices))}${rows.length > 1 ? " – " + money(Math.max(...prices)) : ""}</span>
     <div class="stepper">${btn("minus " + m, "−", "")}<b id="qty${m}">0</b>${btn("plus " + m, "+", "")}</div></div>
     <details><summary id="stock${m}">View stock</summary>${rows.map((o) => `<div class="stockUnit" data-offer="${o.key}"><small>${condition(o)}% health · ${kms(o.km)} · ${o.repairs} repairs</small>${btn("used " + o.key, money(o.price), "secondary")}</div>`).join("")}</details>`
         : "Sold out"
     }
    </div>`;
   })
   .join("")}
 <div class="cart expense"><small id="basketStatus"></small>${btn("checkout", "Choose buses", "action", true)}</div>`;
}
function marketTerms() {
  return [
    basket,
    marketHealth === "" ? NaN : Number(marketHealth),
    marketBudget === "" ? Infinity : Number(marketBudget),
  ];
}
function refreshMarket() {
  const status = $("#basketStatus");
  if (!status) return;
  const stock = listings(),
    health = marketTerms()[1];
  const eligible = stock.filter((o) => condition(o) >= health);
  for (const [m, [name]] of models.entries()) {
    if (!$("#qty" + m)) continue;
    const n = eligible.filter((o) => o.m === m).length;
    basket[m] = Math.min(n, basket[m] || 0);
    $("#qty" + m).textContent = basket[m];
    for (const action of ["minus", "plus"]) {
      const button = panel.querySelector(
        '[data-cmd="' + action + " " + m + '"]',
      );
      button.disabled = action === "plus" ? basket[m] >= n : !basket[m];
      button.ariaLabel = (action === "plus" ? "Add " : "Remove ") + name;
    }
  }
  const q = marketQuote(...marketTerms());
  const wanted = basket.reduce((n, x) => n + x, 0);
  for (const el of panel.querySelectorAll("[data-offer]")) {
    const key = +el.dataset.offer;
    el.classList.toggle(
      "picked",
      q.offers.some((o) => o.key === key),
    );
    const offer = eligible.find((o) => o.key === key);
    el.querySelector("button").disabled =
      !q.valid || !offer || offer.price > q.room;
  }
  for (let m = 0; m < models.length; m++) {
    const label = $("#stock" + m);
    if (!label) continue;
    const count = q.offers.filter((o) => o.m === m).length;
    label.textContent =
      eligible.filter((o) => o.m === m).length +
      " eligible · " +
      (basket[m] ? count + " in order" : "View stock");
  }
  status.textContent = !q.valid
    ? "Check the health limit and budget."
    : !wanted
      ? "Pick quantities across models."
      : q.count +
        " of " +
        wanted +
        " selected · " +
        money(q.room) +
        " available";
  const button = panel.querySelector('[data-cmd="checkout"]');
  button.dataset.selection = q.selection;
  button.disabled = !q.count;
  button.textContent = q.count
    ? "Buy " +
      q.count +
      (q.count === 1 ? " bus" : " buses") +
      " · " +
      money(q.cost)
    : wanted
      ? "Insufficient funds"
      : "Choose buses";
}
const busrow = (b, i = buses.indexOf(b)) =>
  row(
    "bus " + i,
    "Bus " + String(i + 1).padStart(2, "0") + " · " + models[b.m][0],
    services[b.s][0] +
      " · " +
      (b.r === -1
        ? (b.reserveRoute != null
            ? "Spare · " + routes[b.reserveRoute].name
            : "Idle") +
          (b.base != null
            ? " · " + name(b.base) + (b.pinned ? " (fixed)" : " (auto)")
            : "")
        : routes[b.r].name +
          "<br>" +
          rate(fareRate(b.m, b.s, routes[b.r].premium)) +
          "/km" +
          loadLine(i)) +
      `<span data-health="${i}"></span>`,
    coach(b.m, routes[b.r]?.color),
  );
const options = (key, items, value) =>
  `<select id="${key}">${items.map(([n], i) => `<option value="${i}" ${i === value ? "selected" : ""}>${n}</option>`).join("")}</select>`;
const moveHint =
  "Choose a move below. Riders finish their trips first, then the bus starts at the busiest stop.";
const dialog = $("dialog");
const emptyNetwork = () =>
  "<p>Your hub is " +
  cities[0].name +
  ". Draw your first route and choose a bus to start service.</p>";
const canStart = (i) => i === 0 || routes.some((r) => r.stops.includes(i));
const rate = (p) => "₹" + p.toFixed(2);
function fleetRate(assigned, premium) {
  if (!assigned.length) return "+" + rate(premium) + " premium";
  const prices = assigned.map((b) => fareRate(b.m, b.s, premium)),
    lo = Math.min(...prices),
    hi = Math.max(...prices);
  return rate(lo) + (lo === hi ? "" : "–" + rate(hi)) + "/km";
}
const fareEditor = () =>
  `<div class="fareBox"><label for="premium">Premium per km <output id="markup"></output></label><input id="premium" type="range" min="0" max="${maxPremium}" step="0.05" value="${proposed}"><div class="priceEnds"><span>No premium</span><span>+${rate(maxPremium)}</span></div><div id="offer"></div></div>`;
function comparison(title, columns, items) {
  return `<h4>${title}</h4><table class="fares"><thead><tr><th></th>${columns.map((c) => `<th>${c}</th>`).join("")}</tr></thead><tbody>${items.map(([key, ...values]) => `<tr><th>${key}</th>${values.map((value) => `<td>${value}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
}
const netValue = (value) =>
  `<span class="${value < 0 ? "danger" : "gain"}">${value < 0 ? "−" : ""}${money(Math.abs(value))}</span>`;
function updateFare() {
  const setup = view === "setup";
  const line = setup ? null : routes[id],
    stops = setup ? draft : line.stops,
    km = lengthOf(stops);
  const pick = $("#launchPick");
  if (pick) {
    const b = launchCandidate(draft, proposed);
    pick.textContent = b
      ? models[b.m][0] +
        " · " +
        services[b.s][0] +
        " · " +
        rate(fareRate(b.m, b.s, proposed)) +
        "/km"
      : "No profitable idle assignment available. The route will wait for a bus.";
  }
  const assigned = setup ? [{ m: model, s: service }] : fleet(id);
  const wait = setup
    ? Math.round(tripCost(stops, model, service).minutes)
    : Math.round(headway(id) / 2);
  const current = line?.premium ?? 0;
  $("#markup").textContent = "+" + rate(proposed);
  const target = $("#offer");
  const types = [
    ...new Map(assigned.map((b) => [b.m + "-" + b.s, b])).values(),
  ];
  target.innerHTML = types
    .map(
      (b) =>
        `<div class="priceTotal"><span>${models[b.m][0]} · ${services[b.s][0]}</span><b>${rate(fareRate(b.m, b.s, proposed))}/km</b></div><small>${rate(vehicleRates[b.m])} base + ${rate(serviceFees[b.s])} service + ${rate(proposed)} premium</small>`,
    )
    .join("");
  if (assigned.length) {
    const pair = [current, proposed].map((p) =>
      forecast(km, p, assigned, wait, stops),
    );
    target.innerHTML +=
      comparison(
        "Estimated one-way trip",
        [setup ? "Base" : "Current", "Preview"],
        [
          ...types.map((b) => [
            types.length === 1
              ? "Ticket"
              : models[b.m][0] + " · " + services[b.s][0],
            ...[current, proposed].map((p) =>
              money(ticketPrice(km, p, b.m, b.s)),
            ),
          ]),
          ["Boardings", ...pair.map((x) => x.riders.toFixed(1))],
          ["Net", ...pair.map((x) => netValue(x.profit))],
        ],
      ) +
      `<small>30 potential riders · ${wait} min estimated wait · ${Math.round(km)} km end to end. ${setup ? "Uses selected vehicle." : "Average across assigned buses."}</small>`;
  } else target.innerHTML += "<small>Assign a bus for a trip estimate.</small>";
  if (setup) {
    for (const el of panel.querySelectorAll("[data-idlefare]")) {
      const b = buses[+el.dataset.idlefare];
      el.textContent = rate(fareRate(b.m, b.s, proposed));
    }
    return;
  }
  const q = queuePreview(id, proposed);
  if (q.total)
    target.innerHTML += `<div class="queueQuote">Willing to board now <b>${q.current} → ${q.preview} of ${q.total}</b></div><small>Current → preview, assuming a seat on any assigned service.</small>`;
  panel.querySelector("[data-cmd=saveFare]").disabled = proposed === current;
  const actual = [line.previousFare, results(line)].filter(Boolean);
  const perHour = (s, value, format) =>
    s.minutes >= 1 ? format((value * 60) / s.minutes) : "—";
  $("#observed").innerHTML =
    comparison(
      "Actual results",
      actual.length === 2 ? ["Previous", "Current"] : ["Current"],
      [
        [
          "Premium/km",
          ...actual.map((s) => "+" + rate(s.premium ?? s.rate - baseRate)),
        ],
        ["Elapsed", ...actual.map((s) => Math.floor(s.minutes) + " min")],
        [
          "Boardings/h",
          ...actual.map((s) => perHour(s, s.boards, (n) => n.toFixed(1))),
        ],
        [
          "Accepted",
          ...actual.map((s) =>
            s.boards + s.declines
              ? Math.round((100 * s.boards) / (s.boards + s.declines)) + "%"
              : "—",
          ),
        ],
        [
          "Avg. wait",
          ...actual.map((s) =>
            s.boards ? Math.round(s.wait / s.boards) + " min" : "—",
          ),
        ],
        ["Net/h", ...actual.map((s) => perHour(s, s.net, netValue))],
      ],
    ) +
    "<small>Each period starts at a fare change. Acceptance counts offers with seats available. Time of day and fleet changes also affect results.</small>";
}
function investmentMenu(i) {
  const t = towns[i];
  return (
    "<h4>Station investments</h4><small>Direct CEO requests bypass the automatic payback check and use VP funds.</small>" +
    Object.entries(t.units || {})
      .map(
        ([kind, u]) =>
          '<div class="expense"><b>' +
          kind +
          "</b><small>VP fleet · " +
          u.calls +
          " dispatches</small></div>",
      )
      .join("") +
    (i === 0
      ? "<p>Hub services include " +
        facilityIcon("depot") +
        " repairs and " +
        facilityIcon("charger") +
        " charging. Build facilities to earn service income.</p>"
      : "") +
    (t.serviceNet
      ? "<p>Service profit here · " + money(t.serviceNet) + "</p>"
      : "") +
    (t.assets?.terminal ||
    buses.some((b) => b.base === i && b.reserveRoute != null)
      ? "<h4>" +
        facilityIcon("spare") +
        " Spare buses</h4>" +
        (buses
          .filter((b) => b.base === i && (b.r === -1 || b.call != null))
          .map((b) => busrow(b))
          .join("") ||
          "<p>No spares here. Choose a bus in Fleet to move it here.</p>")
      : "") +
    Object.entries(upgrades)
      .map(([key, [label, price, info]], k) => {
        const owned = t.assets?.[key],
          pending = t.requests?.includes(key);
        return btn(
          "invest " + k,
          `<span><b>${facilityIcon(key)} ${label}</b><small>${info}</small></span><b>${owned ? "Built" : pending ? "VP pending" : "Request " + money(price)}</b>`,
          "project" + (owned ? " owned" : ""),
          owned || pending,
        );
      })
      .join("")
  );
}
function sectorText(i) {
  return {
    University: "Student arrivals peak on weekday mornings.",
    Industry: "Shift changes drive demand at 05–07, 13–15 and 21–23.",
    Tourism: "Weekend visits and daytime trips drive demand.",
    Commerce: "Business visits peak between 08 and 17.",
    Residential: "Commuters head home between 16 and 21.",
  }[sector(i)];
}
function expense(stops, m, s) {
  const p = tripCost(stops, m, s);
  const energy = isElectric(m) ? lengthOf(stops) * chargePerKm : 0;
  return `<div class="expense"><b>Outbound · ${Math.round(p.minutes)} min · ${money(p.cost + energy)}</b><small>Includes crew, ${money(p.tolls)} tolls${energy ? ` and ${money(energy)} estimated charging` : ""}. Terrain and station upgrades ${p.adjustment > 0 ? "+" : ""}${money(p.adjustment)} vs. base running cost.</small></div>`;
}
function terrainTag(p) {
  const [speed, cost, toll] = roadRates[p.kind];
  const detail = [
    toll ? money(toll) + " toll" : "",
    cost !== 1 ? "+" + Math.round((cost - 1) * 100) + "% cost" : "",
    speed !== 1 ? "−" + Math.round((1 - speed) * 100) + "% speed" : "",
  ]
    .filter(Boolean)
    .join(" · ");
  const [title, , color, d] = styles[p.kind];
  return `<span class="terrainTag" style="color:${color}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${d}"/></svg>${p.name} · ${title}</span><small>${detail}</small>`;
}
function tripTerrain(stops) {
  if (stops.length < 2) return "";
  const rows = stops.slice(1).map((to, i) => {
    const from = stops[i],
      events = leg(region, from, to).phases,
      highway = road(from, to).highway;
    return `<div class="phase"><b>${name(from)} → ${name(to)}</b>${highway ? `<small>Highway · ${Math.round(highway)} km · +25% speed · −10% cost</small>` : ""}${events.length ? events.map(terrainTag).join("") : highway ? "" : "<small>Open road</small>"}</div>`;
  });
  return (
    '<div class="journey"><h4>Along the route</h4>' + rows.join("") + "</div>"
  );
}
function busTerrain(b) {
  const [a, c] = position(b),
    rev = b.dir < 0;
  const phases = rev ? leg(region, c, a).phases : leg(region, a, c).phases;
  const progress = rev ? 1 - b.t : b.t;
  const here = phases.filter((p) => progress >= p.start && progress <= p.end);
  const next = rev
    ? phases.findLast((p) => p.end < progress)
    : phases.find((p) => p.start > progress);
  const bands = phases
    .map(
      (p) =>
        `<i style="left:${100 * (rev ? 1 - p.end : p.start)}%;width:${100 * (p.end - p.start)}%;background:${styles[p.kind][2]}"></i>`,
    )
    .join("");
  return (
    `<div class="journey"><div class="journeyTrack" role="progressbar" aria-label="Leg progress" aria-valuenow="${Math.round(100 * b.t)}">${bands}<b style="left:${100 * b.t}%"></b></div><small>` +
    (here.length ? "Passing through" : "Open road") +
    "</small>" +
    here.map(terrainTag).join("") +
    (next ? "<small>Up ahead</small>" + terrainTag(next) : "") +
    "</div>"
  );
}
function festivalPanel() {
  const { place, title, hours, dest, run, kind, story, index, format } =
    festival();
  const start = run?.start ?? state.nextFest;
  const end = run?.end ?? start + hours * 60;
  const prep = state.time < start;
  const menu = run
    ? ""
    : '<label>Upcoming event<select id="eventChoice">' +
      festivalOptions()
        .map(([event, town], i) =>
          !hostOpen(i)
            ? ""
            : '<option value="' +
              i +
              '" ' +
              (index === i ? "selected" : "") +
              ">" +
              town +
              " · " +
              event +
              "</option>",
        )
        .join("") +
      "</select></label>";
  const specials = buses.filter((b) => b.special === end);
  const available = buses.filter(
    (b) => b.r === -1 && availableIdle(b) && !due(b),
  );
  const busName = (b) =>
    "Bus " + (buses.indexOf(b) + 1) + " · " + models[b.m][0];
  const previous = state.lastFestival;
  return (
    menu +
    `<div class="eventArt ${kind}"><span>${format.label.toUpperCase()}</span><h3>${title}</h3><b>${place} · ${cities[dest].state}</b></div>
  <div id="eventStats"></div>
  <h4>Festival specials · ${specials.length}</h4>
  <small>${name(0)} ↔ ${place} · Direct service · No permit fee</small>` +
    specials
      .map((b) =>
        b.r === -1
          ? btn(
              "special " + buses.indexOf(b),
              busName(b) + " · Cancel reservation",
              "action secondary",
            )
          : busrow(b),
      )
      .join("") +
    (available.length
      ? available
          .map((b) =>
            btn(
              "special " + buses.indexOf(b),
              (prep ? "Reserve " : "Deploy ") +
                busName(b) +
                " · " +
                models[b.m][1] +
                " seats",
              "action",
            ),
          )
          .join("")
      : btn("buy -1", "Buy an idle bus", "action secondary")) +
    "<p>Reserved buses start at opening. Regular fares and running costs apply. After the event they finish drop-offs and return to the idle fleet.</p>" +
    (story
      ? `<p>${story}</p><p><b>Travel pattern</b><br>${format.tip}</p>`
      : "") +
    (prep
      ? `<p>The festival starts automatically and lasts ${hours} game hours. The standard target applies unless you choose another.</p>` +
        format.goals
          .map((goal, i) =>
            btn(
              "challenge " + i,
              goal +
                " arrivals · " +
                money(format.rewards[i]) +
                ((run?.goal ?? format.goals[0]) === goal ? " ✓" : ""),
              "action secondary",
            ),
          )
          .join("")
      : "<p>Each final arrival counts once. Service continues until closing even after the bonus is paid.</p>") +
    btn("planEvent", "Draw from " + name(0), "action secondary") +
    btn("locateEvent", "Show " + place + " on map", "quiet") +
    (previous
      ? "<small>Last festival · " +
        previous.place +
        " · " +
        previous.count +
        " arrivals · " +
        (previous.won ? money(previous.reward) + " earned" : "No bonus") +
        "</small>"
      : "")
  );
}
const duration = (mins) =>
  Math.floor(Math.ceil(mins) / 60) +
  "h " +
  String(Math.ceil(mins) % 60).padStart(2, "0") +
  "m";
let previousStatus;
function festivalLive() {
  const { place, run, status, connected, dest, format } = festival();
  const prep = !run || state.time < run.start;
  const remaining = duration(
    Math.max(0, (prep ? (run?.start ?? state.nextFest) : run.end) - state.time),
  );
  if (previousStatus !== status) {
    const old = previousStatus;
    previousStatus = status;
    if (status === "won" || status === "live") sound("reward");
    if (status === "live") toast("Festival rush in " + place);
    if (status === "won") toast("Festival bonus · +" + money(run.reward));
    if (status === "offer" && old)
      toast("Next festival · " + place + " in " + remaining);
    saveNow();
    if (view === "festival" && !collapsed && $("#eventStats")) {
      show();
      return;
    }
  }
  const chip = $("#festival");
  chip.hidden = !!draft || (!collapsed && view === "festival");
  chip.dataset.status = status;
  chip.querySelector("span").textContent = prep
    ? place + " · " + remaining
    : (run.won ? "Won" : run.count + "/" + run.goal) + " · " + remaining;
  const stats = $("#eventStats");
  if (stats) {
    stats.innerHTML =
      `<div class="eventScore"><b>${prep ? "Starts in " + remaining : remaining + " left"}</b><strong>${run?.won ? "Paid +" : ""}${money(run?.reward ?? format.rewards[0])}</strong></div>` +
      (prep
        ? ""
        : `<progress value="${run.count}" max="${run.goal}"></progress>`) +
      `<small>${prep ? "Target " + (run?.goal ?? format.goals[0]) : run.count + " / " + run.goal} arrivals · ${Math.round(dist(0, dest))} km · ${connected ? "Hub connected" : "No service from hub"}</small>`;
  }
  const total = $("#bonuses");
  if (total)
    total.textContent =
      "Festival bonuses · " +
      money(state.bonuses) +
      " · Completed specials net " +
      money(
        (state.festivalLedger.revenue || 0) +
          (state.festivalLedger.sales || 0) -
          (state.festivalLedger.cost || 0),
      ) +
      " · Capital projects " +
      money(state.capital) +
      " · Idle service and inspections " +
      money(state.idleCost);
}
const switches = (cmd, title, value) =>
  `<button class="managerLink ${value ? "enabled" : ""}" role="switch" aria-checked="${value}" data-cmd="${cmd}"><span>${title}</span><b>${value ? "On" : "Off"}</b></button>`;
function managerLink() {
  return btn(
    "manager",
    '<span>CEO board</span><b id="boardCount">Review ›</b>',
    "managerLink enabled",
  );
}
let projectSnapshot,
  office = "inbox",
  boardOrigin = "Routes",
  managerOrigin = "route",
  orderOrigin = "Fleet";
function boardHeader() {
  return `<div class="tabs officeTabs">${[
    ["inbox", "Commercial"],
    ["team", "Team"],
    ["engineering", "Operations"],
  ]
    .map(([k, t]) => btn(k, t, office === k ? "on" : ""))
    .join("")}</div>`;
}
function report(r) {
  const a = managerReview(r),
    line = routes[r];
  const shares = [];
  if (line.outboundShare != null || line.returnShare != null)
    shares.push(
      "Inter-route · " +
        money(line.outboundShare || 0) +
        " outbound + " +
        money(line.returnShare || 0) +
        " return",
    );
  if (line.partnerShare != null)
    shares.push("Partner return share · " + money(line.partnerShare));
  return (
    `${money(a.profit)} net · ${a.margin == null ? "—" : a.margin + "%"} margin<br>${a.quality == null ? "No riders yet" : a.quality + "% within 60 min"} · ${a.queue} waiting` +
    shares.map((s) => "<br>" + s).join("")
  );
}
let plan, planOrigin;
function runText(b) {
  const { home, low, high, remaining, total } = b.run,
    s = routes[b.r].stops;
  if (b.run.path) {
    const u = b.run;
    return (
      routes[u.proposer].name +
      " + " +
      routes[u.partner].name +
      " · " +
      name(u.path[0]) +
      " ⇄ " +
      name(routes[u.proposer].stops[u.join]) +
      " ⇄ " +
      name(u.path.at(-1)) +
      " · " +
      remaining +
      " of " +
      total +
      " rounds left"
    );
  }
  return (
    name(s[home]) +
    " ⇄ " +
    name(s[home === low ? high : low]) +
    " · " +
    (total ? remaining + " of " + total + " rounds left" : "Ongoing")
  );
}
function planButton(r = -1) {
  return btn(
    "planRun " + r,
    r < 0 ? "Assign idle buses" : "Plan round trips",
    "action secondary",
    !routes.some((l) => !l.special),
  );
}
function runEditor() {
  const { r, from, to, rounds, picks } = plan,
    line = routes[r],
    s = line.stops;
  const option = (i, text, current) =>
    `<option value="${i}" ${current === i ? "selected" : ""}>${text}</option>`;
  const path = s.slice(Math.min(from, to), Math.max(from, to) + 1);
  if (from > to) path.reverse();
  const choices = runCandidates();
  const shared = plan.proposer != null;
  if (shared) path.unshift(...plan.first.slice(0, -1));
  const track = shared
    ? `<label>Terminal → shared stop → partner<select id="partnerTrack">${partnerTracks(
        plan.proposer,
      )
        .map(({ r: k, from: f, terminal, first }, index) =>
          option(
            index,
            name(first[0]) +
              " → " +
              name(first.at(-1)) +
              " · " +
              routes[k].name,
            k === r && f === from && terminal === plan.terminal ? index : -1,
          ),
        )
        .join("")}</select></label>
 <div class="expense"><b>${routes[plan.proposer].name} proposes</b><small>All outbound fares and 50% of return fares go to ${routes[plan.proposer].name}, which sets fares and pays driving costs. ${line.name} receives the other 50% of return fares.</small></div>`
    : `<label>Route<select id="runRoute">${routes.map((l, i) => (l.special ? "" : option(i, l.name, r))).join("")}</select></label>
 <label>Start<select id="runFrom">${s.map((z, i) => option(i, name(z), from)).join("")}</select></label>`;
  return `<div class="runForm">${track}
 <label>Turn back at<select id="runTo">${s.map((z, i) => ((shared ? plan.ends.includes(i) : validRun(s, from, i)) ? option(i, name(z), to) : "")).join("")}</select></label>
 <small>${shared ? "Passengers can stay aboard through the shared stop." : "Include at least one route endpoint."} Return along the same track, calling again at the stops served outbound.</small>
 <div class="expense"><b>${path.concat(path.slice(0, -1).reverse()).map(name).join(" → ")}</b><small>Track for one round · Service rules apply</small></div>
 <label>Round trips per bus<input id="runRounds" type="number" min="${shared ? 1 : 0}" max="99" inputmode="numeric" value="${rounds}"></label>
 <small>Choose 1–99 to return buses to the idle fleet after the last round${shared ? "." : ", or 0 for ongoing service."}</small>
 <h4>Available buses · ${choices.length}</h4>
 ${
   choices
     .map((b) => {
       const i = buses.indexOf(b);
       return `<label class="runPick"><input type="checkbox" data-pick="${i}" ${picks.has(i) ? "checked" : ""}><span>Bus ${i + 1} · ${models[b.m][0]}<small>${services[b.s][0]} · ${models[b.m][1]} seats${b.reserveRoute != null ? " · Release from " + routes[b.reserveRoute].name : b.base != null ? " · " + name(b.base) : ""}</small></span></label>`;
     })
     .join("") ||
   "<small>Buy a bus or detach one from another route first.</small>"
 }
 ${btn("dispatchRun", "Assign selected buses", "action", !picks.size)}</div>`;
}
function managerPanel() {
  const line = routes[id],
    m = line.manager;
  const reserve = routeSpares(id);
  return `<h3>${line.name}</h3>${officer(m.portrait + 1, m.enabled ? "Route manager" : "Available for appointment")}
 <div class="expense"><b>Reports to CEO · <span id="reviewGrade"></span></b><small id="reviewStats"></small>${m.enabled ? '<small id="actionPlan"></small>' : ""}</div>
 ${planButton(id)}${m.enabled ? (partnerTracks(id).length ? btn("partnerRun " + id, "Plan inter-route trips", "action secondary") : "<small>For inter-route trips, share a stop with another managed route.</small>") : ""}${buses
   .filter(
     (b) =>
       b.run && (b.r === id || b.run.proposer === id || b.run.partner === id),
   )
   .map((b) =>
     row(
       "bus " + buses.indexOf(b),
       "Bus " + (buses.indexOf(b) + 1),
       runText(b),
     ),
   )
   .join("")}
 ${btn("appoint", m.enabled ? "Take manual control" : "Appoint route manager", m.enabled ? "action secondary" : "action")}
 <small>${m.enabled ? "Chooses services, dispatches idle buses and releases excess capacity every 15 minutes. Requests vehicles from you and facilities from Engineering." : "You control dispatch and service. Assign a manager to receive requests."}</small>
 ${
   m.enabled
     ? `<div class="expense"><b id="pettyBalance"></b><small><span id="pettyStats"></span><br>For repairs, servicing, refunds, penalties and relief operations.</small></div>
 ${switches("dynamicFare", "Dynamic premium", m.dynamic)}
 <small id="farePolicy"></small>
 ${btn("manager", "Review CEO approvals ›", "action secondary")}
 ${switches("routeReserve", "Keep up to two spares", keepsSpares(line))}
 <small>Engineering assigns reserves and funds their workshop visits. Managers deploy them for relief and peak demand.</small>
 ${reserve.map((b) => row("bus " + buses.indexOf(b), "Bus " + (buses.indexOf(b) + 1) + " · " + name(b.base), models[b.m][0] + " · " + (b.r < 0 ? "On standby" : statusText(b)))).join("")}
 <h4>Service plan</h4><small id="serviceForecast"></small><p>At turnarounds, managers compare expected seat use, then profit. Below 60% full, buses can wait for the next wave of riders for up to 15 min empty or 8 min with passengers. Express and Luxury can skip low-demand stops. Individual bus overrides still apply.</p>
 <small>${m.skips} stops skipped · ${m.boards} boardings. Quality measures boardings within 60 minutes. Overdue riders still waiting count as missed.</small>
 ${decisions(m)}`
     : ""
 }`;
}
// Stable identifiers keep managers recognisable when another line is deleted.
function officer(index, role) {
  const given = [
    "Ananya",
    "Vikram",
    "Meera",
    "Arjun",
    "Ayesha",
    "Kabir",
    "Nandini",
    "Ravi",
    "Tara",
    "Dev",
    "Isha",
    "Rohan",
    "Leela",
    "Imran",
    "Kavya",
    "Neel",
    "Fatima",
    "Aditya",
    "Riya",
    "Kiran",
  ];
  const family = [
    "Rao",
    "Sen",
    "Das",
    "Nair",
    "Khan",
    "Patel",
    "Iyer",
    "Mishra",
    "Bose",
    "Kapoor",
    "Shah",
    "Reddy",
    "Sethi",
    "Ali",
    "Menon",
    "Joshi",
    "Roy",
    "Singh",
    "Pradhan",
    "Ghosh",
  ];
  const full =
    given[index % given.length] +
    " " +
    family[(index + Math.floor(index / 20) * 7) % 20];
  const female = index % 2 === 0,
    glasses = index % 4 === 1 || index % 5 === 4;
  const bg = [
    "#ffc648",
    "#8bdecf",
    "#f7aeb6",
    "#91cafa",
    "#cebcff",
    "#efb478",
    "#99d4a0",
  ][index % 7];
  const skin = ["#c97a50", "#995236", "#edb282", "#b36b49", "#dd9065"][
    (index * 3) % 5
  ];
  const hair = index === 1 ? "#414452" : index % 3 ? "#30202a" : "#211d30";
  const shirt = [
    "#213a68",
    "#285555",
    "#a63158",
    "#30579e",
    "#5b4285",
    "#704434",
  ][index % 6];
  return `<span class="officer"><svg viewBox="0 0 64 64" aria-hidden="true">
 <rect width="64" height="64" fill="${bg}"/>
 ${female ? `<path fill="${hair}" d="M12 52Q9 4 32 5Q56 4 52 52Z"/>` : ""}
 <path fill="${shirt}" d="M4 67Q6 46 32 46Q58 46 60 67Z"/>
 <path fill="#fff7ea" d="M21 47L32 63L43 47Z"/>
 <path fill="${skin}" d="M25 38H39V49L32 55L25 49Z"/>
 <ellipse cx="32" cy="30" rx="18" ry="6" fill="${skin}"/>
 <rect x="17" y="10" width="30" height="36" rx="15" fill="${skin}"/>
 <path fill="${hair}" d="${female ? "M15 31Q10 6 32 6Q54 6 49 31Q44 20 31 15Q25 23 15 26Z" : "M16 30Q8 7 27 7Q40 1 49 10L46 14Q51 21 47 30L43 17Q30 22 20 18Z"}"/>
 <g stroke="#35232b" stroke-width="1.8" fill="none" stroke-linecap="round"><path d="M22 25q3-2 6-1m8 0q3-1 6 1M26 29v1m12-1v1M28 37q4 4 8 0"/>
 ${glasses ? '<circle cx="25" cy="30" r="5"/><circle cx="39" cy="30" r="5"/><path d="M30 30h4"/>' : ""}</g>
 ${female ? '<circle cx="16" cy="36" r="2" fill="#fff0aa"/><circle cx="48" cy="36" r="2" fill="#fff0aa"/>' : index % 3 ? '<path fill="' + hair + '" d="M25 37Q29 31 32 34Q35 31 39 37L32 36Z"/>' : ""}
 </svg><span><b>${full}</b><small>${role}</small></span></span>`;
}
function debtTime(mins) {
  const t = Math.ceil(mins);
  return (
    Math.floor(t / 1440) +
    "d " +
    Math.floor((t % 1440) / 60) +
    "h " +
    (t % 60) +
    "m"
  );
}
function overdrafts() {
  const debts = debtStatus();
  if (!debts.length) return "";
  return (
    '<div class="notice"><b>Overdraft · 5-day limit</b>' +
    debts
      .map(
        (d) =>
          "<small>" +
          d.label +
          " · " +
          money(-d.balance) +
          " due in " +
          debtTime(d.left) +
          "</small>",
      )
      .join("") +
    "<small>Clear each balance within 120 game hours. Fund the VP for operations debts. Reclaim VP cash or earn fares for CEO debt.</small></div>"
  );
}
function executiveTeam() {
  const lines = routes
    .map((line, r) =>
      line.special
        ? ""
        : row(
            "routeManager " + r,
            officer(line.manager.portrait + 1, line.name),
            report(r),
            line.manager.enabled ? managerReview(r).grade : "Assign",
          ),
    )
    .join("");
  return `<div class="expense">${officer(0, "CEO · You")}<small>Draw routes, approve vehicle purchases and fund Engineering.</small></div>
 ${btn("draw", "+ Draw route")}
 ${row("engineering", officer(1, "VP · Engineering & Maintenance"), "Automatic technical reviews and fleet care")}
 ${planButton()}<h4>Route managers · Direct reports</h4>${lines || "<p>Draw a route to appoint your first manager.</p>"}
 ${switches("reserve", "Keep spares by default", state.manager.reserve)}
 <div class="tradeForm"><label>Company cash floor (₹)<div class="limits"><input id="cashFloor" type="number" min="0" inputmode="numeric" value="${state.manager.floor}">${btn("saveFloor", "Save floor", "action secondary")}</div></label></div>
 <h4>Map stops</h4><div class="switches">${btn("grow", "Auto grow", state.expansion ? "enabled" : "")}${btn("all", "All stops", state.expansion ? "" : "enabled")}</div>${decisions(state.manager)}`;
}
function investmentRow(p) {
  const estimate =
    p.daily == null
      ? ""
      : `<br>Est. ${money(p.daily)}/day net · ${p.payback ? p.payback + "d payback" : "No payback"}<br>Includes ${money(p.dailyUpkeep)}/day upkeep`;
  const why =
    p.hold ||
    (p.manual ? "CEO request" : p.upkeep ? p.reason : "Best return per rupee");
  return row(
    p.bus ? "bus " + buses.indexOf(p.bus) : "city " + p.id,
    (p.upkeep ? "Service · " : "") + p.title + " · " + name(p.id),
    why + estimate,
    money(p.price),
  );
}
function engineeringPanel() {
  const v = engineering(),
    board = companyBoard();
  const units = towns
    .flatMap((t, i) =>
      Object.entries(t.units || {}).map(([kind, u]) =>
        row(
          "city " + i,
          kind + " · " + name(i),
          u.calls +
            " calls · " +
            (state.time - u.last >= 7200
              ? "Service due · awaiting funds"
              : "Ready for dispatch"),
        ),
      ),
    )
    .join("");
  return `<div class="expense">${officer(1, "VP · Engineering & Maintenance")}<small>Reports to CEO · ${v.jobs} completed services</small>
 <div class="orgStats"><span>Knowledge<b>${v.knowledge}/100</b></span><span>Skill<b>${v.skill}/100</b></span><span>Health limit<b>${v.threshold}%</b></span></div></div>
 <h4>Maintenance budget · ${money(v.available)} left</h4>
 <small>${money(v.spent)} spent · ${money(board.need)} additional funding needed. The VP funds facilities automatically. Essential service can overdraw this account.</small>
 ${btn("inbox", "Fund maintenance ›", "action secondary")}
 <h4>Investment review</h4>
 <small>The VP targets payback within ${board.maxDays} days. Estimates use up to three days of stop activity. Automatic builds protect route budgets and one day of upkeep.</small>
 <h4>Pending work · ${board.facilities.length}</h4>
 ${board.facilities.map(investmentRow).join("") || "<small>All work up to date</small>"}
 ${board.buffer ? "<small>" + money(board.buffer) + " reserved for daily upkeep</small>" : ""}
 ${board.held.length ? "<h4>On hold · " + board.held.length + "</h4>" + board.held.map(investmentRow).join("") : ""}
 ${state.manager.works.length ? "<h4>Completed work</h4>" + state.manager.works.map((w) => "<p>" + w + "</p>").join("") : ""}
 <h4>Route petty cash</h4><small>The VP assigns cash by fleet size, wear, demand, trip cost and prior spending. Overdrawn routes get priority.</small>
 ${routes.map((l, r) => (l.manager?.enabled ? row("routeManager " + r, l.name, money(l.manager.allowance - l.manager.usedBudget) + " of " + money(pettyTarget(l)) + " target", l.manager.dynamic ? "Dynamic" : "Fixed") : "")).join("")}
 <p>The VP clears technical proposals when route need plus average skill and knowledge reaches 100. Game days and completed services build experience. Engineering can require earlier servicing for spares and coaches with repeated repairs.</p>
 <h4>Technical recommendations</h4>
 ${board.reviews.map((p) => row("city " + p.id, (upgrades[p.key]?.[0] ?? p.key) + " · " + name(p.id), routes[p.r].name + " · " + p.reason + " · Score " + p.rating, p.approved ? "Feasible" : "Monitoring")).join("") || "<small>No open technical requests.</small>"}
 <h4>Response fleet</h4>${units || "<small>Contract crews cover incidents until you approve dedicated vehicles.</small>"}
 <p>Dedicated units travel at 105 km/h. The VP services each unit every five days for ₹300. Contractors cover unavailable vehicles.</p>
 <h4>Reserve fleet</h4>${routes.map((l, r) => (l.manager?.enabled ? row("routeManager " + r, l.name, routeSpares(r).length + " assigned · " + (keepsSpares(l) ? "Target 2" : "Shared fleet")) : "")).join("") || "<small>No managers assigned.</small>"}`;
}
function commercialRequests(projects) {
  const requests = fleetRequests(),
    total = requests.reduce((n, q) => n + q.total, 0),
    cost = projects.reduce((n, p) => n + p.price, 0);
  const groups = requests
    .map((q) => {
      const line = routes[q.r],
        units = projects.filter((p) => p.lines[0] === q.r);
      if (!q.total && !units.length) return "";
      const review = managerReview(q.r);
      const summary = [
        q.regular && q.regular + " regular",
        q.workshop && q.workshop + " cover",
        q.spares && q.spares + " spare",
      ]
        .filter(Boolean)
        .join(" · ");
      const estimate = forecast(
        lengthOf(line.stops),
        line.premium,
        [{ m: 1, s: 1 }],
        review.wait ?? 30,
        line.stops,
      );
      const purchase = models[1][3];
      return `<div class="expense"><b>${line.name}</b><small>${q.queue} waiting · ${review.margin ?? "—"}% margin · ${review.quality == null ? "No service data" : review.quality + "% on time"}</small>
 ${q.total ? row("order " + q.r, summary, "New or used · " + money(q.total * purchase) + " if all Standard", "Buy " + q.total) : ""}
 ${q.regular ? "<small>Standard Express estimate · " + money(estimate.profit) + " net per trip with 30 potential riders" + (estimate.profit > 0 ? " · pays back in " + Math.ceil(purchase / estimate.profit) + " trips" : "") + "</small>" : ""}
 ${units
   .map(
     (p) =>
       `<p><b>${p.title} · ${name(p.id)}</b><small>${p.reason}${
         p.lines.length > 1
           ? " · Shared with " +
             p.lines
               .slice(1)
               .map((i) => routes[i].name)
               .join(", ")
           : ""
       }</small></p><div class="switches">${btn("project:" + p.code, "Approve " + money(p.price), "enabled", p.price > state.cash - state.manager.floor)}${btn("defer:" + p.code, "Defer 6h", "")}</div>`,
   )
   .join("")}
 <div class="switches">${btn("postpone " + q.r, "Defer orders 6h", "")}${btn("decline " + q.r, "Decline today", "")}</div>
 </div>`;
    })
    .join("");
  return `<h4>Procurement by route</h4>${total ? btn("order -1", "Bulk order · " + total + " buses") : ""}${projects.length ? btn("project:all", "Approve all response vehicles · " + money(cost), "action secondary", cost > state.cash - state.manager.floor) : ""}${groups || "<small>No vehicle requests pending.</small>"}`;
}
let bankOrigin = "manager",
  loanOffer;
const precise = (n) =>
  "₹" +
  n.toLocaleString("en-IN", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
function bankPanel() {
  const b = bankStatus();
  return `<div class="expense"><b>Available credit · ${money(b.available)}</b><small>Limit ${money(b.limit)} · Outstanding ${precise(b.outstanding)}<br>Assets ${money(b.assets)} · ${b.days ? b.days + "-day average" : "Current profit"} ${money(b.avg)}<br>Next midnight · ${precise(b.daily)} due</small></div>
 ${overdrafts()}
 <div class="runForm">
 <label>Loan amount (₹)<input type="number" inputmode="numeric" min="1" id="principal" value="${Math.min(b.available, b.rescue || 10000)}"></label>
 <label>Term<select id="loanTerm"><option value="7">7 days</option><option value="14" selected>14 days</option><option value="30">30 days</option></select></label>
 <label>Use funds<select id="loanMode"><option value="cash">CEO cash</option><option value="rescue" ${b.rescue ? "selected" : ""}>Cover overdrafts</option></select></label>
 <div class="switches">${btn("loanMax", "Maximum", "", !b.available)}${btn("loanRescue", "Cover " + money(b.rescue), "", !b.rescue)}</div>
 <div id="loanQuote" class="expense"></div>${btn("borrow", "Take loan", "action", true)}
 </div>
 <small>Payments leave CEO cash at midnight before VP funding, even below your cash floor. Negative balances start the five-day bankruptcy clock.</small>
 ${state.bank.last?.amount ? "<small>Last midnight · " + precise(state.bank.last.amount) + " paid including " + precise(state.bank.last.interest) + " interest</small>" : ""}
 <h4>Active loans · ${state.bank.loans.length}</h4>
 ${state.bank.loans.map((l) => `<div class="expense"><b>Loan #${l.id} · ${precise(l.balance)} left</b><small>${l.left} of ${l.term} payments remaining · ${(l.rate * 100).toFixed(2)}% daily<br>Next instalment ${precise(l.left === 1 ? l.final : l.emi)}</small>${btn("payLoan " + l.id, "Pay off " + precise(l.balance), "action secondary", l.balance > state.cash - state.manager.floor)}</div>`).join("") || "<small>No outstanding loans.</small>"}
 <p>Early payoff saves future interest and respects your cash floor.</p>
 <details class="schedule"><summary>How credit works</summary><p>Credit starts at half of fleet resale value and discounted site and response assets, adjusted by three days of average profit after interest. The bank uses up to seven completed days, or current profit on day one. Limits range from 20% to 100% of assets, rounded down to ₹100. Daily rates are fixed at signing, from 0.30% for profitable companies to 0.60% for losses.</p></details>`;
}
function refreshLoan() {
  const b = bankStatus(),
    amount = $("#principal").valueAsNumber,
    term = Number($("#loanTerm").value);
  const q = loanQuote(amount, term),
    button = panel.querySelector('[data-cmd="borrow"]');
  loanOffer = q;
  button.disabled = !q;
  button.textContent = q ? "Borrow " + money(amount) : "Take loan";
  $("#loanQuote").innerHTML = q
    ? `<b>${precise(q.emi)} per day · ${term} days</b><small>${(q.rate * 100).toFixed(2)}% daily on outstanding principal<br>Total interest ${precise(q.interest)} · Total repayment ${precise(q.total)}<br>Final payment ${precise(q.final)} · All loans next midnight ${precise(b.daily + q.emi)}</small><small>${$("#loanMode").value === "rescue" ? "CEO first, then VP and overdrawn routes. " + (amount < b.rescue ? money(b.rescue - amount) + " still needed." : "Surplus stays with CEO.") : "Funds go to CEO cash for purchases or transfers."}</small>${b.avg < b.daily + q.emi ? "<small class='danger'>Daily payments exceed recent earnings.</small>" : ""}`
    : b.available
      ? "Enter a whole rupee amount up to " + money(b.available) + "."
      : "No unused credit. Grow earnings or acquire assets to qualify.";
}
function tripRequests(orders) {
  if (!orders.length) return "";
  return (
    "<h4>Inter-route requests · " +
    orders.length +
    "</h4>" +
    orders
      .map(
        (q) => `
 <div class="expense"><b>${routes[q.owner].name} with ${routes[q.host].name}</b>
 <small>${q.path.map(name).join(" → ")} and back<br>${models[q.model][0]} · ${services[q.s][0]} · up to ${q.trips} ${q.trips === 1 ? "round" : "rounds"}</small>
 <span class="ledger">Projected onward load<b>${q.projected[0]}%</b>Return load<b>${q.projected[1]}%</b>Net per round after split<b class="gain">${money(q.gain)}</b></span>
 <small>${routes[q.owner].name} covers running costs and keeps all onward fares. Return fares split equally. The manager stops after a break-even or losing round.</small>
 <div class="switches">${btn("approveTrip " + q.id, "Approve", "enabled")}${btn("declineTrip " + q.id, "Decline", "")}</div>
 <small>Expires in ${duration(q.expires - state.time)} · Uses an idle coach on approval</small></div>`,
      )
      .join("")
  );
}
function tripReport(r, compact) {
  const entries = state.linkBooks.filter((q) => q.owner === r || q.host === r);
  if (!entries.length) return "";
  const net = (q) => (q.owner === r ? tripNet(q) : q.shared);
  const sum = entries.reduce((v, q) => v + net(q), 0);
  const done = entries.reduce((v, q) => v + q.done, 0);
  const title = `<strong>Inter-route trips · ${done} ${done === 1 ? "round" : "rounds"} completed</strong>`;
  const profit = (v) =>
    `<b class="${v < 0 ? "danger" : "gain"}">${precise(v)}</b>`;
  function details(q) {
    const owner = q.owner === r;
    const load = (d) =>
      q.seatKm[d]
        ? Math.round((100 * q.passengerKm[d]) / q.seatKm[d]) + "%"
        : "—";
    return `<small><strong>${owner ? "Operating with " : "Partner for "}${q.names[owner ? 1 : 0]}</strong> · ${q.status} · ${q.done}/${q.total}${q.partial ? " · since upgrade" : ""}<br>${q.path.map(name).join(" → ")} · ${models[q.model][0]}</small>
 <span class="ledger">Onward occupancy<b>${load(0)}</b>Return occupancy<b>${load(1)}</b>
 Onward fares<b>${precise(q.fares[0])}</b>Return fares<b>${precise(q.fares[1])}</b>
 ${owner ? "Shared with partner" : "Share received"}<b>${precise(q.shared)}</b>
 Running cost${owner ? "" : " paid by operator"}<b>${precise(q.running)}</b>
 ${owner && q.other ? "Other costs<b>" + precise(q.other) + "</b>" : ""}
 <strong>Route net profit</strong>${profit(net(q))}</span>
 ${owner && q.last != null ? "<small>Last round · " + precise(q.last) + " net</small>" : ""}`;
  }
  return (
    `<span class="ledger" data-inter>${title}${profit(sum)}</span>` +
    (compact
      ? "<small>Open route for occupancy and fare sharing</small>"
      : `<small>Included in route totals. Occupancy is weighted by distance. The proposing route pays crew and running costs.</small>` +
        entries.reverse().slice(0, 5).map(details).join("") +
        (entries.length > 5
          ? "<small>Latest five batches shown. Total includes all batches.</small>"
          : ""))
  );
}
function approvalPanel() {
  const { need, projects, room, facilities, pettyNeed, buffer, interRoute } =
    companyBoard();
  projectSnapshot = new Set(projects.map((p) => p.code));
  const m = state.manager,
    cash = treasury(),
    d = m.report;
  return `${overdrafts()}<div class="expense">${officer(0, "CEO · You")}<b>Company cash · ${money(cash.total)}</b>
 <div class="orgStats"><span>CEO<b>${money(state.cash)}</b></span><span>VP E&M<b>${money(cash.vp)}</b></span><span>Routes<b>${money(cash.wallets)}</b></span></div></div>
 ${d ? `<div class="expense"><b>Day ${d.day} close · ${money(d.change)} cash change</b><small>CEO cash after loan payments ${money(d.closing)} · ${money(d.transfer)} transferred<br>VP work ${money(d.spent)} · ${d.requests} vehicles requested · Funding gap ${money(d.need)}</small></div>` : ""}
 ${btn("bank", "Bank · " + money(bankStatus().available) + " available", "action secondary")}
 ${tripRequests(interRoute)}
 <h4>VP budget request · ${money(need)}</h4>
 <div class="expense"><small>${facilities.length} jobs · ${money(pettyNeed)} route top-ups${buffer ? " · " + money(buffer) + " upkeep reserve" : ""} · ${money(room)} available above floor</small>
 <div class="tradeForm"><div class="limits"><label>Transfer (₹)<input type="number" min="1" inputmode="numeric" id="allocation" placeholder="${Math.min(room, need)}"></label>${btn("grant -1", "Fund VP", "action", !room)}</div></div>
 <div class="switches">${btn("reclaim", "Reclaim VP cash", "", cash.vp <= 0)}${btn("engineering", "View operations", "")}</div>
 <small>Enter a transfer amount or leave blank to fund the shortfall or reclaim all unspent VP cash.</small></div>
 <details class="schedule" id="fundingPolicy"><summary>Midnight transfer · ${m.rate}%</summary>
 <div class="tradeForm"><label>Share above cash floor (%)<input id="dailyRate" type="number" inputmode="numeric" min="0" max="50" value="${m.rate}"></label>
 <label>VP balance cap (₹)<input id="vpCap" type="number" inputmode="numeric" min="0" value="${m.cap}"></label>
 <label>CEO cash floor (₹)<input id="policyFloor" type="number" inputmode="numeric" min="0" value="${m.floor}"></label></div>
 <small>0–50% of closing CEO cash above the floor. The cap applies to automatic transfers only.</small>
 ${btn("saveFunding", "Save funding policy")}</details>
 ${!routes.some((l) => l.manager?.enabled) ? row("team", "Assign route managers", "Open the team roster or create a route") : ""}
 ${commercialRequests(projects)}`;
}
function overview() {
  return (
    boardHeader() +
    (office === "team"
      ? executiveTeam()
      : office === "engineering"
        ? engineeringPanel()
        : approvalPanel())
  );
}
function decisions(m) {
  return (
    "<h4>Recent decisions</h4>" +
    (m.log
      .map(
        (e) =>
          `<div class="expense"><b>${e.route} · ${e.model}</b><small>Day ${1 + Math.floor(e.time / 1440)} · ${String(Math.floor(e.time / 60) % 24).padStart(2, "0")}:${String(Math.floor(e.time % 60)).padStart(2, "0")} · ${e.reason}</small></div>`,
      )
      .join("") || "<small>No automatic moves yet.</small>")
  );
}
function extensions(stop) {
  return routes
    .flatMap((line, r) => {
      if (line.special || line.stops.includes(stop)) return [];
      const s = line.stops;
      const front = dist(s[0], stop) < dist(s.at(-1), stop);
      const stops = front ? [stop, ...s] : [...s, stop];
      return [
        { r, line, stops, end: front ? s[0] : s.at(-1), fee: permit(stops, s) },
      ];
    })
    .sort((a, b) => a.fee - b.fee);
}
function notifyStop(opened) {
  clearTimeout(timer);
  const toastEl = $("#toast");
  toastEl.innerHTML = `<button type="button">${name(opened.id)} opened near ${name(opened.parent)} · View →</button>`;
  toastEl.firstElementChild.onclick = () => {
    clearTimeout(timer);
    toastEl.textContent = "";
    if (draft) {
      fit([opened.id]);
      return;
    }
    act("city", opened.id);
  };
  timer = setTimeout(() => (toastEl.textContent = ""), 12000);
}

function growthPanel() {
  if (!state.expansion) return "";
  const count = openCities().length;
  const { progress, latest } = state.expansion;
  const complete = count === cities.length;
  const goal = expansionGoal();
  if (view === "Routes" && routes.length) {
    return `<div id="expansion" class="expansionSummary"><b>${count} of ${cities.length} stops open</b>${complete ? "" : ` · Next stop ${progress}/${goal} pts`}${latest ? btn("city " + latest.id, "Newest stop · " + name(latest.id) + " →", "newStop") : ""}</div>`;
  }
  return (
    `<div class="expense" id="expansion"><b>${count} of ${cities.length} stops open</b>${complete ? "" : `<small>Next stop · ${progress}/${goal} growth point${goal === 1 ? "" : "s"}</small><progress class="battery" value="${progress}" max="${goal}"></progress><small>Every 6 hours, earn a point for each town that grows. Meet its arrival target and keep waits short.</small>`}</div>` +
    (latest
      ? row(
          "city " + latest.id,
          "Newest stop · " + name(latest.id),
          "Opened near " + name(latest.parent),
        )
      : "")
  );
}
let orderLimit = 0;
function show(next = view, index = id) {
  if (next === "routeManager" && view !== next)
    managerOrigin =
      view === "manager"
        ? "manager"
        : view === "Fleet" || view === "order"
          ? "Fleet"
          : "route";
  if (view !== next || id !== index) panel.scrollTop = 0;
  view = next;
  id = index;
  let root = ["Routes", "Fleet", "P&L", "Economy"].includes(view),
    r = routes[id],
    b = buses[id],
    t = towns[id],
    html = "",
    title = view;
  if (root) {
    title = icon("network") + "My network";
    html =
      '<div class="tabs">' +
      ["Routes", "Fleet", "P&L", "Economy"]
        .map((n) => btn(n, n, n === view ? "on" : ""))
        .join("") +
      "</div>";
    if (view === "Routes")
      html +=
        (routes.length ? "" : emptyNetwork()) +
        managerLink() +
        growthPanel() +
        "<div>" +
        routes
          .map(({ name, color, stops: s }, i) =>
            row(
              "route " + i,
              `<i class="line" style="--c:${color}"></i>${name}`,
              range(s) +
                "<br>" +
                s.length +
                " stops &nbsp;·&nbsp; " +
                Math.round(lengthOf(s)) +
                " km &nbsp;·&nbsp; " +
                fleet(i).length +
                " bus" +
                (fleet(i).length !== 1 ? "es" : "") +
                demandLine(i),
              fleet(i).length ? coach(fleet(i)[0].m, color) : "",
            ),
          )
          .join("") +
        "</div>" +
        btn("draw", icon("plus") + " Draw route") +
        btn("reset", "Reset game", "quiet");
    if (view === "Fleet")
      html +=
        managerLink() +
        planButton() +
        '<div id="busRequests"></div>' +
        '<div class="fleetShop">' +
        btn("buy -1", "+ Buy new bus", "action") +
        btn("market", "Used bus market", "action secondary") +
        "</div>" +
        (fleet(-1).length
          ? "<h4>Idle · " +
            fleet(-1).length +
            "</h4>" +
            fleet(-1)
              .map((b) => busrow(b))
              .join("")
          : "") +
        (!routes.length
          ? emptyNetwork() + btn("draw", "Draw route")
          : (buses.length > fleet(-1).length
              ? "<h4>Assigned · " + (buses.length - fleet(-1).length) + "</h4>"
              : "") +
            buses.map((b, i) => (b.r === -1 ? "" : busrow(b, i))).join(""));
    if (view === "P&L")
      html +=
        '<div class="expense" id="cashBreakdown"></div>' +
        btn("bank", "Bank · Loans & repayments", "action secondary") +
        "<h4>Operating results · includes festival specials</h4><p>Fares are collected at boarding. Running costs accrue per kilometre. Fares reflect refunds and storm losses. Vehicle purchases and resale proceeds are excluded.</p><div data-account='all'></div><small id='bonuses'></small>" +
        routes
          .map((line, i) =>
            btn(
              "route " + i,
              `<span><i class="line" style="--c:${line.color}"></i>${line.name}<span data-account="${i}"></span></span>`,
              "row",
            ),
          )
          .join("");
    if (view === "Economy")
      html +=
        growthPanel() +
        "<p>More developed towns attract more visitors. Select a town to see its arrival target and investments.</p>" +
        openCities()
          .map(({ id: i, name }) =>
            row(
              "city " + i,
              name,
              sector(i) +
                " · " +
                tier(i) +
                "<br>" +
                towns[i].q.length +
                " waiting · " +
                routes.filter((r) => r.stops.includes(i)).length +
                " routes<br>" +
                goalText(i),
              "<b>" + Math.round(towns[i].dev) + "/100</b>",
            ),
          )
          .join("");
  }
  if (view === "manager") {
    title = "CEO board";
    html = overview();
  }
  if (view === "runPlan") {
    title = "Round trips";
    html = runEditor();
  }
  if (view === "routeManager") {
    title = "Route manager";
    html = managerPanel();
  }
  if (view === "extensions") {
    title = "Extend to " + name(id);
    html =
      "<p>Choose a route to preview the nearest extension. You can reorder the stops before saving.</p>" +
      extensions(id)
        .map(({ line, r, end, fee }) =>
          row(
            "extend " + r,
            `<i class="line" style="--c:${line.color}"></i>${line.name}`,
            name(end) +
              " → " +
              name(id) +
              " · " +
              Math.round(dist(end, id)) +
              " km",
            money(fee),
          ),
        )
        .join("");
  }
  if (view === "pricing") {
    title = "Route fare";
    html =
      "<b>" +
      r.name +
      "</b>" +
      (r.manager?.enabled && r.manager.dynamic
        ? "<small>Applying a manual fare pauses dynamic pricing. Resume it in Route manager.</small>"
        : "") +
      fareEditor() +
      btn("saveFare", "Apply fare") +
      '<div id="observed"></div><p>Better service makes higher fares more attractive. Long waits reduce willingness to pay. The route premium is added to each vehicle and service rate.</p>';
  }
  if (view === "bank") {
    title = "Company bank";
    html = bankPanel();
  }
  if (view === "alerts") {
    title = "Service alerts";
    html =
      '<div id="alertList"></div><p>Through buses skip closed stops. Buses wait at closed terminals. Rain and fog slow traffic. Buses serve open stops up to the roadblock. One fire dispatch costs ₹300 plus ₹15 per km to the scene. Refunds depend on time to first help. A 60-minute wait costs 50% of fares or 40% with both a terminal and maintenance bay on the route.</p>';
  }
  if (view === "festival") {
    title = "Festival challenge";
    html = festivalPanel();
  }
  if (view === "route" && r.special) {
    title = r.name;
    html =
      '<div id="alertList"></div><p>Temporary festival service · ' +
      range(r.stops) +
      "</p>" +
      btn("festival", "Festival specials") +
      `<div data-account="${id}"></div>` +
      fleet(id)
        .map((b) => busrow(b))
        .join("");
  } else if (view === "route") {
    title = r.name;
    html =
      '<div id="alertList"></div>' +
      "<p>" +
      Math.round(lengthOf(r.stops)) +
      " km · " +
      r.stops.length +
      " stops · " +
      fleet(id).length +
      " bus" +
      (fleet(id).length === 1 ? "" : "es") +
      demandLine(id) +
      "</p>" +
      tripTerrain(r.stops) +
      btn("pricing", "Set fare · " + fleetRate(fleet(id), r.premium)) +
      (r.special ? "" : planButton(id)) +
      btn("edit", "Edit route", "action secondary") +
      `<div data-account="${id}"></div><small id="interval"></small>` +
      '<div class="switches">' +
      btn(
        "spacing",
        "Spacing " + (r.spacing === false ? "off" : "on"),
        r.spacing === false ? "" : "enabled",
      ) +
      btn(
        "routeManager " + id,
        r.manager.enabled ? "Route manager · Review" : "Assign route manager",
        r.manager.enabled ? "enabled" : "",
      ) +
      "</div>" +
      r.stops
        .map((i) =>
          row(
            "city " + i,
            name(i),
            `<span data-stop="${i}"></span> waiting for this line` +
              (towns[i].transfer ? " · Interchange" : ""),
          ),
        )
        .join("") +
      fleet(id)
        .map((b) => busrow(b))
        .join("") +
      (fleet(-1).some(availableIdle)
        ? btn(
            "idle " + id,
            "Assign idle bus · " +
              fleet(-1).filter(availableIdle).length +
              " available",
            "action secondary",
          )
        : "") +
      btn("buy " + id, "+ Add bus") +
      (routes.length > 1
        ? btn("bring " + id, "Move bus here", "action secondary")
        : "") +
      btn("delete", "Delete route", "quiet danger");
  }
  if (view === "city") {
    title = name(id);
    html =
      '<div id="alertList"></div>' +
      "<p>" +
      cities[id].state +
      " · " +
      { R: "Residential", B: "Trading", T: "Tourist" }[cities[id].type] +
      (id === 0 ? " · Home hub" : "") +
      "</p>" +
      (extensions(id).length
        ? btn("extensions", "Extend existing route here")
        : "") +
      '<div id="live"></div>' +
      btn(
        "transfer",
        !id
          ? "Hub interchange"
          : t.transfer
            ? "Disable interchange"
            : t.requests?.includes("interchange")
              ? "Interchange · VP pending"
              : "Request interchange · " + money(interchangeFee(id)),
        "action",
        !id || t.requests?.includes("interchange"),
      ) +
      "<p>Engineering funds facility requests from its maintenance budget. Passengers can switch routes here. The fee applies each time you enable it. No refund for disabling.</p>" +
      routes
        .map((r, i) =>
          r.stops.includes(id) ? row("route " + i, r.name, range(r.stops)) : "",
        )
        .join("") +
      (canStart(id)
        ? btn("start " + id, "Draw route from here", "action secondary")
        : "") +
      investmentMenu(id);
  }
  if (view === "idle") {
    title = "Assign idle bus";
    html =
      "<b>" +
      r.name +
      "</b>" +
      demandLine(id) +
      "<p>Select a bus to dispatch at no cost.</p>" +
      idleChoices("take");
  }
  if (view === "copy") {
    title = "Duplicate bus";
    html =
      coach(b.m, routes[b.r].color) +
      "<h3>" +
      models[b.m][0] +
      " · " +
      services[b.s][0] +
      "</h3><b>" +
      routes[b.r].name +
      "</b><p>" +
      description(b.m, b.s, routes[b.r]) +
      "<br>" +
      money(models[b.m][3]) +
      " per bus</p><label>Additional buses<input type=number inputmode=numeric min=1 step=1 value=1 id=quantity></label><p id=quote></p>" +
      btn("purchase", "Buy copies");
  }
  if (view === "market") {
    title = "Used bus market";
    html = market();
  }
  if (view === "calls") {
    title = "Bus " + String(id + 1).padStart(2, "0") + " · Stop plan";
    html =
      '<div class="callKey"><b>Stopping</b><b>Skipping</b><button data-cmd="resetCalls">Reset to Auto</button></div>' +
      "<small>Applies both ways until reassigned. Auto follows service and demand. Booked drop-offs and required stops take priority.</small>" +
      routes[b.r].stops
        .map(
          (
            stop,
            at,
          ) => `<div class="callRow" data-station="${stop}"><div><b>${name(stop)}</b><small></small></div>
    <div role="group" aria-label="${name(stop)}">${["Auto", "Stop", "Skip"].map((key) => `<button data-cmd="call${key} ${stop}" aria-pressed="${(b.calls?.[stop] ?? "auto") === key.toLowerCase()}">${key}</button>`).join("")}</div></div>`,
        )
        .join("");
  }
  if (view === "bus") {
    title = "Bus " + String(id + 1).padStart(2, "0");
    html =
      coach(b.m, routes[b.r]?.color) +
      "<h3>" +
      models[b.m][0] +
      "</h3>" +
      (b.reserveRoute == null
        ? ""
        : row(
            "routeManager " + b.reserveRoute,
            "Route spare · " + routes[b.reserveRoute].name,
            b.duty ? statusText(b) : "Based at " + name(b.base),
          )) +
      (b.r < 0
        ? ""
        : '<div class="callKey"><b>Stopping</b><b>Skipping</b>' +
          (b.special || b.relief
            ? ""
            : '<button data-cmd="calls">Edit stops ›</button>') +
          "</div>") +
      garage(b) +
      '<div id="live"></div><label>Onboard service' +
      options(
        "service",
        services.map(([name], i) => [
          name + " · +" + rate(serviceFees[i]) + "/km",
        ]),
        b.s,
      ) +
      "</label><p>" +
      description(b.m, b.s, routes[b.r]) +
      "</p>" +
      (busy(b) || b.special || b.relief || b.terminal != null
        ? ""
        : b.r === -1
          ? routes.length
            ? btn("move", "Assign to route")
            : btn("draw", "Draw route")
          : row("route " + b.r, routes[b.r].name, range(routes[b.r].stops)) +
            btn("copy", "Duplicate bus") +
            btn("follow " + id, "Follow bus", "action secondary") +
            (b.pending != null
              ? btn(
                  "cancelMove",
                  b.pending === -1
                    ? "Cancel detachment"
                    : "Cancel move to " + routes[b.pending].name,
                  "action secondary",
                )
              : (routes.length > 1 && canMove(b)
                  ? btn("move", "Move to another route", "action secondary")
                  : "") +
                btn("detach", "Detach to fleet", "action secondary") +
                (fleet(b.r).length === 1
                  ? "<p>Detaching the last bus pauses this route.</p>"
                  : "")));
  }
  if (view === "move") {
    title = (b.r === -1 ? "Assign bus " : "Move bus ") + (id + 1);
    html =
      "<p>From " +
      (routes[b.r]?.name ?? "idle fleet") +
      ". " +
      moveHint +
      "</p>" +
      routes
        .map((route, i) =>
          i === b.r || route.special
            ? ""
            : row("send " + i, route.name, range(route.stops) + demandLine(i)),
        )
        .join("");
  }
  if (view === "bring") {
    title = "Move bus here";
    const choices = buses
      .map((bus, i) =>
        bus.r === -1 || bus.r === id || !canMove(bus)
          ? ""
          : row(
              "take " + i,
              "Bus " + (i + 1) + " · " + models[bus.m][0],
              routes[bus.r].name + loadLine(i) + demandLine(bus.r),
              coach(bus.m, routes[bus.r].color),
            ),
      )
      .join("");
    html =
      "<b>" +
      r.name +
      "</b>" +
      demandLine(id) +
      "<p>" +
      moveHint +
      " Each route keeps one bus.</p>" +
      (choices || "<p>No spare buses available.</p>") +
      btn("buy " + id, "+ Add bus");
  }
  if (view === "edit") {
    title = "Edit route";
    html =
      "<b>" +
      r.name +
      "</b><p>Tap a city to append it. Select + beside a stop to insert after it. Use the arrows to reorder.</p>" +
      draft
        .map(
          (stop, k) =>
            `<div class="stop"><b>${name(stop)}</b>${btn("up " + k, "↑", "", !k)}${btn("down " + k, "↓", "", k === draft.length - 1)}${btn("insert " + k, "+", insert === k ? "enabled" : "")}${btn("remove " + k, "×", "danger")}</div>`,
        )
        .join("") +
      (insert != null
        ? "<p>Choose a city after " + name(draft[insert]) + "</p>"
        : "") +
      "<p>" +
      Math.round(lengthOf(draft)) +
      " km · Extension permit " +
      money(permit(draft, r.stops)) +
      " · Buses restart at nearby stops. Unreachable trips are cancelled.</p>" +
      tripTerrain(draft) +
      btn("apply", "Save route", "action", draft.length < 2) +
      btn("back", "Cancel", "quiet");
  }
  if (view === "draw") {
    title = "Draw route";
    html =
      "<p>Tap cities in order. Start at " +
      cities[0].name +
      " or any connected city. Drag the map to pan.</p><b>" +
      (draft.map(name).join(" → ") || "Choose a starting stop") +
      "</b><p>" +
      draft.length +
      " stops · " +
      Math.round(lengthOf(draft)) +
      " km · Permit " +
      money(permit(draft)) +
      "</p>" +
      tripTerrain(draft) +
      btn("undo", "Undo last stop", "action secondary", !draft.length) +
      btn("setup", "Choose bus →", "action", draft.length < 2);
  }
  if (view === "order") {
    title = "Bulk purchase";
    html = `<b>${r?.name ?? "All managed routes"}</b>
      <div class="switches">${btn("newOrder", "New buses", usedOrder ? "" : "enabled")}${btn("usedOrder", "Second-hand", usedOrder ? "enabled" : "")}</div>
      ${
        usedOrder
          ? `<div class="tradeForm"><div class="limits">
      <label>Min. health (%)<input type="number" min="0" max="100" step="1" inputmode="numeric" id="usedHealth" value="${usedHealth}"></label>
      <label>Budget (₹)<input type="number" min="0" step="1" inputmode="numeric" id="usedBudget" placeholder="Available cash" value="${usedBudget}"></label></div></div>`
          : `
      <label>Vehicle${options(
        "model",
        models.map(([name, seats, , price]) => [
          name + " · " + seats + " seats · " + money(price),
        ]),
        model,
      )}</label>
      ${coach(model, r?.color)}`
      }
      <label>Service${options(
        "service",
        services.map(([name], i) => [
          name + (i ? " · 24 hours" : " · 06:00–18:00"),
        ]),
        service,
      )}</label>
      <label>Order up to<select id="batchSize">${Array.from(
        { length: orderLimit },
        (_, i) => i + 1,
      )
        .map(
          (n) =>
            '<option value="' +
            n +
            '" ' +
            (n === orderQty ? "selected" : "") +
            ">" +
            n +
            (n === 1 ? " bus" : " buses") +
            "</option>",
        )
        .join("")}</select></label>
      <div class="expense" id="orderQuote"></div>
      ${btn("placeOrder", "Buy buses", "action", true)}
      <small>Passenger service first, then workshop cover and spares. ${usedOrder ? "Used stock refreshes at midnight." : "All buses use the selected model and service."}</small>
      ${r ? btn("routeManager " + id, "Route manager ›", "quiet") : ""}`;
  }
  if (view === "setup" || view === "buy") {
    title = view === "setup" ? "Launch route" : "Buy bus";
    const managerLaunch = !!draft;
    let cost = models[model][3] + permit(draft);
    html =
      (draft
        ? "<b>" + draft.map(name).join(" → ") + "</b>" + tripTerrain(draft)
        : '<label>Assignment<select id="assignment"><option value="-1" ' +
          (id === -1 ? "selected" : "") +
          ">Idle fleet · Spare bus</option>" +
          routes
            .map((route, i) =>
              route.special
                ? ""
                : '<option value="' +
                  i +
                  '" ' +
                  (id === i ? "selected" : "") +
                  ">" +
                  route.name +
                  "</option>",
            )
            .join("") +
          "</select></label>") +
      (managerLaunch
        ? `<div class="expense"><b>Route manager</b><small>You approve the route. Its manager can start with an idle bus or request a purchase from the CEO board.</small><small id="launchPick"></small>${btn("launchManaged", "Assign manager · " + money(permit(draft)) + " permit", "action", state.cash < permit(draft))}</div><h4>Or choose the first bus</h4>`
        : "") +
      "<label>Vehicle" +
      options(
        "model",
        models.map(([name], i) => [
          name + " · " + rate(vehicleRates[i]) + "/km",
        ]),
        model,
      ) +
      "</label>" +
      coach(model, draft ? undefined : routes[id]?.color) +
      "<label>Service" +
      options(
        "service",
        services.map(([name], i) => [
          name + " · +" + rate(serviceFees[i]) + "/km",
        ]),
        service,
      ) +
      "</label><p>" +
      description(model, service, draft ? null : r) +
      (isElectric(model)
        ? "<br>360 km battery · Fast charging costs ₹2 per km of range restored at the hub and charging stations. Mobile recharge costs ₹650."
        : "") +
      (draft
        ? "<br>Bus " +
          money(models[model][3]) +
          " · Permit " +
          money(permit(draft))
        : "") +
      "</p>" +
      (!draft && id === -1
        ? "<p>Keep this bus idle at no running cost. It can automatically cover workshop visits, breakdowns and accidents.</p>"
        : expense(draft ?? r.stops, model, service)) +
      (draft ? fareEditor() : "") +
      btn(
        "confirm",
        (draft ? "Launch" : id === -1 ? "Buy for fleet" : "Buy") +
          " · " +
          money(cost),
        "action",
        state.cash < cost,
      ) +
      (state.cash < cost ? "<p>Insufficient balance</p>" : "");
  }
  if (view === "setup" && fleet(-1).some(availableIdle))
    html += "<h4>Or launch with an idle bus</h4>" + idleChoices("reuse");
  if (view === "help") {
    title = "How to play";
    html =
      "<p>Start in " +
      cities[0].name +
      ". Passengers pay when they board, based on the route fare and distance to their next drop-off. Transfers pay for the next ride when boarding again. Aim for 1,000 completed trips.</p><b>Build your network</b><p>Draw a route by tapping stops. Buy a bus to launch a two-way line. Larger nodes generate more riders. Request an interchange at a shared stop to enable transfers. Fund Engineering on the CEO board for facilities and spare maintenance. You approve all vehicle purchases.</p><b>Read demand</b><p>Small shapes show waiting riders by destination type and next route color. The number shows the full queue. A bar beside each bus shows occupied seats. Open a route to buy or move a bus.</p><b>Manage service</b><p>Express runs faster. Each ticket includes a vehicle base, a service fee and your route premium per kilometre. Luxury and dining improve fare acceptance at higher cost. Add buses to reduce queues. New permits cost ₹1,500 plus ₹25/km. Extensions cost ₹25 per added km. Permits are nonrefundable. Staff cost ₹120/hour per assigned bus, including waits. Tickets round to ₹5 with a ₹10 minimum. Riders may wait for cheaper service. Select a bus to buy matching copies or detach it after drop-offs. Idle buses have no running costs. Assign one from Fleet to resume a paused route.</p><b>Plan service</b><p>Morning rush runs 07–10 and evening rush 16–19. Tourist demand rises on days six and seven of each week. Demand shows queues. P&amp;L tracks operating results since this update. Spacing holds bunched buses at terminals. Open the CEO board under Routes to approve budgets, vehicles and projects. The Engineering VP handles technical decisions. Local and Dining serve every stop. Express adds group pickups of five or more to major cities. Luxury adds tourist stops to major cities. Both always serve endpoints, terminals, transfers, booked drop-offs and riders waiting an hour.</p><b>Service alerts</b><p>Temporary closures stop pickups and drop-offs in the affected town. Onboard passengers stay for the next open visit. Buses cannot start or finish at closed towns. Through buses skip them. Buses wait outside closed terminals. Rain and fog slow traffic and increase accident risk. Thunderstorms close one stretch. Buses run to the last reachable stop. Fire dispatch costs ₹300 plus ₹15 per km once per incident. Onboard refunds depend on the wait for help. Tap the alerts button to inspect disruptions and substitute buses.</p><b>Fleet care</b><p>Open a bus and select Auto service to schedule by distance or health. Service is due after 10,000 km or 5 days, whichever comes first. Auto service can book earlier. Buy new spares under Fleet with Idle fleet selected. Idle buses automatically cover workshop visits, accidents and breakdowns. Terminals do not include buses. Pin an idle bus to a terminal manually, or enable reserves under Route manager. Up to two idle coaches wait at open stops chosen for quick response. The fastest available spare responds first. Zoom in to see passenger counts and boarding receipts. They return to the fleet after drop-offs. Mileage permanently affects condition. Overdue buses break down more often. A breakdown or accident refunds more of the remaining fare the longer riders wait for a crew or spare. After 60 minutes the base refund is 50%. Each maintenance bay or terminal type on the line cuts refunds by 10%, capped at 20%. An extra penalty is 20% of the actual refund. A repair van from the nearest maintenance bay travels to a breakdown, then works for 75 game minutes and charges ₹700 plus 4.5% of the new price. Accidents also refund tickets with the same penalty. An ambulance responds from the nearest depot. Repairs take 180 minutes after arrival and cost ₹1,500 plus 8% of new price. Scheduled service takes 90 minutes, or 45 with a maintenance bay on the line. Riders finish before service. Detach buses to sell them or buy pre-owned vehicles under Fleet.</p><p>Electric variants have 360 km of range and earn a 15% bonus on paid boardings at the same ticket price. Normal running costs including fast charging are half those of the equivalent conventional model before service, terrain and staff. A bolt identifies electric buses. Power outages pause charging at one station. Mobile vans leave powered stations, and interrupted charging resumes automatically. They top up automatically at the hub and charging stations below half charge or before a leg that exceeds remaining range. Running out on the road triggers a ₹650 mobile charge and 100 minutes of charging after the van arrives from the nearest charging station. The hub provides both services. Fire trucks block roads during thunderstorms and station floods.</p><b>Town development</b><p>New networks start with six stops. At each six-hour review, growth earns points toward opening a nearby stop. Check Routes or Economy to find the latest stop. Zoom in for facility icons beside stops. Tap a stop to match the symbols under Station investments. Interchanges cost ₹3,000 plus ₹1,000 per city size level. Growth reviews run every six hours. Towns become cities at 65 development and metropolises at 85. University, industrial, tourist and business districts each attract riders at different times.</p><b>Operating costs</b><p>Open stretches on legs of 75 km or longer use highways. Terrain affects average speed and running cost in proportion to distance. Tolls are paid at each crossing in either direction. Depot and charger discounts apply from the departure stop.</p><b>Festival challenges</b><p>Festivals rotate automatically. Tap the flag to reserve idle buses ahead of time or deploy them during the event. Specials return to the fleet after final drop-offs. Connect the highlighted town and time departures for its rush. Only final arrivals during the rush count. Earnings from tickets and event bonuses are tracked separately.</p><b>Explore</b><p>Terrain icons mark simulated river bridges, tunnels, forests, valleys, lake crossings and desert roads. Open a route to see each leg in travel order. Select a bus to see its surroundings. Drag to pan. Pinch or scroll to zoom. Tap the panel heading to expand or collapse it. Select a route to frame it or a bus to follow. Progress saves on this device.</p>" +
      btn("reset", "Reset game", "action secondary");
  }
  const sketch = view === "draw" || view === "edit";
  const dock = collapsed && sketch && mobile();
  panel.classList.toggle("compact", collapsed);
  panel.classList.toggle("sketch", dock);
  panel.classList.toggle("network", root);
  const label = dock
    ? draft.length
      ? draft.length +
        " stop" +
        (draft.length === 1 ? "" : "s") +
        " · " +
        Math.round(lengthOf(draft)) +
        " km"
      : "Tap a stop"
    : title;
  const expand = mobile() ? collapsed : !collapsed;
  panel.innerHTML =
    '<div class="heading">' +
    (root ? "" : btn("back", icon("arrow-left"), "back")) +
    '<span class="panelTitle">' +
    label +
    "</span>" +
    btn("toggle", icon(expand ? "chevron-up" : "chevron-down"), "") +
    (dock
      ? (view === "draw"
          ? btn("undo", "Undo", "draftAction", !draft.length)
          : "") +
        btn(
          view === "draw" ? "setup" : "apply",
          view === "draw" ? "Choose bus" : "Save",
          "draftAction primary",
          draft.length < 2,
        )
      : "") +
    "</div>" +
    (collapsed ? "" : html);
  const toggle = panel.querySelector('[data-cmd="toggle"]');
  toggle.setAttribute("aria-expanded", String(!collapsed));
  toggle.ariaLabel = collapsed ? "Expand details" : "Collapse details";
  const back = panel.querySelector(".back");
  if (back) back.ariaLabel = "Back";
  $("#quick").hidden = !!draft;
  $("#quick").parentElement.classList.toggle("open", !collapsed);
  for (const el of panel.querySelectorAll(".stop button")) {
    const [what, k] = el.dataset.cmd.split(" ");
    el.title =
      {
        up: "Move up",
        down: "Move down",
        remove: "Remove",
        insert: "Insert after",
      }[what] +
      " " +
      name(draft[k]);
  }
  createIcons({
    icons: {
      BusFront,
      Wallet,
      Users,
      Bus,
      Sun,
      Sunset,
      Moon,
      Clock,
      Settings2,
      Volume2,
      VolumeX,
      Pause,
      CircleHelp,
      Scan,
      Network,
      ChevronDown,
      ChevronUp,
      ChevronRight,
      Plus,
      ArrowLeft,
      Route,
      X,
      MapPin,
      TrendingUp,
    },
  });
  if (view === "bank") refreshLoan();
  live();
}
function description(m, s, line) {
  let [, seats, v, , cost] = models[m],
    [, quality, f, c] = services[s];
  return (
    "<b>" +
    services[s][0] +
    "</b> · " +
    (s ? "24 hours · " : "") +
    [
      "06:00–18:00 · Every open stop. At closing, riders can continue from the next open stop on a prepaid ticket.",
      "Major cities and groups of 5+ willing riders going your way.",
      "Major cities and tourist stops.",
      "Every open stop with meal service.",
    ][s] +
    (s === 1 || s === 2
      ? " Always calls at endpoints, terminals, interchanges, festivals, booked drop-offs and after 60 min of waiting."
      : "") +
    "<br>" +
    seats +
    " seats · " +
    Math.round(v * f) +
    " km/h<br>" +
    rate(cost + c) +
    "/km" +
    (isElectric(m) ? " + ₹2/km charging · +15% fare bonus" : "") +
    " · Staff " +
    money(crewHourly) +
    "/h<br>" +
    (quality ? "Service appeal +" + quality + " pts" : "Standard service") +
    (line || !draft
      ? "<br>" +
        rate(vehicleRates[m]) +
        " base + " +
        rate(serviceFees[s]) +
        " service" +
        (line ? " + " + rate(line.premium) + " premium" : "") +
        "<br><b>" +
        rate(fareRate(m, s, line?.premium ?? 0)) +
        "/km" +
        (line ? " fare" : " before route premium") +
        "</b>"
      : "")
  );
}
function liveAlerts() {
  const entries = [];
  const left = (event) => duration(event.until - state.time) + " left";
  routes.forEach((r, i) => {
    if (r.weather)
      entries.push({
        route: i,
        cmd: "route " + i,
        heading: r.name,
        body:
          r.weather.reason +
          " · " +
          (r.weather.speed
            ? Math.round((1 - r.weather.speed) * 100) + "% slower · "
            : "Blocked · " +
              name(r.stops[blockIndex(r)]) +
              " ↔ " +
              name(r.stops[blockIndex(r) + 1]) +
              " · ") +
          left(r.weather) +
          dispatchText(r.weather),
      });
  });
  towns.forEach((t, i) => {
    if (t.outage)
      entries.push({
        city: i,
        cmd: "city " + i,
        heading: name(i) + " · Power outage",
        body:
          "Charging paused · " +
          left(t.outage) +
          " · Charging vans use powered stations",
      });
    if (t.closed)
      entries.push({
        city: i,
        cmd: "city " + i,
        heading: name(i) + " · Stop closed",
        body:
          t.closed.reason +
          " · Skip stop or wait at terminal · " +
          left(t.closed) +
          dispatchText(t.closed),
      });
  });
  buses.forEach((b, i) => {
    if (
      b.r < 0 ||
      (!needsCover(b) &&
        !b.powerWait &&
        !b.stuck &&
        !b.retreat &&
        !b.work?.crew)
    )
      return;
    entries.push({
      route: b.r,
      cmd: "bus " + i,
      heading: "Bus " + (i + 1) + " · " + routes[b.r].name,
      body: statusText(b) + (b.stuck ? "" : coverInfo(b)),
    });
  });
  for (const c of state.returning)
    entries.push({
      city: c.base,
      cmd: "city " + c.base,
      heading: c.kind,
      body: crewText(c).split(" · ").slice(1).join(" · "),
    });
  const alert = $("#alerts");
  alert.hidden =
    !entries.length || !!draft || (view === "alerts" && !collapsed);
  alert.textContent =
    "!  " + entries.length + (entries.length === 1 ? " alert" : " alerts");
  const container = $("#alertList");
  if (container) {
    const relevant = entries.filter(
      (e) =>
        view === "alerts" ||
        (view === "city"
          ? e.city === id
          : e.route === id || routes[id]?.stops.includes(e.city)),
    );
    const html =
      relevant
        .map((e) =>
          view === "alerts"
            ? btn(
                e.cmd,
                `<span><b>${e.heading}</b><small>${e.body}</small></span>`,
                "notice",
              )
            : `<div class="notice"><b>${e.heading}</b><small>${e.body}</small></div>`,
        )
        .join("") ||
      (view === "alerts"
        ? "<p>All clear. Normal service has resumed.</p>"
        : "");
    if (container._alertMarkup !== html) {
      container.innerHTML = html;
      container._alertMarkup = html;
    }
  }
}
function nextCall(b) {
  if (offDuty(b)) return statusText(b);
  if (emptyRun(b)) return statusText(b);
  if (b.work || b.stuck || b.retreat || b.pending != null || b.booked)
    return "";
  if (towns[position(b)[1]].closed) return "Closed";
  const reason = stopReason(routes[b.r], b.at + b.dir, b.dir, b);
  return reason
    ? "Stopping · " + reason
    : "Passing through · " +
        (b.calls?.[position(b)[1]] === "skip"
          ? "Manual skip"
          : services[b.s][0]);
}
let preview,
  orderQty = 0;
let usedOrder = false,
  usedHealth = "70",
  usedBudget = "";
const usedTerms = () => [
  orderQty,
  usedHealth === "" ? NaN : Number(usedHealth),
  usedBudget === "" ? Infinity : Number(usedBudget),
];
function refreshUsedOrder() {
  const q = usedRequestQuote(id, ...usedTerms());
  const button = panel.querySelector('[data-cmd="placeOrder"]');
  const quote = $("#orderQuote");
  const issue = !q.valid
    ? "Enter whole numbers for health (0–100%) and budget."
    : !q.requested
      ? "Request fulfilled"
      : !q.eligible
        ? "No buses meet this health limit today."
        : !q.count
          ? "No eligible bus fits your budget."
          : "";
  const label = q.count
    ? "Buy " +
      q.count +
      " used " +
      (q.count === 1 ? "bus" : "buses") +
      " · " +
      money(q.cost)
    : "No buses selected";
  button.disabled = !q.count;
  button.dataset.selection = q.selection;
  button.dataset.cost = q.cost;
  if (button.textContent !== label) button.textContent = label;
  const detail =
    `<b>${q.count} of ${q.requested} requested</b><small>${money(q.room)} available after budget and cash floor</small>` +
    (issue
      ? `<small>${issue}</small>`
      : q.offers
          .map(
            (o) =>
              `<div class="priceTotal"><span>${models[o.m][0]}</span><b>${money(o.price)}</b></div><small>${o.health}% health · ${kms(o.km)} · ${models[o.m][1]} seats</small>`,
          )
          .join("") +
        "<small>Most buses first, then highest combined health, then lowest price.</small>");
  if (quote.innerHTML !== detail) quote.innerHTML = detail;
}
function refreshOrder() {
  if (usedOrder) return refreshUsedOrder();
  const q = requestQuote(id, model, orderQty);
  const button = panel.querySelector('[data-cmd="placeOrder"]');
  const quote = $("#orderQuote");
  const label = q.count
    ? "Buy " +
      q.count +
      (q.count === 1 ? " bus" : " buses") +
      " · " +
      money(q.cost)
    : q.requested
      ? "Insufficient funds"
      : "Request fulfilled";
  button.disabled = !q.count;
  button.dataset.count = q.count;
  if (button.textContent !== label) button.textContent = label;
  const detail =
    `<b>${q.count} of ${q.requested} requested</b><small>${money(models[model][3])} each · ${money(q.available)} available${state.manager.floor ? " above the " + money(state.manager.floor) + " cash floor" : ""}</small>` +
    (q.affordable < Math.min(orderQty, q.requested)
      ? "<small>Funds cover " +
        q.count +
        ". The remaining demand stays open.</small>"
      : "");
  if (quote.innerHTML !== detail) quote.innerHTML = detail;
}

function showRequests(el) {
  const all = fleetRequests();
  const needs = all.filter((x) => x.total);
  const total = needs.reduce((n, x) => n + x.total, 0);
  const key = JSON.stringify(all);
  if (el._key === key) return;
  el._key = key;
  if (!all.length) {
    el.innerHTML = "";
    return;
  }
  if (!total) {
    el.innerHTML =
      '<div class="expense">Bus requests · 0<small>Current fleet covers managed routes.</small></div>';
    return;
  }
  const expanded = el.querySelector("details")?.open ?? true;
  el.innerHTML =
    `<details class="schedule" ${expanded ? "open" : ""}><summary>Bus requests</summary>${btn("order -1", "Buy " + total + (total === 1 ? " bus" : " buses"), "requestBuy")}` +
    needs
      .map((x) =>
        row(
          "order " + x.r,
          routes[x.r].name,
          [
            x.regular &&
              (x.launch
                ? "1 to start"
                : x.regular + " for demand · " + x.queue + " waiting"),
            x.workshop && x.workshop + " workshop cover",
            x.spares &&
              x.spares +
                (x.spares === 1 ? " spare" : " spares") +
                " · CEO approval",
          ]
            .filter(Boolean)
            .join(" · "),
          "<b>Buy " + x.total + "</b>",
        ),
      )
      .join("") +
    "<small>42-seat estimate after available idle buses.</small></details>";
  createIcons({ icons: { ChevronRight }, root: el });
}
function live() {
  if (view === "market" && !collapsed) refreshMarket();
  if (view === "order" && !collapsed) refreshOrder();
  const requests = $("#busRequests");
  if (requests) showRequests(requests);
  const bus = view === "calls" || view === "bus" ? buses[id] : null;
  preview = bus?.r >= 0 ? callPlan(bus) : null;
  if (view === "calls" && preview) {
    const line = routes[bus.r];
    panel.querySelectorAll("[data-station]").forEach((row, at) => {
      const station = +row.dataset.station,
        reason = preview.get(station);
      const fixed = requiredCall(line, at, bus);
      row.classList.toggle("skipped", !reason);
      row.querySelector("small").textContent = towns[station].closed
        ? "Closed"
        : reason ||
          (bus.calls?.[station] === "skip" ? "Manual skip" : "Passing through");
      const buttons = row.querySelectorAll("button");
      buttons[1].disabled = buttons[2].disabled = !!fixed;
      if (fixed && !bus.calls?.[station])
        buttons[0].parentElement.hidden = true;
      else buttons[0].parentElement.hidden = false;
    });
  }

  if ($("#cashBreakdown")) {
    const c = treasury();
    $("#cashBreakdown").innerHTML =
      "<b>Company cash · " +
      money(c.total) +
      "</b><small>CEO " +
      money(state.cash) +
      " · VP " +
      money(c.vp) +
      " · Routes " +
      money(c.wallets) +
      "<br>Loans outstanding " +
      precise(bankStatus().outstanding) +
      " · Principal repaid " +
      precise(state.bank.repaid) +
      "<br>Interest expense " +
      precise(state.bank.interest) +
      " · Net result after interest " +
      precise(bankStatus().profit) +
      "</small>";
  }
  if ($("#reviewGrade")) {
    if ($("#pettyBalance")) {
      const line = routes[id],
        m = line.manager;
      $("#pettyBalance").textContent =
        "Petty cash · " + money(m.allowance - m.usedBudget) + " left";
      $("#serviceForecast").textContent =
        m.serviceForecast || "Awaiting first departure";
      $("#farePolicy").textContent =
        "+" +
        rate(line.premium) +
        "/km · " +
        (m.dynamic
          ? (m.fareReason || "Hourly review") +
            " · changes up to ₹0.10/km per hour"
          : "Fixed by CEO");
      $("#pettyStats").innerHTML =
        "VP target · " +
        money(pettyTarget(line)) +
        "<br>" +
        money(m.usedBudget) +
        " spent of " +
        money(m.allowance) +
        " allocated";
    }
    const review = managerReview(id);
    $("#reviewGrade").textContent = review.grade;
    if ($("#actionPlan"))
      $("#actionPlan").textContent =
        routes[id].manager.plan +
        " · " +
        review.overdue +
        " over 60 min · longest wait " +
        review.oldest +
        " min";
    $("#reviewStats").innerHTML =
      report(id) +
      " · " +
      (review.wait == null
        ? "No completed waits"
        : review.wait + " min average wait");
  }
  if (
    $("#boardCount") &&
    (!panel.lastBoard ||
      performance.now() - panel.lastBoard > 1000 ||
      !$("#boardCount").dataset.loaded)
  ) {
    const q = companyBoard(),
      n =
        Number(q.need > 0) +
        q.interRoute.length +
        q.projects.length +
        fleetRequests().filter((x) => x.total).length;
    $("#boardCount").textContent = (n ? n + " pending" : "Company") + " ›";
    $("#boardCount").dataset.loaded = "1";
    panel.lastBoard = performance.now();
  }
  liveAlerts();
  festivalLive();
  if ($("#premium")) updateFare();
  for (const el of panel.querySelectorAll("[data-account]")) {
    const lines =
      el.dataset.account === "all"
        ? [...routes, state.festivalLedger]
        : [routes[+el.dataset.account]];
    const company = el.dataset.account === "all";
    const book = company ? serviceResults() : null;
    const credit = company
      ? Object.values(book).reduce((n, row) => n + row.fees - row.costs, 0)
      : 0;
    const fares = lines.reduce((n, l) => n + (l.revenue || 0), 0),
      cost =
        lines.reduce((n, l) => n + (l.cost || 0), 0) +
        (company ? state.idleCost - credit : 0),
      sum = (key) => lines.reduce((n, l) => n + (l[key] || 0), 0),
      sales = sum("sales"),
      profit = fares + sales - cost,
      margin = operatingMargin(fares + sales, cost);
    el.innerHTML =
      (el.dataset.account !== "all" && view === "P&L"
        ? `<small>${fleetRate(fleet(+el.dataset.account), lines[0].premium)} · ${lines[0].fareLog.boards} paid rides at this premium</small>`
        : "") +
      `<span class="ledger">${sum("refunds") || sum("weatherLoss") ? "Net fares" : "Fares"} <b>${money(fares)}</b>${sales ? `Restaurant <b>${money(sales)}</b>` : ""}Costs <b>${money(cost)}</b><strong>${profit < 0 ? "Loss" : "Profit"}</strong><b class="${profit < 0 ? "danger" : "gain"}">${money(Math.abs(profit))}</b>Margin <b class="margin ${margin === null ? "" : profit < 0 ? "danger" : "gain"}">${margin === null ? "—" : margin.toFixed(1) + "%"}</b></span>${sum("evBonus") ? `<small>Includes ${money(sum("evBonus"))} electric boarding bonus before refunds</small>` : ""}${sum("refunds") ? `<small class="danger">Fares refunded ${money(sum("refunds"))} · Penalties ${money(sum("penalties"))} (20%)</small>` : ""}${sum("weatherLoss") ? `<small class="danger">Weather losses deducted from fares · ${money(sum("weatherLoss"))}</small>` : ""}<small>Route charges before service credits · Tolls ${money(sum("tolls"))} · Terrain ${money(sum("terrain"))} · Facility savings ${money(sum("savings"))}</small>${sum("positionKm") ? `<small>Spare positioning · ${sum("positionKm").toFixed(1)} km · ${money(sum("positionCost"))} included in costs</small>` : ""}${sum("extraRuns") ? `<small>Extra passenger runs · ${sum("extraRuns")}</small>` : ""}${expenseList(sum)}${company ? serviceLedger(book) : tripReport(+el.dataset.account, view === "P&L")}`;
  }
  if ($("#interval")) {
    let gap = headway(id);
    $("#interval").textContent = gap
      ? "Target frequency · every " + gap + " min"
      : buses.some((b) => b.r === id && offDuty(b))
        ? "Local service starts at 06:00"
        : "Service paused";
  }

  if (view === "copy" && $("#quantity")) {
    const qty = $("#quantity").valueAsNumber,
      cost = qty * models[buses[id].m][3];
    const valid = Number.isSafeInteger(qty) && qty > 0;
    $("#quote").textContent = !valid
      ? "Enter a positive whole number."
      : cost > state.cash
        ? "Insufficient balance"
        : "Remaining balance · " + money(state.cash - cost);
    const purchase = panel.querySelector("[data-cmd=purchase]");
    purchase.disabled = !valid || cost > state.cash;
    purchase.textContent = valid
      ? "Buy " + qty + (qty === 1 ? " bus" : " buses") + " · " + money(cost)
      : "Buy copies";
  }
  for (const el of panel.querySelectorAll("[data-demand]")) {
    let i = +el.dataset.demand,
      assigned = fleet(i),
      incoming = buses.filter((b) => b.pending === i).length;
    if (!assigned.length) {
      el.textContent = "Paused · No buses assigned";
      continue;
    }
    el.textContent =
      waiting(i) +
      " waiting · " +
      Math.round(
        (100 * assigned.reduce((n, b) => n + b.load.length, 0)) /
          assigned.reduce((n, b) => n + models[b.m][1], 0),
      ) +
      "% full" +
      (incoming ? " · " + incoming + " inbound" : "");
  }
  for (const el of panel.querySelectorAll("[data-stop]"))
    el.textContent = waiting(id, +el.dataset.stop);
  for (const el of panel.querySelectorAll("[data-load]")) {
    let b = buses[+el.dataset.load],
      cap = models[b.m][1],
      n = b.load.length;
    el.innerHTML =
      `<meter min="0" max="${cap}" value="${n}"></meter> ${n}/${cap} seats` +
      (b.fillUntil
        ? " · Filling seats · up to " +
          Math.max(0, Math.ceil(b.fillUntil - state.time)) +
          " min"
        : b.delay
          ? " · Departs in " + Math.ceil(b.delay) + " min"
          : "") +
      (b.pending != null ? " → " + (routes[b.pending]?.name ?? "Fleet") : "");
  }
  for (const el of panel.querySelectorAll("[data-health]")) {
    const b = buses[+el.dataset.health];
    el.className = busy(b) || serviceDue(b) ? "health warn" : "health";
    el.textContent =
      kms(b.km) +
      " · " +
      condition(b) +
      "% health · " +
      ageDays(b) +
      " days · " +
      statusText(b) +
      (" · VP service ≤ " + engineeringThreshold(b) + "%") +
      (isElectric(b.m) ? " · ⚡ " + chargeText(b) : "");
  }
  if ($("#inspection")) {
    const b = buses[id];
    $("#inspection").innerHTML = vehicleCard(b);
    const button = panel.querySelector("[data-cmd=maintain]");
    if (button) button.textContent = serviceLabel(b);
  }
  let el = $("#live");
  if (!el) return;
  if (view === "city") {
    let t = towns[id];
    el.innerHTML =
      `<div class="expense"><b>${sector(id)} · ${tier(id)}</b><small>${sectorText(id)} Current destination appeal ×${attraction(id).toFixed(2)}.</small></div>` +
      "<b>Development " +
      Math.round(t.dev) +
      "/100</b><small>" +
      (t.previous == null
        ? "Updates every 6 hours"
        : (t.dev >= t.previous ? "+" : "") +
          (t.dev - t.previous).toFixed(1) +
          " last period") +
      "</small><p>" +
      t.q.length +
      "/" +
      capacity(id) +
      " waiting · " +
      t.served +
      " arrivals this period</p><b>Growth target</b><p>" +
      goalText(id) +
      "<br>Based on the original boarding city. Next review in " +
      Math.ceil(360 - (state.time % 360)) +
      " min.</p>" +
      (t.assets?.cafe
        ? "<small>Restaurant income · " + money(t.sales || 0) + "</small>"
        : "");
  }
  if (view === "bus") {
    let b = buses[id];
    const travel = b.positionKm
      ? `<small>Empty travel · ${b.positionKm.toFixed(1)} km · ${money(b.positionCost)}</small>`
      : "";
    if (b.r === -1) {
      el.innerHTML =
        "<b>Idle · No running costs</b><p>" +
        money(b.net) +
        " net</p>" +
        travel;
      return;
    }
    el.innerHTML =
      "<b>" +
      (b.fillUntil
        ? "Filling seats · up to " +
          Math.max(0, Math.ceil(b.fillUntil - state.time)) +
          " min · "
        : b.delay
          ? "Departs in " + Math.ceil(b.delay) + " min · "
          : "") +
      position(b).map(name).join(" → ") +
      "</b><small>" +
      nextCall(b) +
      "</small><p>" +
      b.load.length +
      " / " +
      models[b.m][1] +
      " seats filled · " +
      money(b.net) +
      " net</p>" +
      travel +
      busTerrain(b) +
      (b.pending != null
        ? "<b>Moving to " +
          (routes[b.pending]?.name ?? "idle fleet") +
          " after drop-offs</b>"
        : "");
  }
}
function act(cmd, i = id) {
  if (cmd === "bank") {
    bankOrigin = view;
    return show("bank", 0);
  }
  if (view === "bank" && cmd === "back") return show(bankOrigin, 0);
  if (cmd === "loanMax" || cmd === "loanRescue") {
    const b = bankStatus();
    $("#principal").value =
      cmd === "loanMax" ? b.available : Math.min(b.available, b.rescue);
    if (cmd === "loanRescue") $("#loanMode").value = "rescue";
    return refreshLoan();
  }
  if (cmd === "borrow") {
    if (!borrow(loanOffer, $("#loanMode").value === "rescue")) {
      show();
      return toast("Credit changed · Review terms");
    }
    saveNow();
    toast("Loan credited · First payment at midnight");
    panel.scrollTop = 0;
    return show();
  }
  if (cmd === "payLoan") {
    if (!settleLoan(i)) return toast("Check available CEO cash");
    saveNow();
    toast("Loan repaid");
    return show();
  }

  if (cmd === "partnerRun") {
    const track = partnerTracks(i)[0];
    if (!track) return;
    planOrigin = [view, id];
    plan = {
      ...track,
      proposer: i,
      to: track.ends.at(-1),
      rounds: 1,
      picks: new Set(),
    };
    return show("runPlan", track.r);
  }
  if (cmd === "planRun") {
    const r = i < 0 ? routes.findIndex((l) => !l.special) : i;
    if (!routes[r]) return;
    planOrigin = [view, id];
    plan = {
      r,
      from: 0,
      to: routes[r].stops.length - 1,
      rounds: 1,
      picks: new Set(),
    };
    return show("runPlan", r);
  }
  if (view === "runPlan" && cmd === "back") return show(...planOrigin);
  if (cmd === "dispatchRun") {
    const { r, from, to, picks } = plan,
      rounds = $("#runRounds").valueAsNumber;
    if (plan.proposer != null && rounds === 0)
      return toast("Choose 1–99 inter-route trips");
    if (!Number.isInteger(rounds) || rounds < 0 || rounds > 99)
      return toast("Enter 0 to 99 round trips");
    let count = 0;
    for (const k of picks)
      if (
        plan.proposer == null
          ? startRun(buses[k], r, from, to, rounds)
          : startPartnerRun(
              buses[k],
              plan.proposer,
              r,
              plan.terminal,
              from,
              to,
              rounds,
            )
      )
        count++;
    if (!count) {
      plan.picks.clear();
      show();
      return toast("Check available buses and route closures");
    }
    saveNow();
    show("route", plan.proposer ?? r);
    toast(count + " of " + picks.size + " buses assigned");
    return;
  }

  if (
    view === "calls" &&
    ["callAuto", "callStop", "callSkip", "resetCalls"].includes(cmd)
  ) {
    const b = buses[id];
    if (cmd === "resetCalls") delete b.calls;
    else if (!setCall(b, i, cmd.slice(4).toLowerCase()))
      return toast("Required stop");
    saveNow();
    const top = panel.scrollTop;
    show();
    panel.scrollTop = top;
    return;
  }
  if (cmd === "manager") {
    boardOrigin = view === "Fleet" ? "Fleet" : "Routes";
    office = "inbox";
    return show("manager", 0);
  }
  if (["team", "inbox", "engineering"].includes(cmd)) {
    office = cmd;
    panel.scrollTop = 0;
    return show("manager", 0);
  }
  if (cmd === "approveTrip" || cmd === "declineTrip") {
    const ok = decideTrip(i, cmd === "approveTrip");
    if (ok === true) saveNow();
    show();
    toast(
      ok === true
        ? cmd === "approveTrip"
          ? "Inter-route service approved"
          : "Trip declined for 24 hours"
        : ok,
    );
    return;
  }
  if (cmd === "postpone" || cmd === "decline") {
    postponeOrders(i, cmd === "decline");
    saveNow();
    toast(
      cmd === "decline"
        ? "Orders declined until midnight"
        : "Orders deferred for six hours",
    );
    return show();
  }
  if (cmd === "dynamicFare") {
    const m = routes[id].manager;
    m.dynamic = !m.dynamic;
    m.fareAt = state.time;
    m.fareReason = "";
    saveNow();
    return show();
  }
  if (cmd === "saveFunding") {
    const floor = $("#policyFloor").valueAsNumber;
    if (
      !Number.isSafeInteger(floor) ||
      floor < 0 ||
      !setFunding($("#dailyRate").valueAsNumber, $("#vpCap").valueAsNumber)
    )
      return toast("Use whole amounts and a rate of 0–50%");
    state.manager.floor = floor;
    saveNow();
    toast("Midnight funding saved");
    return show();
  }
  if (cmd === "reclaim") {
    const input = $("#allocation");
    const amount =
      input.value === "" ? state.manager.maintenance : input.valueAsNumber;
    if (input.validity.badInput || !reclaimVP(amount))
      return toast("Enter an amount to reclaim");
    saveNow();
    toast("Funds returned to CEO");
    return show();
  }
  if (cmd === "saveFloor") {
    const floor = $("#cashFloor").valueAsNumber;
    if (!Number.isSafeInteger(floor) || floor < 0)
      return toast("Enter a valid cash floor");
    state.manager.floor = floor;
    saveNow();
    toast("Cash floor saved");
    return show();
  }
  if (
    cmd === "grant" ||
    cmd.startsWith("project:") ||
    cmd.startsWith("defer:")
  ) {
    const code = cmd.split(":")[1];
    let message = "Request changed. Check the current board.";
    if (cmd === "grant") {
      const entry = $("#allocation");
      const limit =
        entry.value === "" ? Number(entry.placeholder) : entry.valueAsNumber;
      if (entry.validity.badInput || !Number.isSafeInteger(limit) || limit <= 0)
        return toast("Enter a positive whole rupee amount");
      const amount = fundEngineering(limit);
      if (amount) message = money(amount) + " allocated to Engineering";
    } else if (cmd.startsWith("defer:")) {
      if (deferProject(code)) message = "Project deferred for six hours";
    } else {
      const amount = approveProjects(code, projectSnapshot);
      if (amount) message = "Approved · " + money(amount);
    }
    saveNow();
    toast(message);
    return show();
  }
  if (cmd === "market") {
    basket = models.map(() => 0);
    marketHealth = "0";
    marketBudget = "";
  }
  if (cmd === "plus" || cmd === "minus") {
    basket[i] = Math.max(0, basket[i] + (cmd === "plus" ? 1 : -1));
    return refreshMarket();
  }
  if (cmd === "checkout") {
    const selected = panel.querySelector('[data-cmd="checkout"]').dataset
      .selection;
    const bought = buyMarket(...marketTerms(), selected);
    if (!bought) {
      refreshMarket();
      return toast("Market changed. Review the selection.");
    }
    saveNow();
    sound("start");
    toast(bought + " added to the idle fleet");
    return show("Fleet", 0);
  }
  if (cmd === "used") {
    const offer = listings().find((o) => o.key === i);
    const quote = marketQuote(...marketTerms());
    if (
      !offer ||
      !quote.valid ||
      condition(offer) < Number(marketHealth) ||
      offer.price > quote.room ||
      !buyUsed(i)
    )
      return toast("Check stock or budget");
    saveNow();
    toast("Used bus added to Fleet");
    return act("bus", buses.length - 1);
  }
  if (cmd === "maintain" || cmd === "topUp") {
    const b = buses[id];
    if (cmd === "topUp" && towns[0].outage)
      return toast("Hub charger offline · Power outage");
    if (!(cmd === "maintain" ? bookService(b) : chargeIdle(b)))
      return toast("Unavailable or insufficient balance");
    saveNow();
    show();
    toast(statusText(b));
    return;
  }
  if (cmd === "sell") {
    const b = buses[id];
    if (busy(b) || b.r !== -1) return;
    $("#question").textContent = "Sell " + models[b.m][0] + "?";
    $("#details").textContent =
      kms(b.km) +
      " · " +
      condition(b) +
      "% condition. You will receive " +
      money(salePrice(b)) +
      ".";
    $("#accept").textContent = "Sell bus";
    dialog.returnValue = "";
    dialog.onclose = () => {
      if (dialog.returnValue !== "accept" || !sellBus(b)) return;
      track(null);
      saveNow();
      show("Fleet", 0);
      toast("Sold for " + money(salePrice(b)));
    };
    dialog.showModal();
    return;
  }
  if (cmd === "special") {
    const b = buses[i],
      cancel = !!b.special;
    if (!festivalBus(b)) return toast("Choose an available idle bus");
    saveNow();
    show("festival");
    toast(
      cancel
        ? "Reservation cancelled"
        : b.r === -1
          ? "Reserved for " + festival().place
          : "Festival special dispatched",
    );
    return;
  }
  if (cmd === "challenge") {
    acceptFestival(i === 1);
    previousStatus = festival().status;
    saveNow();
    show("festival");
    fit([0, festival().dest]);
    return;
  }
  if (cmd === "planEvent") {
    act("start", 0);
    fit([0, festival().dest]);
    toast("Tap " + festival().place + " or add intermediate stops");
    return;
  }
  if (cmd === "locateEvent") {
    collapsed = true;
    show("festival");
    fit([0, festival().dest]);
    return;
  }
  if (cmd === "pricing") proposed = routes[id].premium;
  if (cmd === "saveFare") {
    if (!setPremium(routes[id], proposed)) return;
    if (routes[id].manager?.enabled) routes[id].manager.dynamic = false;
    saveNow();
    toast("New fare applies at the next boarding");
    return show();
  }
  if (cmd === "toggle") {
    collapsed = !collapsed;
    show();
    if (mobile() && view === "route") fit(routes[id].stops);
    if (mobile() && view === "city") fit([id]);
    return;
  }
  collapsed = false;
  if (cmd === "spacing") {
    const line = routes[id];
    line.spacing = line.spacing === false;
    line.departures = {};
    if (!line.spacing)
      for (const bus of fleet(id)) if (bus.holding) bus.delay = 0.001;
    saveNow();
    return show();
  }
  if (cmd === "appoint") {
    appointManager(id, !routes[id].manager.enabled);
    saveNow();
    return show();
  }
  if (["reserve", "routeReserve", "grow", "all"].includes(cmd)) {
    if (cmd === "routeReserve") setReserve(id, !keepsSpares(routes[id]));
    if (cmd === "reserve") setReserve(-1, !state.manager.reserve);
    if (cmd === "grow" || cmd === "all") {
      setGrowth(cmd === "grow");
      fit();
      $("#toast").textContent = "";
    }
    saveNow();
    return show();
  }
  if (cmd === "extend") {
    const plan = extensions(id).find((p) => p.r === i);
    if (!plan) return toast("Choose another route");
    if (fleet(i).some(busy) || plan.line.weather?.speed === 0)
      return toast("Wait until service resumes");
    draft = plan.stops;
    editing = i;
    insert = null;
    show("edit", i);
    fit(draft);
    return;
  }
  if (cmd === "edit") {
    if (fleet(id).some(busy))
      return toast("Wait for maintenance or charging to finish");
    draft = [...routes[id].stops];
    editing = id;
    insert = null;
    collapsed = mobile();
    return show("edit");
  }
  if (["up", "down", "remove", "insert"].includes(cmd)) {
    if (cmd === "insert") insert = insert === i ? null : i;
    else {
      insert = null;
      const [stop] = draft.splice(i, 1);
      if (cmd !== "remove") draft.splice(i + (cmd === "up" ? -1 : 1), 0, stop);
    }
    return show();
  }
  if (cmd === "apply") {
    const fee = permit(draft, routes[editing].stops);
    if (fee > 0 && state.cash < fee)
      return toast("Not enough funds for the extension");
    if (fleet(editing).some(busy))
      return toast("Wait for maintenance or charging to finish");
    if (
      buses.some(
        (b) => b.run?.proposer === editing || b.run?.partner === editing,
      )
    )
      return toast("Finish inter-route trips before changing this track");
    if (!editRoute(editing, draft))
      return toast("Choose at least two different stops");
    state.cash -= fee;
    draft = null;
    editing = null;
    saveNow();
    toast("Route updated");
    return act("route", id);
  }
  if (cmd === "back") {
    if (view === "calls") return show("bus");
    if (view === "order") return show(orderOrigin, 0);
    if (view === "manager") return show(boardOrigin, 0);
    if (view === "routeManager")
      return managerOrigin === "route"
        ? act("route", id)
        : show(managerOrigin, 0);
    if (view === "extensions") return act("city", id);
    if (view === "market" || view === "bus") {
      track(null);
      return show("Fleet", 0);
    }
    if (view === "edit") {
      editing = null;
      draft = null;
      return act("route", id);
    }
    if (view === "move" || view === "copy") return show("bus");
    if (view === "idle" || view === "pricing") return show("route");
    if (view === "bring") return show("route");
    if (view === "setup") return show("draw");
    if (view === "buy") return id === -1 ? show("Fleet", 0) : show("route");
    draft = null;
    track(null);
    return show("Routes");
  }
  if (cmd === "draw" || cmd === "start") {
    proposed = 0;
    track(null);
    collapsed = mobile();
    draft = cmd === "start" ? [i] : routes.length ? [] : [0];
    show("draw");
    if (mobile())
      toast(draft.length ? "Tap the next stop" : "Tap a connected stop");
    return;
  }
  if (cmd === "undo") {
    collapsed = mobile();
    draft.pop();
    return show();
  }
  if (cmd === "invest") {
    const key = Object.keys(upgrades)[i];
    if (!requestFacility(id, key))
      return toast("Stop unavailable or already built");
    saveNow();
    toast(
      towns[id].assets?.[key]
        ? "Built by Engineering"
        : "Sent to VP · Fund via CEO board",
    );
    return show();
  }
  if (cmd === "transfer") {
    if (!towns[id].transfer) {
      if (!requestFacility(id, "interchange")) return toast("Stop unavailable");
      saveNow();
      toast(
        towns[id].transfer
          ? "Interchange opened"
          : "Sent to VP · Fund via CEO board",
      );
      return show();
    }
    if (!requestFacility(id, "unlink"))
      return toast(
        "Check for a closure or passengers who still need this interchange",
      );
    saveNow();
    toast("VP disabled interchange");
    return show();
  }
  if (cmd === "detach") {
    const b = buses[id];
    if (!detach(b)) return;
    track(null);
    saveNow();
    toast(
      b.pending === -1
        ? "Returning to fleet after drop-offs"
        : "Bus returned to idle fleet",
    );
    return show("Fleet");
  }
  if (cmd === "purchase") {
    const b = buses[id],
      qty = $("#quantity").valueAsNumber;
    if (!duplicate(b, qty)) return;
    saveNow();
    toast(
      qty === 1
        ? "Matching bus dispatched"
        : qty + " matching buses dispatched",
    );
    return act("route", b.r);
  }
  if (
    ["confirm", "reuse", "launchManaged"].includes(cmd) &&
    draft?.every((stop) => towns[stop].closed)
  )
    return toast("Wait until a stop reopens");
  if (cmd === "launchManaged") {
    if (!managedLaunch(draft, name(draft.at(-1)) + " Line", proposed))
      return toast("Check permit funds and available stops");
    draft = null;
    saveNow();
    toast(
      fleet(routes.length - 1).length
        ? "Idle bus dispatched"
        : "Route saved · Waiting for an idle bus",
    );
    sound("start");
    return act("route", routes.length - 1);
  }
  if (cmd === "reuse") {
    const b = buses[i];
    if (!availableIdle(b) || b.r !== -1)
      return toast("That bus is already in service");
    if (state.cash < permit(draft))
      return toast("Not enough funds for the permit");
    state.cash -= permit(draft);
    create(draft, name(draft.at(-1)) + " Line", b.m, b.s, b, proposed);
    appointManager(routes.length - 1, true);
    draft = null;
    saveNow();
    toast("Idle bus dispatched");
    sound("start");
    return act("route", routes.length - 1);
  }
  if (cmd === "cancelMove") {
    delete buses[id].pending;
    saveNow();
    return show("bus");
  }
  if (cmd === "take" || cmd === "send") {
    let b = buses[cmd === "take" ? i : id],
      target = cmd === "take" ? id : i;
    if (!moveBus(b, target)) return toast("Keep one active bus on each route");
    toast(
      (b.pending != null ? "After drop-offs → " : "Bus moved to ") +
        routes[target].name,
    );
    saveNow();
    i = target;
    cmd = "route";
  }
  if (cmd === "newOrder" || cmd === "usedOrder") {
    usedOrder = cmd === "usedOrder";
    return show();
  }
  if (cmd === "order") {
    orderOrigin = view === "manager" ? "manager" : "Fleet";
    usedOrder = false;
    usedBudget = "";
    model = 1;
    service = buses.find((b) => b.r === i && i >= 0 && !b.relief)?.s ?? 1;
    orderLimit = orderQty = requestQuote(i, model).requested;
    if (!orderLimit) return show(orderOrigin, 0);
    return show("order", i);
  }
  if (cmd === "placeOrder" && view === "order") {
    if (usedOrder) {
      const { selection, cost } = panel.querySelector(
        '[data-cmd="placeOrder"]',
      ).dataset;
      const bought = buyUsedRequests(id, service, ...usedTerms(), selection);
      if (!bought) {
        refreshOrder();
        return toast("Stock or funds changed. Review the updated order.");
      }
      saveNow();
      sound("start");
      toast(
        "Purchased " +
          bought +
          " used " +
          (bought === 1 ? "bus" : "buses") +
          " · " +
          money(+cost),
      );
      return show(orderOrigin, 0);
    }
    const bought = buyRequests(
      id,
      model,
      service,
      Number(panel.querySelector('[data-cmd="placeOrder"]').dataset.count),
    );
    if (!bought) return refreshOrder();
    saveNow();
    sound(isElectric(model) ? "electric" : "start");
    toast(
      "Purchased " +
        bought +
        " × " +
        models[model][0] +
        " · " +
        money(bought * models[model][3]),
    );
    return show(orderOrigin, 0);
  }
  if (cmd === "confirm" && view === "buy" && id === -1) {
    if (!buyIdle(model, service)) return toast("Insufficient balance");
    saveNow();
    toast(models[model][0] + " added to idle fleet");
    return show("Fleet", 0);
  }
  if (cmd === "confirm") {
    const cost = models[model][3] + permit(draft);
    if (state.cash < cost) return;
    state.cash -= cost;
    if (draft) {
      i = routes.length;
      create(
        draft,
        name(draft.at(-1)) + " Line",
        model,
        service,
        undefined,
        proposed,
      );
      appointManager(i, true);
      draft = null;
    } else addBus(i, model, service);
    localStorage.setItem(region.key, JSON.stringify(state));
    sound(isElectric(model) ? "electric" : "start");
    toast("Bus dispatched on " + routes[i].name);
    cmd = "route";
  }

  if (cmd === "bus" || cmd === "follow") {
    track(buses[i].r === -1 ? null : buses[i]);
    cmd = "bus";
  }
  if (cmd === "reset" || cmd === "delete") {
    const reset = cmd === "reset",
      amount = reset ? 0 : refund(i);
    $("#question").textContent = reset
      ? "Start from scratch?"
      : "Delete " + routes[i].name + "?";
    $("#details").textContent = reset
      ? "Erase your saved progress and start Day 1 with ₹1,25,000, " +
        cities[0].name +
        " as your hub and no buses or routes. This cannot be undone."
      : range(routes[i].stops) +
        ". Removing this line returns " +
        money(amount) +
        " for its assigned fleet. Riders rejoin queues where possible. Trips without a connection are cancelled.";
    $("#accept").textContent = reset ? "Reset game" : "Delete route";
    dialog.returnValue = "";
    dialog.onclose = () => {
      if (dialog.returnValue !== "accept") return;
      if (reset) {
        resetGame(!!state.expansion);
        model = 1;
        service = 0;
        $('[data-speed="1"]').click();
      } else deleteRoute(i);
      localStorage.setItem(region.key, JSON.stringify(state));
      draft = null;
      fit();
      show("Routes", 0);
      panel.scrollTop = 0;
      toast(
        reset
          ? "New game started"
          : "Route deleted · " + money(amount) + " returned",
      );
    };
    dialog.showModal();
    return;
  }
  const fromAccounts = view === "P&L" && cmd === "route";
  show(cmd, i);
  if (cmd === "calls") fit(routes[buses[i].r].stops);
  if (cmd === "route") fit(routes[i].stops);
  if (cmd === "city") fit([i]);
  panel.scrollTop = 0;
  if (fromAccounts)
    panel
      .querySelector("[data-inter]")
      ?.scrollIntoView({ block: "start", behavior: "instant" });
}
let swipe;
panel.addEventListener("pointerdown", (e) => {
  if (mobile() && e.target.closest(".heading") && !e.target.closest("button")) {
    e.preventDefault();
    swipe = { id: e.pointerId, y: e.clientY };
    panel.setPointerCapture(e.pointerId);
  }
});
panel.addEventListener("pointerup", (e) => {
  if (swipe?.id !== e.pointerId) return;
  const dy = e.clientY - swipe.y;
  swipe = null;
  if (Math.abs(dy) < 10 || (collapsed ? dy < -28 : dy > 28)) act("toggle");
});
panel.onpointercancel = () => {
  swipe = null;
};
panel.onclick = (e) => {
  if (!mobile() && e.target.closest(".heading") && !e.target.closest("button"))
    return act("toggle");
  let c = e.target.closest("button")?.dataset.cmd;
  if (c) {
    let [n, i] = c.split(" ");
    act(n, i === undefined ? id : +i);
  }
};
panel.oninput = (e) => {
  if (view === "bank") return refreshLoan();
  if (e.target.id === "runRounds") {
    plan.rounds = e.target.value;
    return;
  }
  if (e.target.id === "marketHealth" || e.target.id === "marketBudget") {
    if (e.target.id === "marketHealth") marketHealth = e.target.value;
    else marketBudget = e.target.validity.badInput ? "invalid" : e.target.value;
    return refreshMarket();
  }
  if (e.target.id === "usedHealth" || e.target.id === "usedBudget") {
    if (e.target.id === "usedHealth") usedHealth = e.target.value;
    else usedBudget = e.target.validity.badInput ? "invalid" : e.target.value;
    return refreshOrder();
  }

  if (e.target.id === "premium") {
    proposed = e.target.valueAsNumber;
    updateFare();
    return;
  }
  if (e.target.id === "quantity") live();
};
panel.onchange = (e) => {
  if (view === "bank") return refreshLoan();
  if (view === "runPlan") {
    const el = e.target,
      n = +el.value;
    if (el.dataset.pick != null) {
      plan.picks[el.checked ? "add" : "delete"](+el.dataset.pick);
      panel.querySelector('[data-cmd="dispatchRun"]').disabled =
        !plan.picks.size;
      return;
    }
    if (el.id === "runRounds") return;
    if (el.id === "partnerTrack") {
      const track = partnerTracks(plan.proposer)[n];
      if (!track) return;
      Object.assign(plan, track, { to: track.ends.at(-1) });
    }
    if (el.id === "runRoute") {
      plan.r = n;
      plan.from = 0;
      plan.to = routes[n].stops.length - 1;
    }
    if (el.id === "runFrom") {
      plan.from = n;
      if (!validRun(routes[plan.r].stops, n, plan.to))
        plan.to = n === 0 ? routes[plan.r].stops.length - 1 : 0;
    }
    if (el.id === "runTo") plan.to = n;
    return show("runPlan", plan.r);
  }
  if (e.target.id === "marketHealth" || e.target.id === "marketBudget") return;
  if (e.target.id === "usedHealth" || e.target.id === "usedBudget") return;

  if (
    ["cashFloor", "allocation", "dailyRate", "vpCap", "policyFloor"].includes(
      e.target.id,
    )
  )
    return;
  if (e.target.id === "eventChoice") {
    if (chooseFestival(+e.target.value)) {
      saveNow();
      show("festival");
      fit([0, festival().dest]);
      panel.scrollTop = 0;
    }
    return;
  }
  if (e.target.id === "spareBase") {
    const b = buses[id];
    if (setBase(b, +e.target.value)) {
      saveNow();
      toast(
        b.base == null
          ? "Automatic assignment"
          : "Spare based at " + name(b.base),
      );
    } else toast("Choose an open terminal and an idle bus");
    show();
    return;
  }
  if (e.target.id === "premium") return;
  if (e.target.id === "quantity") return;
  let k = e.target.id,
    v = +e.target.value;
  if (k === "batchSize") {
    orderQty = v;
    return refreshOrder();
  }
  if (k === "model") model = v;
  if (k === "assignment") id = v;
  if (k === "service") {
    if (view === "bus") {
      buses[id].s = v;
      saveNow();
    } else service = v;
  }
  show();
};
$("#heat").onclick = () => {
  heat = !heat;
  $("#heat").setAttribute("aria-pressed", String(heat));
  $("#key").hidden = !heat;
};
$("#alerts").onclick = () => {
  if (!draft) {
    track(null);
    collapsed = false;
    show("alerts");
  }
};
$("#festival").onclick = () => {
  if (!draft) {
    track(null);
    collapsed = false;
    show("festival");
    fit([0, festival().dest]);
  }
};
$("#quick").onclick = () => act("draw");
$("#help").onclick = () => {
  editing = null;
  draft = null;
  act("help");
};
$("#speed").onclick = (e) => {
  let b = e.target.closest("button");
  if (!b) return;
  speed = +b.dataset.speed;
  $("#speed .active").classList.remove("active");
  b.classList.add("active");
};
setup((kind, i) => {
  if (draft) {
    if (kind !== "city" || !["draw", "edit"].includes(view)) return;
    if (view === "edit") {
      if (draft.includes(i)) return toast("Stop already selected");
      sound("node");
      draft.splice(insert == null ? draft.length : insert + 1, 0, i);
      insert = null;
      collapsed = mobile();
      show();
      return;
    }
    if (!draft.length && !canStart(i))
      return toast("Start at a connected stop");
    if (draft.includes(i)) return toast("Stop already selected");
    const last = draft.at(-1);
    draft.push(i);
    sound("node");
    if (mobile() && last != null) {
      const phases = leg(region, last, i).phases;
      toast(
        phases.length
          ? phases.map((p) => p.name + " · " + styles[p.kind][0]).join(" / ")
          : "Open road to " + name(i),
      );
    }
    collapsed = mobile();
    show();
    return;
  }
  act(kind, i);
});
const themeButtons = document.querySelectorAll("[data-theme-choice]");
let previousVolume = preferences.volume || 35;
function settingsUI() {
  for (const button of themeButtons)
    button.setAttribute(
      "aria-pressed",
      String(preferences.theme === button.dataset.themeChoice),
    );
  $("#themeNote").textContent =
    preferences.theme === "auto"
      ? "Follows game time · Local runs 06:00–18:00"
      : "Lighting only · Local runs 06:00–18:00";
  $("#volume").value = preferences.volume;
  $("#volumeText").textContent = preferences.volume + "%";
  $("#mute").setAttribute(
    "aria-label",
    preferences.volume ? "Mute sound" : "Unmute sound",
  );
  $("#mute").classList.toggle("silent", !preferences.volume);
  $("#settings").classList.toggle("silent", !preferences.volume);
}
function updateSky() {
  const light = daylight(state.time, preferences.theme);
  if (document.body.dataset.theme !== light.theme) {
    document.body.dataset.theme = light.theme;
    $("#time").title = light.theme[0].toUpperCase() + light.theme.slice(1);
  }
  $("#dial").style.setProperty("--turn", light.minute / 4 + "deg");
  return light;
}
for (const button of themeButtons)
  button.onclick = () => {
    preferences.theme = button.dataset.themeChoice;
    settingsUI();
    saveSettings();
    updateSky();
    sound("node");
  };
for (const [id, key, cue] of [
  ["vehicles", "vehicles", "start"],
  ["alertsAudio", "alerts", "node"],
  ["ambience", "ambience", "insects"],
]) {
  const input = $("#" + id);
  input.checked = preferences[key];
  input.onchange = () => {
    preferences[key] = input.checked;
    saveSettings();
    sound(
      key === "ambience" && document.body.dataset.theme === "day"
        ? "birds"
        : cue,
    );
  };
}
function volume(v) {
  if (preferences.volume) previousVolume = preferences.volume;
  preferences.volume = v;
  settingsUI();
  updateVolume();
}
$("#volume").oninput = (e) => volume(+e.target.value);
$("#volume").onchange = () => sound("ticket");
$("#mute").onclick = () => {
  volume(preferences.volume ? 0 : previousVolume);
  sound("node");
};
settingsUI();
updateSky();

const debtAlert = document.createElement("button");
debtAlert.id = "debtAlert";
debtAlert.hidden = true;
$("main").append(debtAlert);
debtAlert.onclick = () => {
  collapsed = false;
  act("manager");
  panel.scrollTop = 0;
};
const endScreen = document.createElement("dialog");
endScreen.id = "endScreen";
document.body.append(endScreen);
endScreen.oncancel = (e) => e.preventDefault();
function bankruptcy() {
  saveNow();
  gameVisible(false);
  const b = state.bankrupt;
  endScreen.innerHTML = `<h2>Company bankrupt</h2><p id="endReason"></p><p>Day ${Math.floor(b.time / 1440) + 1} · ${state.riders.toLocaleString("en-IN")} passengers delivered</p><p>This game has ended. Choose New game from Home to start again.</p><button>Return home</button>`;
  $("#endReason").textContent =
    b.label +
    " stayed overdrawn for five days. Outstanding balance " +
    money(-b.balance) +
    ".";
  endScreen.querySelector("button").onclick = () => {
    endScreen.close();
    $("#goHome").onclick();
  };
  endScreen.showModal();
}
let playing = false;
matchMedia(
  "(max-width: 760px), (max-width: 1000px) and (max-height: 540px)",
).onchange = () => {
  if (playing) show();
};
function gameVisible(active) {
  playing = active;
  audioActive(active);
  if (!active) $("#atmosphere").hidePopover?.();
  $("header").inert = $("main").inert = !active;
}
const openHome = home((selected, mode, save) => {
  startRegion(selected, mode, save);
  previousStatus = festival().status;
  debtAlert.hidden = true;
  if (state.bankrupt) return bankruptcy();
  gameVisible(true);
  $(".region").textContent = selected.name.toUpperCase();
  document.title = "Busline · " + selected.name;
  collapsed = true;
  draft = editing = insert = null;
  model = 1;
  service = 0;
  if (heat) $("#heat").click();
  $('[data-speed="1"]').click();
  show("Routes", 0);
  focusHub();
  saveNow();
  if (!routes.length) toast("Draw your first route from " + cities[0].name);
  refresh = -500;
  last = performance.now();
  frameId = requestAnimationFrame(frame);
});
$("#goHome").onclick = () => {
  saveNow();
  gameVisible(false);
  cancelAnimationFrame(frameId);
  clearTimeout(timer);
  $("#toast").textContent = "";
  document.title = "Busline · India";
  openHome();
};
window.addEventListener("pagehide", () => {
  if (playing) saveNow();
});
let frameId;
openHome();
let last = performance.now(),
  refresh = 0,
  save = 0;
function frame(now) {
  if (!playing) return;
  let dt = Math.max(0, Math.min(now - last, 150));
  last = now;
  if (speed && !dialog.open && editing == null) {
    const selectedLine = [
      "route",
      "pricing",
      "buy",
      "order",
      "idle",
      "bring",
      "routeManager",
    ].includes(view)
      ? routes[id]
      : null;
    const selectedBus = ["bus", "calls", "copy", "move"].includes(view)
      ? buses[id]
      : null;
    const previousReview = Math.floor(state.time / 360);
    const lastDecision = state.manager.log[0];
    const previousStop = state.expansion?.latest;
    const previousRoutes = routes.length;
    const duties = buses.map((b) => b.duty);
    const bases = buses.map((b) => b.base);
    const before = buses.map((b) => b.r);
    const reserved = buses.map((b) => !!b.booked);
    const oldFleet = buses.slice();
    const jobs = buses.map(
      (b) => b.work?.kind ?? (b.stuck ? "Disruption" : null),
    );
    const notice = state.nextFest - state.time;
    const eventTime = state.nextEvent;
    const day = Math.floor(state.time / 1440);
    tick(dt * 0.003 * speed);
    if (view === "bank" && day !== Math.floor(state.time / 1440)) show();
    if (state.bankrupt) return bankruptcy();
    if (notice > 60 && state.nextFest - state.time <= 60)
      toast(festival().title + " in " + festival().place + " · Starts in 1h");
    if (
      buses.some(
        (b, i) =>
          b.r >= 0 &&
          (before[i] === -1 || (b.duty === "extra" && duties[i] !== "extra")),
      )
    )
      sound("start");
    if (eventTime !== state.nextEvent) {
      sound("warning");
      const town = towns.findIndex((t) => t.closed),
        r = routes.find((r) => r.weather);
      const offline = towns.findIndex((t) => t.outage);
      if (offline >= 0) toast(name(offline) + " · Charger power outage");
      else if (town >= 0)
        toast(name(town) + " closed · through buses skip, terminals wait");
      else if (r) toast(r.weather.reason + " · " + r.name);
      saveNow();
    }
    const changed = buses.findIndex(
      (b, i) =>
        b === oldFleet[i] &&
        (b.work?.kind ?? (b.stuck ? "Disruption" : null)) !== jobs[i],
    );
    if (changed >= 0) {
      const b = buses[changed];
      if (b.stuck || b.work?.kind.includes("repair")) sound("warning");
      toast(
        "Bus " +
          (changed + 1) +
          " · " +
          (["Roadside repair", "Accident repair"].includes(b.work?.kind)
            ? b.work.kind +
              " · " +
              money(b.incident.repair) +
              " · Refunds when help arrives"
            : b.work || b.stuck
              ? statusText(b)
              : jobs[changed] + " complete"),
      );
    }
    const opened = state.expansion?.latest;
    const review = previousReview !== Math.floor(state.time / 360);
    if (opened && opened !== previousStop) {
      sound("reward");
      notifyStop(opened);
      saveNow();
    }
    if (
      (review &&
        state.expansion &&
        ["Routes", "Economy", "festival"].includes(view)) ||
      lastDecision !== state.manager.log[0] ||
      changed >= 0 ||
      previousRoutes !== routes.length ||
      buses.some((b, i) => !!b.booked !== reserved[i]) ||
      (view === "market" && day !== Math.floor(state.time / 1440)) ||
      buses.some(
        (b, i) =>
          b.duty !== duties[i] || b.base !== bases[i] || b.r !== before[i],
      )
    ) {
      const top = panel.scrollTop;
      if (selectedBus) {
        id = buses.indexOf(selectedBus);
        if (id < 0) {
          track(null);
          view = "Fleet";
          id = 0;
        }
      }
      if (selectedLine) {
        id = routes.indexOf(selectedLine);
        if (id < 0) {
          view = "Routes";
          id = 0;
        }
      }
      saveNow();
      if (
        (["move", "copy", "calls"].includes(view) &&
          buses[id].r !== before[id]) ||
        (view === "calls" &&
          (buses[id].r < 0 || buses[id].relief || buses[id].special))
      )
        view = "bus";
      if (
        view !== "bank" &&
        view !== "order" &&
        (view !== "market" || marketDay !== Math.floor(state.time / 1440)) &&
        !(
          view === "manager" &&
          ($("#fundingPolicy")?.open ||
            $("#allocation")?.value ||
            panel.contains(document.activeElement))
        )
      )
        show();
      panel.scrollTop = top;
    }
  }
  const light =
    now - refresh > 180 ? updateSky() : daylight(state.time, preferences.theme);
  render(draft, editing, heat, preview, light);
  if (now - refresh > 180) {
    let m = Math.floor(state.time);
    refresh = now;
    if (speed && !dialog.open && editing == null)
      networkSounds(stopActivity, light.theme);
    $("#phase").innerText =
      period() + (Math.floor(state.time / 1440) % 7 >= 5 ? " · Weekend" : "");
    $("#cash").innerText = money(state.cash);
    const worst = debtStatus()[0];
    debtAlert.hidden = !worst;
    if (worst)
      debtAlert.textContent =
        "⚠ " + worst.label + " · " + debtTime(worst.left) + " left";
    $("#riders").innerText = state.riders.toLocaleString();
    $("#total").innerText =
      buses.length + (buses.length === 1 ? " bus" : " buses");
    $("#clock").innerText =
      "Day " +
      (1 + Math.floor(m / 1440)) +
      " · " +
      String(Math.floor(m / 60) % 24).padStart(2, "0") +
      ":" +
      String(m % 60).padStart(2, "0");
    live();
    if (
      !collapsed &&
      (view === "Economy" ||
        (view === "manager" &&
          office !== "team" &&
          !$("#fundingPolicy")?.open &&
          !$("#allocation")?.value &&
          !panel.contains(document.activeElement))) &&
      now - save > 2000
    ) {
      let top = panel.scrollTop;
      show();
      panel.scrollTop = top;
    }
    if (view === "setup" || view === "buy") {
      let btn = panel.querySelector("[data-cmd=confirm]");
      if (btn) btn.disabled = state.cash < models[model][3] + permit(draft);
    }
  }
  if (now - save > 2000) {
    save = now;
    localStorage.setItem(region.key, JSON.stringify(state));
  }
  frameId = requestAnimationFrame(frame);
}
