import { leg } from "./terrain.js";
import { regions } from "./regions.js";
export let region = regions[0];
export const cities = [...region.cities];
export const models = [
  ["City Mini", 24, 58, 18000, 13],
  ["Standard Coach", 42, 68, 32000, 21],
  ["AC Cruiser", 36, 82, 48000, 25],
  ["Double Decker", 66, 62, 64000, 34],
  ["Electric Coach", 40, 74, 56000, 8.5],
];
// Preserve the five original save IDs. EV derivatives share body, fares and capacity.
export const isElectric = (m) => m >= 4;
export const bodyType = (m) => (m >= 5 ? m - 5 : m);
export const chargePerKm = 2;
for (const [name, seats, speed, price, cost] of models.slice(0, 4)) {
  models.push([
    "Electric " + name,
    seats,
    speed,
    price * 1.25,
    cost / 2 - chargePerKm,
  ]);
}
const incentive = (m, ticket) => (isElectric(m) ? paise(ticket * 0.15) : 0);
export const services = [
  ["Local", 0, 1, 0],
  ["Express", 11, 1.25, 4],
  ["Luxury", 28, 1.08, 9],
  ["Dining", 20, 1, 7],
];
export const colors = [
  "#f04a3e",
  "#09a78d",
  "#8252df",
  "#eb9108",
  "#287be9",
  "#db4081",
  "#7e9135",
  "#955438",
];
export const dist = (a, b) =>
  Math.hypot(cities[a].x - cities[b].x, cities[a].y - cities[b].y);
export const lengthOf = (s) =>
  s.slice(1).reduce((d, b, i) => d + dist(s[i], b), 0);
export const operatingMargin = (fares, costs) =>
  fares > 0 ? (100 * (fares - costs)) / fares : null;
export const crewHourly = 120;
// Game prices in rupees per passenger-km, indexed by model and service.
export const vehicleRates = models.map(
  (_, m) => [1.25, 1.65, 2.1, 1.9, 1.8][bodyType(m)],
);
export const serviceFees = [0, 0.2, 0.5, 0.35];
export const fareRate = (model, service, premium = 0) =>
  Math.round((vehicleRates[model] + serviceFees[service] + premium) * 100) /
  100;
export const baseRate = vehicleRates[1];
export const maxPremium = 3;
export const ticketPrice = (km, premium = 0, model = 1, service = 0) =>
  Math.max(
    10,
    Math.round(
      (km * Math.round(fareRate(model, service, premium) * 100)) / 500,
    ) * 5,
  );

// Quality adds willingness to pay. A rider's sensitivity stays fixed while they wait.
export function interest(km, premium, service, minutes, model = 1) {
  const standard = ticketPrice(km);
  const markup =
    (ticketPrice(km, premium, model, service) - standard) / standard;
  const fatigue = Math.min(44, Math.max(0, minutes) / 4);
  return Math.max(
    0,
    Math.min(
      100,
      94 +
        services[service][1] +
        [0, 0, 12, 6, 8][bodyType(model)] -
        fatigue -
        81 * markup,
    ),
  );
}
function accepts(
  p,
  b,
  km,
  premium = routes[b.r].premium,
  stop = position(b)[0],
) {
  return (
    p.prepaid ||
    (p.budget ?? 0) <
      interest(
        km,
        premium,
        b.s,
        (state.time - p.since) * (towns[stop].assets?.lounge ? 0.5 : 1),
        b.m,
      )
  );
}
function rideDistance(stops, start, end) {
  return lengthOf(stops.slice(Math.min(start, end), Math.max(start, end) + 1));
}
// Quote each queued passenger using their own stop pair and time already waited.
export function queuePreview(r, proposed) {
  const line = routes[r],
    active = buses.filter(
      (b) =>
        b.r === r &&
        scheduled(b.s) &&
        !emptyRun(b) &&
        b.pending == null &&
        !busy(b),
    );
  const counts = { total: 0, current: 0, preview: 0 };
  line.stops.forEach((id, start) => {
    for (const p of towns[id].q) {
      const leg = nextRide(id, p);
      if (leg?.r !== r || p.prepaid) continue;
      const km = rideDistance(line.stops, start, line.stops.indexOf(leg.to));
      counts.total++;
      const serves = (b) => !omitted(b, line, id) && !omitted(b, line, leg.to);
      if (active.some((b) => serves(b) && accepts(p, b, km, undefined, id)))
        counts.current++;
      if (active.some((b) => serves(b) && accepts(p, b, km, proposed, id)))
        counts.preview++;
    }
  });
  return counts;
}
function beginPeriod(line) {
  return {
    start: state.time,
    revenue: (line.revenue ?? 0) + (line.sales || 0),
    cost: line.cost ?? 0,
    boards: 0,
    declines: 0,
    wait: 0,
  };
}
export function results(line) {
  const log = line.fareLog;
  return {
    premium: line.premium,
    minutes: state.time - log.start,
    boards: log.boards,
    declines: log.declines,
    wait: log.wait,
    net:
      (line.revenue ?? 0) +
      (line.sales || 0) -
      log.revenue -
      ((line.cost ?? 0) - log.cost),
  };
}
export function setPremium(line, amount) {
  if (!Number.isFinite(amount) || amount < 0 || amount > maxPremium)
    return false;
  amount = Math.round(amount * 100) / 100;
  if (amount === line.premium) return false;
  line.previousFare = results(line);
  line.premium = amount;
  line.fareLog = beginPeriod(line);
  return true;
}
// One identical pool of prospective end-to-end riders for each comparison.
export function forecast(km, premium, fleet, minutes, stops) {
  if (!fleet.length) return null;
  let tickets = 0,
    riders = 0,
    profit = 0;
  for (const b of fleet) {
    const [, seats, speed, , unit] = models[b.m],
      [, , factor, extra] = services[b.s];
    const ticket = ticketPrice(km, premium, b.m, b.s);
    const count = Math.min(
      seats,
      (30 *
        interest(
          km,
          premium,
          b.s,
          minutes * (stops && towns[stops[0]].assets?.lounge ? 0.5 : 1),
          b.m,
        )) /
        100,
    );
    tickets += ticket;
    riders += count;
    profit +=
      count *
        (ticket +
          incentive(b.m, ticket) +
          (stops && towns[stops[0]].assets?.cafe ? 6 : 0)) -
      (stops
        ? tripCost(stops, b.m, b.s).cost
        : km * (unit + extra + crewHourly / (speed * factor))) -
      (isElectric(b.m) ? km * chargePerKm : 0);
  }
  return {
    ticket: tickets / fleet.length,
    riders: riders / fleet.length,
    profit: profit / fleet.length,
  };
}
export const permit = (stops, old = []) =>
  !stops
    ? 0
    : Math.max(
        0,
        Math.ceil((lengthOf(stops) - lengthOf(old)) * 25) +
          (old.length ? 0 : 1500),
      );
export const upgrades = {
  terminal: [
    "Bus terminal",
    12000,
    "You can pin idle buses here. No coach included. Cuts route refunds by 10% once per route. 240 waiting spaces and +0.5 growth per successful review.",
  ],
  lounge: [
    "Waiting lounge",
    6500,
    "Halves the waiting penalty when riders decide whether to board.",
  ],
  cafe: ["Restaurant", 9500, "Earn ₹6 for each paid boarding here."],
  depot: [
    "Maintenance bay",
    18000,
    "Earn service fees and save 12% on outbound running costs. Cuts route refunds by 10% once per route.",
  ],
  charger: [
    "Charging station",
    14000,
    "Earn charging fees and save 30% on outbound electric running costs.",
  ],
};
export const interchangeFee = (i) => (i ? 3000 + 1000 * cities[i].size : 0);
export function invest(i, key) {
  return buildFacility(i, key, false);
}
function buildFacility(i, key, funded) {
  const t = towns[i];
  if (!available(i) || !Object.hasOwn(upgrades, key) || t.assets?.[key])
    return false;
  const price = upgrades[key][1];
  if (!funded && state.cash < price) return false;
  if (!funded) state.cash -= price;
  state.capital += price;
  (t.assets ??= {})[key] = true;
  (t.inspected ??= {})[key] = state.time;
  return true;
}
export function toggleInterchange(i) {
  return changeInterchange(i, false);
}
function changeInterchange(i, funded) {
  const t = towns[i];
  if (t?.locked) return "Stop not yet open";
  if (!i || !t) return "The hub is always an interchange";
  if (
    t.transfer &&
    (t.q.some((p) => p.transit) ||
      buses.some((b) => b.load.some((p) => p.to === i && p.dest !== i)))
  )
    return "Transfer passengers still depend on this stop";
  const fee = t.transfer ? 0 : interchangeFee(i);
  if (!funded && state.cash < fee && fee) return "Insufficient balance";
  if (!funded) state.cash -= fee;
  state.capital += fee;
  t.transfer = !t.transfer;
  connect();
  return "";
}
const campus = new Set(
  "Bhubaneswar Kolkata Delhi Patna Ranchi Pune Udaipur Bengaluru Mysuru Bhopal Nagpur Guwahati Shillong Varanasi Aligarh Kota".split(
    " ",
  ),
);
const industrial = new Set(
  "Rourkela Angul Jamshedpur Durgapur Bhilai Korba Surat Faridabad Ludhiana Gurugram Coimbatore Hosur Chandrapur Dibrugarh Tinsukia".split(
    " ",
  ),
);
export function sector(i) {
  const city = cities[i];
  if (campus.has(city.name)) return "University";
  if (industrial.has(city.name)) return "Industry";
  return { T: "Tourism", B: "Commerce", R: "Residential" }[city.type];
}
export const sourceType = (i) => (sector(i) === "Residential" ? "B" : "R");
export const qualifies = (origin, i) => cities[origin]?.type === sourceType(i);
export function attraction(i, time = state.time) {
  const hour = Math.floor(time / 60) % 24,
    weekend = Math.floor(time / 1440) % 7 >= 5;
  const factor = {
    University: weekend ? 0.65 : hour >= 6 && hour < 10 ? 2.4 : 1,
    Industry: [5, 6, 13, 14, 21, 22].includes(hour) ? 2.3 : 1,
    Tourism: weekend ? 2.4 : hour >= 8 && hour < 15 ? 1.4 : 0.8,
    Commerce: hour >= 8 && hour < 17 ? 1.5 : 1,
    Residential: hour >= 16 && hour < 21 ? 1.8 : 1,
  }[sector(i)];
  return factor * (0.55 + towns[i].dev / 100);
}
export const tier = (i) =>
  towns[i].dev >= 85
    ? "Metropolis"
    : towns[i].dev >= 65
      ? "City"
      : towns[i].dev >= 40
        ? "Town"
        : "Small town";
export const capacity = (i) => (towns[i].assets?.terminal ? 240 : 150);
export const roadRates = {
  highway: [1.25, 0.9, 0],
  forest: [0.85, 1.1, 0],
  mountain: [0.65, 1.3, 100],
  desert: [0.9, 1.2, 0],
  valley: [0.9, 1.05, 0],
  river: [1, 1, 60],
  lake: [1, 1, 80],
};
// Split the schematic polyline into non-overlapping road sections. Apply the
// slowest surface once per section and count physical crossings separately.
export function road(a, b) {
  const data = leg(region, a, b);
  if (data.road) return data.road;
  const km = dist(a, b),
    events = data.phases;
  const cuts = [
    ...new Set([0, 1, ...events.flatMap((p) => [p.start, p.end])]),
  ].sort((x, y) => x - y);
  let timed = 0,
    weighted = 0,
    highway = 0;
  for (let j = 1; j < cuts.length; j++) {
    const start = cuts[j - 1],
      end = cuts[j],
      span = (end - start) * km;
    const active = events.filter((p) => p.start < end && p.end > start);
    const rates = active.map((p) => roadRates[p.kind]);
    if (!rates.length && km >= 75) {
      rates.push(roadRates.highway);
      highway += span;
    }
    timed += span / (rates.length ? Math.min(...rates.map((r) => r[0])) : 1);
    weighted += span * (rates.length ? Math.max(...rates.map((r) => r[1])) : 1);
  }
  return (data.road = {
    km,
    timed,
    weighted,
    highway,
    tolls: events.reduce((sum, p) => sum + roadRates[p.kind][2], 0),
  });
}
function savings(i, m) {
  const assets = towns[i].assets;
  if (Object.keys(assets || {}).some((k) => overdue(towns[i], k))) return 1.08;
  return (
    (assets?.depot ? 0.88 : 1) *
    (isElectric(m) && assets?.charger && !towns[i].outage ? 0.7 : 1)
  );
}
export function tripCost(stops, m, s) {
  let cost = 0,
    tolls = 0,
    minutes = 0,
    highway = 0,
    adjustment = 0;
  const unit = models[m][4] + services[s][3];
  for (let i = 1; i < stops.length; i++) {
    const a = stops[i - 1],
      p = road(a, stops[i]);
    const operating = unit * p.weighted * savings(a, m);
    cost += operating + p.tolls;
    tolls += p.tolls;
    highway += p.highway;
    adjustment += operating - unit * p.km;
    minutes += (60 * p.timed) / (models[m][2] * services[s][2]);
  }
  return {
    minutes,
    tolls,
    highway,
    adjustment,
    cost: cost + (minutes * crewHourly) / 60,
  };
}

export const growthGoal = (i) =>
  Math.ceil(cities[i].size * 2 + towns[i].dev / 12);
const freshGame = () => ({
  linkBooks: [],
  linkOrders: [],
  nextOrder: 1,
  bankrupt: null,
  expansion: null,
  growthBackup: null,
  manager: {
    reserve: false,
    floor: 0,
    log: [],
    jobs: 0,
    deferred: {},
    ceoSince: null,
    vpSince: null,
    maintenance: 0,
    rate: 15,
    cap: 100000,
    opening: 125000,
    openSpent: 0,
    report: null,
    auditStart: 360,
    nextBuild: 0,
    spent: 0,
    works: [],
  },
  challenge: null,
  nextFest: 540,
  lastFestival: null,
  festivalLedger: {},
  round: 0,
  bonuses: 0,
  capital: 0,
  bank: {
    serial: 0,
    loans: [],
    interest: 0,
    repaid: 0,
    closed: 0,
    history: [],
    opening: 0,
    last: null,
  },
  idleCost: 0,
  serviceBook: {},
  sold: [],
  cash: 125000,
  riders: 0,
  time: 360,
  returning: [],
  lastCall: 0,
  nextEvent: 540 + Math.floor(Math.random() * 120),
  routes: [],
  buses: [],
  towns: cities.map((c) => ({
    dev: 30 + c.size * 8,
    transfer: !c.id,
    q: [],
    served: 0,
    qualified: 0,
    demand: 0,
    visits: 0,
  })),
});
export const state = freshGame();
const { routes, buses, towns } = state;
// Transient map feedback stays out of the saved simulation.
export const stopActivity = new Map();
function recordStop(id, on, off, fares) {
  if (!on && !off) return;
  const now = performance.now();
  const last = stopActivity.get(id);
  if (last && now - last.start < 350) {
    last.on += on;
    last.off += off;
    last.fares += fares;
  } else stopActivity.set(id, { on, off, fares, start: now });
}
export const available = (i) => !!towns[i] && !towns[i].locked;
export const openCities = () => cities.filter((c) => available(c.id));
export const openingSize = 6;
export function expansionGoal() {
  return Math.min(4, 1 + Math.ceil((openCities().length - openingSize) / 4));
}
function seedRegion() {
  const nearest = cities.slice(1).sort((a, b) => dist(0, a.id) - dist(0, b.id));
  const seeds = new Set([0]);
  for (const type of ["R", "B", "T"]) {
    if (cities[0].type !== type)
      seeds.add(nearest.find((c) => c.type === type).id);
  }
  // Each region needs a reachable festival host from the first morning.
  const hosts = new Set(calendar[region.id].map(([, place]) => place));
  seeds.add(nearest.find((c) => hosts.has(c.name)).id);
  for (const c of nearest) {
    if (seeds.size >= openingSize) break;
    seeds.add(c.id);
  }
  towns.forEach((t, i) => {
    if (!seeds.has(i)) t.locked = true;
  });
  state.expansion = { progress: 0, latest: null };
  state.round = calendar[region.id].findIndex(([, place]) =>
    nearest.some((c) => c.name === place && seeds.has(c.id)),
  );
}
function expand(growing) {
  const expansion = state.expansion;
  if (!expansion || !growing.length || !towns.some((t) => t.locked)) return;
  const goal = expansionGoal();
  expansion.progress += growing.length;
  if (expansion.progress < goal) return;
  // Prefer the closest unserved neighbour of a town that grew this review.
  let parent,
    id,
    km = Infinity;
  for (const i of growing)
    for (const c of cities) {
      if (!towns[c.id].locked) continue;
      const distance = dist(i, c.id);
      if (distance < km) {
        km = distance;
        parent = i;
        id = c.id;
      }
    }
  delete towns[id].locked;
  expansion.latest = { id, parent, time: state.time };
  expansion.progress = Math.min(expansionGoal() - 1, expansion.progress - goal);
}
// Preserve the original progression when the player briefly reveals all stops.
export function setGrowth(enabled) {
  if (enabled === !!state.expansion) return;
  if (!enabled) {
    state.growthBackup = {
      progress: state.expansion,
      hidden: cities.filter((c) => !available(c.id)).map((c) => c.id),
    };
    state.expansion = null;
    for (const t of towns) delete t.locked;
  } else {
    if (state.growthBackup) {
      state.expansion = state.growthBackup.progress;
      for (const i of state.growthBackup.hidden) towns[i].locked = true;
      state.growthBackup = null;
    } else seedRegion();
    const keep = new Set(routes.flatMap((r) => r.stops));
    if (state.challenge) keep.add(state.challenge.dest);
    for (const c of state.returning) keep.add(c.base);
    for (const b of buses) if (b.work?.crew) keep.add(b.work.crew.base);
    towns.forEach((t, i) => {
      if (
        keep.has(i) ||
        t.transfer ||
        t.assets ||
        t.q.length ||
        t.closed ||
        t.outage
      )
        delete t.locked;
    });
    if (!hostOpen(state.round))
      state.round = festivalOptions().findIndex((_, i) => hostOpen(i));
  }
}

export function resetGame(progressive = !!state.expansion) {
  stopActivity.clear();
  const fresh = freshGame();
  routes.length = buses.length = 0;
  towns.splice(0, towns.length, ...fresh.towns);
  Object.assign(state, { ...fresh, towns, routes, buses });
  if (progressive) seedRegion();
  connect();
}
export function nextColor() {
  return (
    colors.find((color) => !routes.some((r) => r.color === color)) ??
    colors[routes.length % colors.length]
  );
}
// A vehicle's lifetime distance survives transfers, servicing and resale.
export const serviceInterval = 10000;
export const defaultHealth = 30;
const servicePeriod = 5 * 1440;
export const serviceTimeLeft = (b) =>
  servicePeriod - (state.time - (b.lastService ?? state.time));
export const serviceDue = (b) =>
  b.sinceService >= serviceInterval || serviceTimeLeft(b) <= 0;
export const electricRange = 360;
function initialiseBus(b) {
  // Retire personal service overrides from older saves.
  delete b.schedule;
  b.km ??= 0;
  b.sinceService ??= 0;
  b.acquired ??= state.time;
  if (b.r === -1) b.idleSince ??= state.time;
  // Older saves have mileage but no reliable workshop date.
  b.lastService ??= state.time;
  b.priorDays ??= b.used ? Math.ceil(b.km / 500) : 0;
  b.services ??= 0;
  b.repairs ??= 0;
  b.accidents ??= 0;
  if (isElectric(b.m)) b.range ??= electricRange;
  return b;
}
export function ageDays(b) {
  return (
    (b.priorDays ?? Math.ceil(b.km / 500)) +
    Math.max(0, Math.floor((state.time - (b.acquired ?? state.time)) / 1440))
  );
}
export const onboardFares = (b) =>
  b.load.reduce((n, p) => n + (p.paid ?? 0), 0);
export function condition(b) {
  return Math.max(
    5,
    Math.round(
      100 -
        Math.min(40, b.km / 2500 + ageDays(b) / 15) -
        (40 * b.sinceService) / serviceInterval,
    ),
  );
}
// Independent checks at 25 km milestones, never per animation frame.
export function failureRisk(b) {
  if (b.km < 500) return 0;
  const overdue = Math.max(
    0,
    b.sinceService / serviceInterval - 1,
    -serviceTimeLeft(b) / servicePeriod,
  );
  return Math.min(
    0.95,
    Math.min(0.09, b.km / 800000 + ageDays(b) / 8000) +
      0.01 * Math.min(1, b.sinceService / serviceInterval) +
      0.13 * overdue ** 2,
  );
}
export const busy = (b) =>
  !!(
    b.vpService ||
    b.powerWait ||
    b.work ||
    b.booked ||
    b.stuck ||
    (b.special && b.r === -1)
  );
export function salePrice(b) {
  return Math.floor(
    models[b.m][3] *
      Math.max(
        0.12,
        0.79 - b.km / 130000 - (100 - condition(b)) * 0.004 - b.repairs * 0.012,
      ),
  );
}
export function sellBus(b) {
  const index = buses.indexOf(b);
  if (index < 0 || b.terminal != null || busy(b) || b.r !== -1 || b.load.length)
    return false;
  state.cash += salePrice(b);
  buses.splice(index, 1);
  return true;
}
// The first listing keeps its old ID so sales in pre-upgrade saves persist.
export function listings() {
  const day = Math.floor(state.time / 1440);
  return models
    .flatMap((model, m) => {
      const batch = (day * 29 + m * 17 + region.cities.length) % 53;
      return Array.from({ length: 2 + (batch % 3) }, (_, slot) => {
        const seed = (batch + slot * 19) % 53;
        const b = {
          m,
          km: 8500 + seed * 850 + slot * 325,
          sinceService: 450 + ((seed * 371) % 3900),
          repairs: Math.floor(seed / 14),
          key: slot ? -((day * 10 + m) * 4 + slot) : day * 10 + m,
        };
        return {
          ...b,
          price: Math.round((salePrice(b) + model[3] * 0.065) / 50) * 50,
        };
      });
    })
    .filter((o) => !state.sold.includes(o.key));
}
export function buyUsed(key) {
  const offer = listings().find((b) => b.key === key);
  if (!offer || offer.price > state.cash) return false;
  state.cash -= offer.price;
  receiveUsed(offer, 0);
  return true;
}
function receiveUsed(offer, service) {
  const { m, km, sinceService, repairs, key } = offer;
  state.sold.push(key);
  deploy(-1, m, service);
  Object.assign(buses.at(-1), {
    km,
    sinceService,
    repairs,
    priorDays: Math.ceil(km / 500),
    used: true,
  });
}
export function serviceQuote(b) {
  const station = (b.r === -1 ? [b.base ?? 0, 0] : routes[b.r].stops).find(
    (i) => towns[i].assets?.depot,
  );
  const depot = station != null;
  return {
    price: Math.round(
      (models[b.m][3] * 0.025 + (100 - condition(b)) * 15) * (depot ? 0.75 : 1),
    ),
    minutes: depot ? 45 : 90,
    station,
  };
}
export function due(b) {
  return (
    serviceDue(b) ||
    (b.sinceService > 0 && condition(b) <= engineeringThreshold(b))
  );
}
function autoService(b) {
  if (!busy(b) && !b.relief && b.pending == null && due(b)) bookService(b);
}
export function needsCover(b) {
  return (
    b.r >= 0 &&
    !(routes[b.r].special <= state.time) &&
    (!b.relief || b.duty === "extra") &&
    b.work &&
    !b.work.kind.endsWith("charge")
  );
}
export function buyIdle(m, s) {
  if (!models[m] || !services[s] || state.cash < models[m][3]) return false;
  state.cash -= models[m][3];
  deploy(-1, m, s);
  return true;
}
export function terminals() {
  return cities.filter((c) => towns[c.id].assets?.terminal);
}
export const keepsSpares = (line) =>
  line.manager?.reserve ?? state.manager.reserve;
export const routeSpares = (r) => buses.filter((b) => b.reserveRoute === r);
function releaseSpare(b) {
  if (b.r === -1 && b.base != null) b.parked = b.base;
  delete b.reserveRoute;
  if (!b.pinned && !b.relief) delete b.base;
}
export function setReserve(r, enabled) {
  if (r === -1) state.manager.reserve = enabled;
  else if (routes[r]?.manager && !routes[r].special)
    routes[r].manager.reserve = enabled;
  else return;
  positionSpares();
}
// Sample each stop and the middle of each track section. Compare one or two
// bases by worst response time plus demand-weighted mean response time.
function bestBases(line, team) {
  const choices = [],
    samples = [];
  let km = 0;
  line.stops.forEach((id, at) => {
    if (at) {
      const [a, b, c] = leg(region, line.stops[at - 1], id).points;
      const length = gap(a, b) + gap(b, c);
      samples.push({ km: km + length / 2, weight: 1 });
      km += length;
    }
    if (!towns[id].closed) {
      choices.push({ id, km });
      samples.push({ km, weight: 1 + Math.min(3, towns[id].q.length / 30) });
    }
  });
  const time = (bus, distance) =>
    isElectric(bus.m) && distance > bus.range
      ? 1e4
      : (60 * distance) / models[bus.m][2];
  let best = Infinity,
    bases = [];
  for (const a of choices)
    for (const b of team.length === 2 ? choices : [null]) {
      if (a === b && choices.length > 1) continue;
      if (
        team[1]?.r >= 0 &&
        choices.some((c) => c.id === team[1].base) &&
        b.id !== team[1].base
      )
        continue;
      let worst = 0,
        total = 0,
        weight = 0;
      for (const site of samples) {
        let minutes = time(team[0], Math.abs(a.km - site.km));
        if (b)
          minutes = Math.min(minutes, time(team[1], Math.abs(b.km - site.km)));
        worst = Math.max(worst, minutes);
        total += minutes * site.weight;
        weight += site.weight;
      }
      // Avoid moving coaches for negligible improvements.
      const score =
        worst +
        total / weight +
        Number(team[0].base !== a.id) +
        (b ? Number(team[1].base !== b.id) : 0);
      if (score < best) {
        best = score;
        bases = [a.id, b?.id];
      }
    }
  return bases;
}
// Empty spare movements use the same driving loop, road profile and meter as
// regular service. The assigned base and the current location are distinct.
export const emptyRun = (b) => b.duty === "position" || b.duty === "pickup";
function parkSpare(b, id) {
  b.parked = id;
  if (b.reserveRoute != null) b.base = id;
  dispatch(b, -1);
}
function moveSpare(b, r, origin, target, pickupDir) {
  const line = routes[r],
    s = line.stops;
  const at = s.indexOf(origin),
    end = s.indexOf(target);
  if (end < 0) return;
  Object.assign(b, {
    r,
    at,
    dir: Math.sign(end - at) || pickupDir || 1,
    t: 0,
    delay: 0,
    relief: true,
    duty: pickupDir ? "pickup" : "position",
    target,
    pickupDir,
  });
  delete b.idleSince;
  delete b.parked;
  if (at < 0) {
    // A spare coming from a different route joins along connected tracks.
    b.entry = responsePaths(cities[target], true)(origin).edges;
    b.dir = b.entry[0].dir;
  }
  if (origin === target) arriveSpare(b, line, origin);
}
function arriveSpare(b, line, id) {
  delete b.entry;
  b.at = line.stops.indexOf(id);
  if (b.duty === "pickup" && b.reserveRoute != null && !towns[id].closed) {
    b.dir = b.pickupDir;
    b.duty = "extra";
    delete b.target;
    delete b.pickupDir;
    board(b, id);
    if (b.load.length) {
      line.extraRuns = (line.extraRuns || 0) + 1;
      note(
        b,
        line,
        "Extra service · " + b.load.length + " boarded at " + cities[id].name,
      );
      return;
    }
  }
  if (
    b.reserveRoute != null &&
    b.base !== id &&
    !towns[b.base]?.closed &&
    line.stops.includes(b.base)
  ) {
    moveSpare(b, b.r, id, b.base);
  } else parkSpare(b, id);
}
// One temporary run per line. Compare willing riders in each direction with
// seats already on the way. Do not dispatch another bus for the same queue.
function peakService(r) {
  const line = routes[r],
    s = line.stops;
  if (
    !line.manager?.enabled ||
    !keepsSpares(line) ||
    line.special ||
    line.weather?.speed === 0 ||
    s.some((id) => towns[id].closed)
  )
    return;
  const spares = routeSpares(r);
  if (
    !spares.length ||
    spares.some((b) => b.duty === "extra" || b.duty === "pickup")
  )
    return;
  const regular = buses.filter(
    (b) =>
      b.r === r && scheduled(b.s) && !b.relief && !busy(b) && b.pending == null,
  );
  if (!regular.length || buses.some((b) => b.r === r && needsCover(b))) return;
  const seats = regular.reduce((n, b) => n + models[b.m][1], 0);
  const load = regular.reduce((n, b) => n + b.load.length, 0);
  if (load + waiting(r) < seats * 0.75) return;
  let best;
  for (const b of spares) {
    if (
      !scheduled(b.s) ||
      !readySpare(b) ||
      b.base == null ||
      condition(b) <= (engineeringThreshold(b) ?? 0)
    )
      continue;
    const start = s.indexOf(b.base);
    if (start < 0) continue;
    for (const [at, id] of s.entries()) {
      if (towns[id].q.length < 4) continue;
      const approach =
        start <= at ? s.slice(start, at + 1) : s.slice(at, start + 1).reverse();
      const eta =
        tripCost(approach, b.m, 0).minutes / (line.weather?.speed || 1);
      if (eta > 15) continue;
      for (const dir of [1, -1]) {
        if (s[at + dir] == null) continue;
        let willing = 0,
          oldest = 0;
        for (const p of towns[id].q) {
          const ride = nextRide(id, p);
          if (ride?.r !== r) continue;
          const end = s.indexOf(ride.to);
          if (
            (end - at) * dir <= 0 ||
            !accepts(p, b, rideDistance(s, at, end), line.premium, id)
          )
            continue;
          willing++;
          oldest = Math.max(oldest, state.time - p.since);
        }
        if (oldest < 5) continue;
        for (const o of regular) {
          if (!stopReason(line, at, dir, o)) continue;
          const approaching =
            o.at + o.dir === at &&
            (o.dir === dir || at === 0 || at === s.length - 1);
          const remaining = approaching
            ? ((1 - o.t) * tripCost([s[o.at], id], o.m, o.s).minutes) /
              (line.weather?.speed || 1)
            : Infinity;
          if (
            remaining <= Math.max(5, eta) ||
            (o.at === at &&
              o.dir === dir &&
              o.delay > 0 &&
              o.delay <= Math.max(5, eta))
          )
            willing -=
              models[o.m][1] - o.load.filter((p) => p.to !== id).length;
        }
        if (willing < 4) continue;
        const score =
          (Math.min(willing, models[b.m][1]) * (1 + oldest / 30)) /
          (1 + eta / 5);
        if (!best || best.score < score) best = { b, id, dir, score };
      }
    }
  }
  if (!best) return;
  const { b, id, dir } = best;
  if (id !== b.base)
    note(b, line, "Extra pickup · heading to " + cities[id].name);
  moveSpare(b, r, b.base, id, dir);
}

function positionSpares() {
  const lines = [];
  let launches = 0;
  routes.forEach((line, r) => {
    if (!line.manager?.enabled || line.special) return;
    const active = buses.filter((b) => b.r === r && !b.relief);
    if (!active.length) {
      launches++;
      return;
    }
    if (!keepsSpares(line) || !line.stops.some((i) => !towns[i].closed)) return;
    lines.push({
      line,
      r,
      team: [],
      risk: active.reduce((n, b) => n + b.load.length + 1, 0),
    });
  });
  const previous = new Map();
  for (const b of buses) {
    if (b.relief) {
      const owner = lines.find((l) => l.r === b.r);
      if (owner) {
        owner.team.push(b);
        if (b.duty && b.reserveRoute != null && towns[b.base]?.closed) {
          const nearest = owner.line.stops
            .filter((i) => !towns[i].closed)
            .sort((a, c) => dist(a, b.base) - dist(c, b.base))[0];
          b.base = nearest;
          if (emptyRun(b) && !b.entry) {
            b.target = nearest;
            b.duty = "position";
            if (!b.t && position(b)[0] === nearest) parkSpare(b, nearest);
          }
        }
      } else {
        releaseSpare(b);
        if (b.duty && !b.t && !b.load.length && !busy(b))
          parkSpare(b, position(b)[0]);
        else if (b.duty) delete b.base;
      }
      continue;
    }
    if (b.reserveRoute == null) continue;
    const owner = lines.find((l) => l.r === b.reserveRoute);
    if (b.vpService && owner) {
      owner.team.push(b);
      continue;
    }
    if (owner && b.r === -1) previous.set(b, { r: owner.r, base: b.base });
    releaseSpare(b);
  }
  const free = pool().filter(
    (b) => !isElectric(b.m) || b.range >= electricRange * 0.3,
  );
  lines.sort((a, b) => b.risk - a.risk);
  // Give each route a first responder before assigning second coaches.
  for (let pass = 0; pass < 2; pass++)
    for (const entry of lines) {
      if (entry.team.length > pass || free.length <= launches) continue;
      const rank = (b) =>
        Number(previous.get(b)?.r === entry.r) * 1000 +
        models[b.m][1] +
        models[b.m][2] * 0.5 +
        condition(b) * 0.25;
      free.sort((a, b) => rank(a) - rank(b));
      const spare = free.pop();
      spare.reserveRoute = entry.r;
      spare.base = previous.get(spare)?.base;
      entry.team.push(spare);
    }
  for (const { line, team } of lines) {
    const parked = team.filter((b) => b.r === -1 && !b.vpService);
    if (!parked.length) continue;
    const travelling = team.find((b) => b.r >= 0 && b.base != null);
    const bases =
      travelling &&
      parked[0].base != null &&
      line.stops.includes(parked[0].base) &&
      !towns[parked[0].base].closed &&
      parked[0].base !== travelling.base
        ? [parked[0].base]
        : bestBases(line, travelling ? [parked[0], travelling] : parked);
    parked.forEach((b, i) => {
      const origin = b.parked ?? b.base ?? 0;
      b.base = bases[i];
      if (origin !== b.base) moveSpare(b, b.reserveRoute, origin, b.base);
      else b.parked = origin;
      if (
        previous.get(b)?.r !== b.reserveRoute ||
        previous.get(b)?.base !== b.base
      )
        note(
          b,
          line,
          (b.duty ? "Repositioning to " : "Spare positioned at ") +
            cities[b.base].name,
        );
    });
  }
}
export function setBase(b, i) {
  if (!buses.includes(b) || b.r !== -1 || busy(b)) return false;
  if (i === -1) {
    delete b.pinned;
    releaseSpare(b);
  } else {
    if (!towns[i]?.assets?.terminal || towns[i].closed) return false;
    releaseSpare(b);
    b.parked = b.base = i;
    b.pinned = true;
  }
  return true;
}
export function rescueTeam(b) {
  return b.work?.call == null
    ? []
    : buses.filter((s) => s.call === b.work.call);
}
function dispatchRescues() {
  const covered = new Set();
  for (const spare of buses) {
    if (spare.call == null) continue;
    const target = buses.find(
      (b) => b.r === spare.r && b.work?.call === spare.call,
    );
    if (target && !spare.work) {
      covered.add(target);
      continue;
    }
    delete spare.call;
    if (spare.rescue) {
      dispatch(spare, -1);
      continue;
    }
    if (spare.load.length || busy(spare)) spare.pending = -1;
    else dispatch(spare, -1);
  }
  for (const b of buses) {
    if (!needsCover(b) || b.work.kind === "Workshop") continue;
    const line = routes[b.r];
    if (line.weather?.speed === 0) continue;
    const team = rescueTeam(b);
    // Arrived coaches already removed their riders from b.load.
    let missing =
      b.load.length -
      team.reduce((n, s) => n + (s.rescue ? models[s.m][1] : 0), 0);
    if (team.length && missing <= 0) continue;
    const p = busPoint(b);
    let path;
    const candidates = [];
    for (const spare of buses) {
      const i = spare.base;
      if (
        i == null ||
        (spare.reserveRoute != null && spare.reserveRoute !== b.r) ||
        spare.r !== -1 ||
        busy(spare) ||
        due(spare) ||
        towns[i].closed
      )
        continue;
      path ??= responsePaths(p);
      const way = path(i),
        km = way.km;
      if (isElectric(spare.m) && spare.range < km) continue;
      candidates.push({ spare, km, way, eta: km / models[spare.m][2] });
    }
    candidates.sort((a, c) => a.eta - c.eta);
    while (candidates.length && (!team.length || missing > 0)) {
      const { spare, km, way } = candidates.shift();
      const travel = 1 + (60 * km) / models[spare.m][2];
      b.work.call ??= ++state.lastCall;
      Object.assign(spare, {
        r: b.r,
        at: b.at,
        dir: b.dir,
        t: b.t,
        relief: true,
        call: b.work.call,
        rescue: { ...p, ...way, travel, left: travel },
      });
      covered.add(b);
      team.push(spare);
      missing -= models[spare.m][1];
    }
  }
  return covered;
}
function meetCoach(b, minutes) {
  const trip = b.rescue;
  const spent = Math.min(trip.left, minutes);
  trip.left -= spent;
  const km = (trip.km * spent) / trip.travel;
  const cost = km * models[b.m][4];
  b.km += km;
  b.sinceService += km;
  if (isElectric(b.m)) b.range = Math.max(0, b.range - km);
  b.net -= cost;
  state.cash -= cost;
  routes[b.r].cost += cost;
  if (trip.left > 0) return 0;
  const target = buses.find((o) => o.r === b.r && o.work?.call === b.call);
  delete b.rescue;
  if (!target) return 0;
  Object.assign(b, { at: target.at, dir: target.dir, t: target.t });
  const pickup = target.load.splice(0, models[b.m][1]);
  const reached = state.time - (minutes - spent);
  if (target.work.waiting) {
    const report = target.incident;
    const wait = Math.max(
      0,
      Math.min(reached, target.work.crew.arrival) - report.started,
    );
    if (reached < target.work.crew.arrival) report.helped += pickup.length;
    refundRiders(target, report, pickup, wait);
  }
  b.load.push(...pickup);
  paySpare(b, pickup.length, trip.km * models[b.m][4]);
  return minutes - spent;
}

function readySpare(b) {
  return (
    b.terminal == null &&
    b.r === -1 &&
    !busy(b) &&
    !due(b) &&
    !towns[b.base]?.closed
  );
}
// Cover is pooled by route. When two coaches are out, either one may
// return first. Only the excess relief buses finish their trips and leave.
function coverRoutes() {
  const covered = dispatchRescues();
  const demand = new Map();
  for (const b of buses)
    if (needsCover(b) && !covered.has(b)) {
      const managedVisit =
        routes[b.r].manager?.enabled && b.work.kind === "Workshop";
      if (managedVisit && !scheduled(b.s)) continue;
      if (!demand.has(b.r)) demand.set(b.r, []);
      demand.get(b.r).push(managedVisit ? b.s : null);
    }
  for (const b of buses) {
    if (!b.relief || b.duty || b.terminal != null || b.call != null) continue;
    const needed = demand.get(b.r);
    if (needed?.length && !busy(b)) {
      delete b.pending;
      const match = needed.indexOf(b.s);
      needed.splice(match < 0 ? 0 : match, 1);
    } else if (b.load.length || busy(b)) b.pending = -1;
    else dispatch(b, -1);
  }
  for (const [r, jobs] of demand) {
    if (routes[r].weather?.speed === 0) continue;
    for (const service of jobs) {
      const spare = buses
        .filter(
          (b) =>
            readySpare(b) &&
            (service != null || scheduled(b.s)) &&
            (b.reserveRoute == null || b.reserveRoute === r) &&
            (!isElectric(b.m) || b.range > 0),
        )
        .sort(
          (a, b) =>
            Number(b.reserveRoute === r) - Number(a.reserveRoute === r) ||
            condition(b) - condition(a),
        )[0];
      if (!spare) continue;
      if (service != null) {
        spare.originalService = spare.s;
        spare.s = service;
        note(spare, routes[r], "Workshop cover · " + services[service][0]);
      }
      spare.relief = true;
      dispatch(spare, r);
      paySpare(spare);
    }
  }
}
export function accidentRisk(b) {
  return (
    (0.002 + 0.01 * (1 - condition(b) / 100)) * (routes[b.r]?.weather ? 2 : 1)
  );
}

// Route and idle-fleet expenses already contain the invoice. Credit only
// the provider's margin to cash, keeping internal transfers out of profit.
function serviceCredit(b, key, station, fees, costs, provider) {
  const owner = routes[b.r] ?? state;
  const book = (owner.serviceBook ??= {});
  const entry = (book[key] ??= { jobs: 0, fees: 0, costs: 0 });
  entry.jobs++;
  entry.fees += fees;
  entry.costs += costs;
  const margin = fees - costs;
  state.cash += margin;
  if (station != null) {
    const site = towns[station];
    site.serviceNet = (site.serviceNet || 0) + margin;
  }
  if (provider) {
    provider.serviceNet = (provider.serviceNet || 0) + margin;
    provider.net += margin;
  }
}
export function serviceResults(
  lines = [state, ...routes, state.festivalLedger],
) {
  const totals = {};
  for (const key of ["maintenance", "charging", "spares"]) {
    const row = (totals[key] = { jobs: 0, fees: 0, costs: 0 });
    for (const line of lines) {
      const entry = line.serviceBook?.[key];
      if (!entry) continue;
      for (const field of ["jobs", "fees", "costs"]) row[field] += entry[field];
    }
  }
  return totals;
}
function paySpare(b, passengers = 0, travelCost = 0) {
  // Deadhead running costs were already paid during the drive.
  const fee = 250 + 10 * passengers;
  chargeExpense(b, fee, "spareCost");
  serviceCredit(b, "spares", b.base, fee + travelCost, 100 + travelCost, b);
}

function chargeExpense(b, amount, category, funded = false) {
  const line = operator(b);
  const book = bookFor(b);
  if (book) book.other += amount;
  b[category] = (b[category] || 0) + amount;
  if (!funded) state.cash -= amount - spendPetty(line, amount);
  b.net -= amount;
  if (line) {
    line.cost = (line.cost || 0) + amount;

    line[category] = (line[category] || 0) + amount;
    line.upkeep = (line.upkeep || 0) + amount;
  } else state.idleCost += amount;
}
// Responders use the same projected kilometres and incident coordinates as the map.
// Use the bus tracks in both directions. Seed both ends of the incident leg
// with the exact partial distance, then find shortest paths back to the site.
const gap = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
const xy = ({ x, y }) => ({ x, y });
function fromTrack(a, b, t) {
  return { ...leg(region, a, b).at(t), edge: [a, b, t] };
}
function responsePaths(site, trace = false) {
  const links = cities.map(() => []),
    best = new Map(),
    pending = new Set();
  for (const { stops } of routes) {
    for (let i = 1; i < stops.length; i++) {
      const a = stops[i - 1],
        b = stops[i];
      const points = leg(region, a, b).points.map(xy);
      links[a].push({ to: b, points, dir: -1 });
      links[b].push({ to: a, dir: 1, points: [...points].reverse() });
    }
  }
  function offer(id, points, edges = []) {
    const km = points.slice(1).reduce((n, p, i) => n + gap(p, points[i]), 0);
    if ((best.get(id)?.km ?? Infinity) <= km) return;
    best.set(id, trace ? { points, km, edges } : { points, km });
    pending.add(id);
  }
  if (site.edge) {
    const [a, b, t] = site.edge,
      [start, bend, end] = leg(region, a, b).points.map(xy);
    const before = t * (gap(start, bend) + gap(bend, end)) < gap(start, bend);
    offer(a, before ? [start, xy(site)] : [start, bend, xy(site)]);
    offer(b, before ? [end, bend, xy(site)] : [end, xy(site)]);
  } else offer(site.id, [xy(site)]);
  while (pending.size) {
    const id = [...pending].reduce((a, b) =>
      best.get(a).km < best.get(b).km ? a : b,
    );
    pending.delete(id);
    for (const link of links[id]) {
      offer(
        link.to,
        [...link.points].reverse().slice(0, -1).concat(best.get(id).points),
        trace
          ? [{ from: link.to, to: id, dir: link.dir }, ...best.get(id).edges]
          : undefined,
      );
    }
  }
  return (base) => {
    if (best.has(base)) return best.get(base);
    // An isolated station joins the nearest reachable stop.
    const via = [...best.keys()].reduce((a, b) =>
      dist(base, a) < dist(base, b) ? a : b,
    );
    const access = leg(region, base, via).points.map(xy);
    const rest = best.get(via);
    return {
      points: access.slice(0, -1).concat(rest.points),
      km: gap(access[0], access[1]) + gap(access[1], access[2]) + rest.km,
      access,
      ...(trace
        ? { edges: [{ from: base, to: via, dir: 1 }, ...rest.edges] }
        : {}),
    };
  };
}
export function responsePoint(trip, fraction) {
  const points = trip.points;
  if (!points) return trip;
  let left = trip.km * fraction;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1],
      b = points[i],
      d = gap(a, b);
    if (!d) continue;
    if (left <= d) {
      return {
        x: a.x + ((b.x - a.x) * left) / d,
        y: a.y + ((b.y - a.y) * left) / d,
        angle: Math.atan2(b.y - a.y, b.x - a.x),
      };
    }
    left -= d;
  }
  return trip;
}
export function busPoint(bus) {
  if (bus.rescue)
    return responsePoint(bus.rescue, 1 - bus.rescue.left / bus.rescue.travel);
  const [a, b] = position(bus);
  return bus.dir < 0 ? fromTrack(b, a, 1 - bus.t) : fromTrack(a, b, bus.t);
}
const responseKinds = {
  "Roadside repair": "Repair van",
  "Accident repair": "Ambulance",
  "Mobile charge": "Charging van",
};
function sendCrew(kind, site) {
  const { x, y, angle = 0 } = site,
    path = responsePaths(site);
  const facility = kind === "Charging van" ? "charger" : "depot";
  let base = 0,
    km = Infinity;
  const localFireStation =
    kind === "Fire truck" &&
    routes.some((line) =>
      line.stops.some((i) => !towns[i].closed && !path(i).access),
    );
  for (const c of cities) {
    if (
      !available(c.id) ||
      towns[c.id].closed ||
      (kind === "Charging van" && towns[c.id].outage) ||
      (c.id && kind !== "Fire truck" && !towns[c.id].assets?.[facility])
    )
      continue;
    const route = path(c.id);
    if (localFireStation && route.access) continue;
    const d = route.km;
    if (d < km) {
      km = d;
      base = c.id;
    }
  }
  // Two minutes to mobilise, then 90 km/h on the network.
  // A company vehicle can stage away from a contractor depot.
  let owned;
  for (const c of cities) {
    const t = towns[c.id],
      unit = t.units?.[kind];
    if (
      !unit ||
      t.closed ||
      !available(c.id) ||
      (kind === "Charging van" && t.outage) ||
      state.time - unit.last >= serviceCycle
    )
      continue;
    if (
      buses.some(
        (b) =>
          b.work?.crew?.owned &&
          b.work.crew.base === c.id &&
          b.work.crew.kind === kind,
      ) ||
      state.returning.some(
        (v) =>
          v.owned &&
          v.kind === kind &&
          v.base === c.id &&
          v.homeAt > state.time,
      )
    )
      continue;
    const d = path(c.id).km;
    if (d <= km) {
      owned = unit;
      base = c.id;
      km = d;
    }
  }
  if (owned) owned.calls++;
  const travel = owned ? 1 + (km * 60) / 105 : 2 + (km * 60) / 90;
  return {
    kind,
    base,
    x,
    y,
    angle,
    ...path(base),
    ...(owned ? { owned: true } : {}),
    travel,
    arrival: state.time + travel,
  };
}
function roadside(b) {
  const job = b.work;
  if (b.r >= 0 && job && responseKinds[job.kind] && !job.crew)
    job.crew = sendCrew(responseKinds[job.kind], busPoint(b));
}
export function crewProgress(c) {
  const remaining =
    c.homeAt == null ? c.arrival - state.time : c.homeAt - state.time;
  return Math.max(
    0,
    Math.min(
      1,
      c.homeAt == null ? 1 - remaining / c.travel : remaining / c.travel,
    ),
  );
}
function recall(crew, at = state.time) {
  if (!crew) return;
  // A cancelled route turns the vehicle around wherever it is.
  const elapsed = Math.max(
    0,
    Math.min(crew.travel, at - crew.arrival + crew.travel),
  );
  if (at + elapsed > state.time)
    state.returning.push({ ...crew, homeAt: at + elapsed });
}
function fireResponse(event, site, line) {
  if (event.crew) {
    if (!event.crew.points)
      Object.assign(event.crew, responsePaths(site)(event.crew.base));
    return;
  }
  event.crew = sendCrew("Fire truck", site);
  event.fee = paise(300 + 15 * event.crew.km);
  state.cash -= event.fee - spendPetty(line, event.fee);
  if (line) {
    line.cost += event.fee;
    line.disruptionCost = (line.disruptionCost || 0) + event.fee;
    line.upkeep = (line.upkeep || 0) + event.fee;
  } else state.idleCost += event.fee;
  event.until = Math.max(event.until, event.crew.arrival + 10);
}
function responders() {
  for (const b of buses) roadside(b);
  for (const line of routes) {
    const storm = line.weather;
    if (storm?.speed === 0 && !storm.crew?.points) {
      const k = blockIndex(line);
      fireResponse(
        storm,
        fromTrack(line.stops[k], line.stops[k + 1], 0.5),
        line,
      );
    }
  }
  towns.forEach((town, i) => {
    if (town.closed?.reason === "Station flooding")
      fireResponse(
        town.closed,
        cities[i],
        routes.find((r) => r.stops.includes(i)),
      );
  });
}

function pauseBus(b, kind, minutes) {
  b.work = { kind, left: minutes, minutes };
  roadside(b);
}
function startService(b) {
  pauseBus(b, "Workshop", b.booked);
  delete b.booked;
  b.delay = 0;
  b.holding = false;
}
export function bookService(b) {
  if (!buses.includes(b) || busy(b) || b.relief || b.pending != null)
    return false;
  if (b.r === -1 && (b.pinned || b.reserveRoute != null)) {
    b.vpService = true;
    engineeringReview();
    return true;
  }
  return startBooking(b);
}
function startBooking(b, funded = false) {
  const { price, minutes, station } = serviceQuote(b);
  const m = routes[b.r]?.manager;
  if (!funded && !m?.enabled && state.cash < price) return false;
  chargeExpense(b, price, "servicing", funded);
  if (station != null)
    serviceCredit(b, "maintenance", station, price, paise(price * 0.7));
  b.booked = minutes;
  if (b.r === -1 || (!b.load.length && b.t === 0)) {
    startService(b);
    coverRoutes();
  }
  return true;
}
function chargeBattery(b, fast) {
  const kind = fast ? "Fast charge" : "Mobile charge";

  pauseBus(
    b,
    kind,
    Math.ceil((1 - b.range / electricRange) * (fast ? 40 : 100)),
  );
  const station = fast ? (b.r === -1 ? 0 : position(b)[0]) : b.work.crew.base;
  b.work.station = station;
  const price = fast ? Math.ceil(chargePerKm * (electricRange - b.range)) : 650;
  chargeExpense(b, price, fast ? "chargingCost" : "recovery");
  if (towns[station].assets?.charger)
    serviceCredit(b, "charging", station, price, paise(price * 0.7));
}
export function chargeIdle(b) {
  if (
    !buses.includes(b) ||
    !isElectric(b.m) ||
    towns[0].outage ||
    b.r !== -1 ||
    busy(b) ||
    b.range >= electricRange
  )
    return false;
  chargeBattery(b, true);
  return true;
}
function progressWork(b, minutes) {
  const job = b.work;
  if (!job) return minutes;
  if (job.kind === "Fast charge") {
    const station = job.station ?? (b.r < 0 ? 0 : position(b)[0]);
    if (towns[station].outage) return 0;
    minutes = Math.min(
      minutes,
      Math.max(0, state.time - (towns[station].restoredAt ?? 0)),
    );
  }
  if (job.crew) {
    if (job.waiting && state.time >= job.crew.arrival) {
      refundRiders(
        b,
        b.incident,
        b.load,
        job.crew.arrival - b.incident.started,
      );
      job.waiting = false;
    }
    minutes = Math.min(minutes, Math.max(0, state.time - job.crew.arrival));
    if (!minutes) return 0;
  }
  const spent = Math.min(minutes, job.left);
  job.left -= spent;
  if (job.kind.endsWith("charge"))
    b.range += ((electricRange - b.range) * spent) / (job.left + spent);
  if (job.left > 1e-8) return 0;
  recall(job.crew, state.time - (minutes - spent));
  delete b.work;
  if (job.kind === "Workshop") {
    b.sinceService = 0;
    b.lastService = state.time - (minutes - spent);
    b.services++;
    state.manager.jobs++;
  } else if (job.kind.endsWith("charge")) b.range = electricRange;
  if (
    !b.completed &&
    b.r !== -1 &&
    b.t === 0 &&
    ["Roadside repair", "Accident repair"].includes(job.kind)
  ) {
    if (!b.load.length && b.booked) startService(b);
    else if (!b.load.length && b.pending != null) dispatch(b, b.pending);
    else if (b.pending == null) board(b, position(b)[0]);
    if (b.work) return 0;
  }
  if (b.completed && !b.work) {
    delete b.completed;
    dispatch(b, b.pending ?? -1);
    if (b.booked) startService(b);
    return 0;
  }
  if (job.kind === "Workshop" && b.r !== -1) board(b, position(b)[0]);
  return minutes - spent;
}
// Response time is measured to first help, not repair completion.
const paise = (n) => Math.round(n * 100) / 100;
export function fareLossRate(minutes) {
  return 1 - 2 ** (-Math.max(0, minutes) / 60);
}
export function protection(line) {
  const has = (key) => line.stops.some((i) => towns[i].assets?.[key]);
  return (Number(has("depot")) + Number(has("terminal"))) * 10;
}
// Cash and bus earnings are posted once. Allocate only the ticket ledger
// between managers, retaining the original split for later passenger refunds.
function postTicket(line, amount, split) {
  if (!split) {
    line.revenue = (line.revenue || 0) + amount;
    return;
  }
  const host = routes[split.host],
    owner = routes[split.owner];
  // Round on the remaining ticket so repeated partial refunds cannot
  // leave an orphan paisa on either ledger.
  const before = split.balance ?? 0;
  split.balance = paise(before + amount);
  const guest = split.back
    ? paise(paise(split.balance / 2) - paise(before / 2))
    : 0;
  const book = state.linkBooks[split.book];
  if (book) {
    const d = Number(split.back);
    book.fares[d] = paise(book.fares[d] + amount);
    book.shared = paise(book.shared + guest);
  }
  for (const [route, value, key] of [
    [
      owner,
      paise(amount - guest),
      split.back ? "returnShare" : "outboundShare",
    ],
    [host, guest, "partnerShare"],
  ]) {
    if (!value) continue;
    if (!route) {
      state.bank.closed += value;
      continue;
    }
    route.revenue = paise((route.revenue || 0) + value);
    route[key] = paise((route[key] || 0) + value);
  }
}
function operator(b) {
  return routes[b.run?.proposer] ?? routes[b.r];
}
function refundRiders(b, record, riders, wait, weather = false) {
  const line = operator(b),
    rate = fareLossRate(wait) * (1 - record.protection / 100);
  let loss = 0;
  for (const p of riders) {
    const paid = p.paid ?? 0,
      amount = paise(paid * rate);
    postTicket(line, -amount, p.split);
    p.paid = paise(paid - amount);
    loss += amount;
  }
  loss = paise(loss);
  const category = weather ? "weatherLoss" : "refunds";
  line[category] = (line[category] || 0) + loss;

  record.loss = paise(record.loss + loss);
  record.percent = record.fares
    ? Math.round((record.loss / record.fares) * 100)
    : 0;
  const penalty = weather ? 0 : paise(loss / 5);
  if (!weather) {
    record.refund = record.loss;
    record.penalty += penalty;
    line.penalties = (line.penalties || 0) + penalty;
    line.cost += penalty;
    const book = bookFor(b);
    if (book) book.other += penalty;
  }

  b.net -= loss + penalty;
  state.cash -= loss + penalty - spendPetty(line, loss + penalty);
}
function settleHold(b) {
  const hold = b.stuck;
  if (!hold?.waiting) return;
  if (state.time < hold.arrival && state.time < hold.until) return;
  hold.waiting = false;
  refundRiders(
    b,
    hold,
    b.load,
    Math.max(0, Math.min(hold.arrival, hold.until) - hold.started),
    true,
  );
}
export function blockIndex(line) {
  return line.weather?.speed === 0
    ? (line.weather.block ?? Math.floor((line.stops.length - 2) / 2))
    : -1;
}
function crossesBlock(line, from, to) {
  const k = blockIndex(line);
  return k >= 0 && Math.min(from, to) <= k && Math.max(from, to) > k;
}
// An approaching coach backs out along exactly the same track. If it has
// already passed the barrier it can finish the leg in its original direction.
function roadHold(b, line) {
  if (b.entry) return line.weather?.speed === 0;
  if (b.retreat || b.rescue || !crossesBlock(line, b.at, b.at + b.dir))
    return false;
  if (b.t > 0.5) return false;
  if (b.t > 0) {
    b.retreat = b.dir;
    b.at += b.dir;
    b.dir *= -1;
    b.t = 1 - b.t;
    return false;
  }
  strand(b, line.weather);
  return true;
}

function wear(b, km) {
  const prev = b.km;
  b.km += km;
  b.sinceService += km;
  if (isElectric(b.m)) b.range = Math.max(0, b.range - km);
  if (Math.floor(prev / 25) === Math.floor(b.km / 25)) return;
  const checks = Math.floor(b.km / 25) - Math.floor(prev / 25);
  const failed = Math.random() < 1 - (1 - failureRisk(b)) ** (checks / 4);
  const crash =
    !failed && Math.random() < 1 - (1 - accidentRisk(b)) ** (checks / 4);
  if (failed || crash) {
    if (crash) b.accidents++;
    else b.repairs++;
    const line = routes[b.r];
    pauseBus(
      b,
      crash ? "Accident repair" : "Roadside repair",
      crash ? 180 : 75,
    );
    b.work.waiting = true;
    const repair = crash
      ? Math.round(models[b.m][3] * 0.08 + 1500)
      : Math.round(models[b.m][3] * 0.045 + 700);
    b.incident = {
      started: state.time,
      crash,
      refund: 0,
      loss: 0,
      penalty: 0,
      repair,
      riders: b.load.length,
      fares: onboardFares(b),
      protection: protection(line),
      helped: 0,
    };
    chargeExpense(b, repair, crash ? "accidentCost" : "breakdownCost");
    const base = b.work.crew.base;
    if (towns[base].assets?.depot)
      serviceCredit(b, "maintenance", base, repair, paise(repair * 0.7));
  }
}
export function refund(r) {
  return buses.reduce(
    (total, b) =>
      total + (b.r === r && !b.relief && !b.run?.path ? salePrice(b) : 0),
    0,
  );
}
export function deleteRoute(r) {
  if (!routes[r] || (routes[r].special && buses.some((b) => b.r === r))) return;
  for (const b of buses)
    if (b.run?.partner === r || b.run?.proposer === r) {
      const stop = position(b)[b.t > 0.5 ? 1 : 0];
      for (const p of b.load)
        towns[stop].q.push({ ...p, prepaid: true, since: state.time });
      b.load = [];
      dispatch(b, -1);
    }
  if (!routes[r].special) {
    const l = routes[r];
    state.bank.closed +=
      (l.revenue || 0) +
      (l.sales || 0) -
      (l.cost || 0) +
      Object.values(serviceResults([l])).reduce(
        (n, x) => n + x.fees - x.costs,
        0,
      );
  }
  recall(routes[r].weather?.crew);
  returnWallet(routes[r]);
  state.cash += refund(r);
  for (let i = buses.length - 1; i >= 0; i--) {
    const b = buses[i];
    if (b.reserveRoute === r) releaseSpare(b);
    else if (b.reserveRoute > r) b.reserveRoute--;
    if (b.lastRoute === r) delete b.lastRoute;
    else if (b.lastRoute > r) b.lastRoute--;
    if (b.r === r) {
      const [a, z] = position(b);
      const stop = b.t < 0.5 ? a : z;
      for (const p of b.load)
        towns[stop].q.push({
          dest: p.dest,
          origin: p.origin,
          budget: p.budget,
          since: state.time,
          prepaid: true,
          paid: p.paid ?? 0,
          ...(p.split ? { split: p.split } : {}),
        });
      if (b.relief) {
        b.load = [];
        dispatch(b, -1);
        continue;
      }
      recall(b.work?.crew);
      buses.splice(i, 1);
      continue;
    }
    if (b.r > r) b.r--;
    if (b.pending === r) delete b.pending;
    else if (b.pending > r) b.pending--;
  }
  for (const b of buses) {
    if (b.run?.proposer > r) b.run.proposer--;
    if (b.run?.partner > r) b.run.partner--;
  }
  for (const list of [...buses.map((b) => b.load), ...towns.map((t) => t.q)]) {
    for (const p of list)
      if (p.split)
        for (const key of ["owner", "host"]) {
          if (p.split[key] === r) p.split[key] = -1;
          else if (p.split[key] > r) p.split[key]--;
        }
  }
  state.linkOrders = state.linkOrders.filter(
    (q) => q.owner !== r && q.host !== r,
  );
  for (const q of [...state.linkBooks, ...state.linkOrders])
    for (const key of ["owner", "host"]) {
      if (q[key] === r) q[key] = -1;
      else if (q[key] > r) q[key]--;
    }
  routes.splice(r, 1);
  positionSpares();
  connect();
  pruneTrips();
}
function pruneTrips() {
  // Keep reachable trips and cancel journeys that no longer have a path.
  towns.forEach((t, i) => (t.q = t.q.filter((p) => paths[i].has(p.dest))));
  for (const b of buses)
    b.load = b.load.filter((p) => p.to === p.dest || paths[p.to].has(p.dest));
}
export function editRoute(r, stops) {
  const line = routes[r];
  if (
    !line ||
    stops.length < 2 ||
    new Set(stops).size !== stops.length ||
    stops.every((i) => towns[i]?.closed) ||
    stops.some((i) => !available(i))
  )
    return false;
  if (stops.join() === line.stops.join()) return true;
  if (buses.some((b) => b.run?.partner === r || b.run?.proposer === r))
    return false;
  const assigned = buses.filter((b) => b.r === r);
  if (line.weather?.speed === 0 || assigned.some(busy)) return false;
  state.linkOrders = state.linkOrders.filter(
    (q) => q.owner !== r && q.host !== r,
  );
  for (const b of assigned) {
    const [a, z] = position(b),
      near = b.t < 0.5 ? a : z;
    if (b.run) {
      const a = stops.indexOf(line.stops[b.run.low]),
        z = stops.indexOf(line.stops[b.run.high]);
      if (
        !validRun(stops, a, z) ||
        !stops
          .slice(Math.min(a, z), Math.max(a, z) + 1)
          .some((i) => !towns[i].closed)
      ) {
        b.pending = -1;
        delete b.run;
      } else {
        b.run.home = stops.indexOf(line.stops[b.run.home]);
        b.run.target = stops.indexOf(line.stops[b.run.target]);
        b.run.low = Math.min(a, z);
        b.run.high = Math.max(a, z);
      }
    }
    const stop = stops
      .filter((i, at) => inRun(b, at) && !towns[i].closed)
      .reduce((best, i) => (dist(i, near) < dist(best, near) ? i : best));
    for (const p of b.load)
      towns[stop].q.push({
        dest: p.dest,
        origin: p.origin,
        budget: p.budget,
        since: state.time,
        prepaid: true,
        paid: p.paid ?? 0,
        ...(p.split ? { split: p.split } : {}),
      });
    b.load = [];
    if (b.duty) {
      parkSpare(b, near);
      continue;
    }
    delete b.rolling;
    for (const key of Object.keys(b.calls ?? {}))
      if (!stops.includes(+key)) delete b.calls[key];
    b.at = stops.indexOf(stop);
    if (b.run) {
      if (b.at === b.run.target)
        b.run.target = b.at === b.run.low ? b.run.high : b.run.low;
      b.dir = Math.sign(b.run.target - b.at);
    }
    if (stops[b.at + b.dir] === undefined) b.dir *= -1;
    delete b.fillUntil;
    b.delay = b.t = 0;
  }
  line.stops = [...stops];
  positionSpares();
  line.departures = {};
  connect();
  pruneTrips();
  for (const b of assigned) {
    if (b.r !== r || b.duty) continue;
    if (b.pending != null) dispatch(b, b.pending);
    else board(b, stops[b.at]);
  }
  return true;
}
export function deploy(r, m, s, at = 0) {
  const stops = routes[r]?.stops;
  if (stops && towns[stops[at]].closed)
    at = stops.findIndex((i) => !towns[i].closed);
  if (at < 0) return;
  const dir = stops && at === stops.length - 1 ? -1 : 1;
  buses.push(initialiseBus({ r, m, s, at, dir, t: 0, load: [], net: 0 }));
}
function nextPortrait() {
  const taken = new Set(routes.map((l) => l.manager?.portrait));
  let n = 1;
  while (taken.has(n)) n++;
  return n;
}
export function create(stops, name, m, s, idle, premium = 0) {
  if (
    stops.some((i) => !available(i)) ||
    idle?.terminal != null ||
    stops.every((i) => towns[i].closed)
  )
    return false;
  let r = routes.length;
  routes.push({
    stops,
    name,
    color: nextColor(),
    manager: { ...routePolicy(), portrait: nextPortrait() },
    revenue: 0,
    cost: 0,
    premium,
  });
  routes[r].fareLog = beginPeriod(routes[r]);
  if (m === null && !idle) return; // Permit only, pending a fleet assignment.
  if (idle) {
    dispatch(idle, r);
    return;
  }
  deploy(r, m, s);
  connect();
  board(buses.at(-1), stops[buses.at(-1).at]);
}
let paths = [],
  throughDestinations = [];
// Each leg is a single ride. Only designated stops can extend a journey.
export function connect() {
  throughDestinations = cities.map(() => new Set());
  for (const b of buses)
    if (b.run?.path)
      for (const id of b.run.path)
        for (const z of b.run.path)
          if (z !== id) throughDestinations[id].add(z);
  const active = routes.map((_, r) =>
    buses.filter((b) => b.r === r && !emptyRun(b)),
  );
  paths = cities.map(({ id }) => {
    let found = new Map(),
      queue = [{ id, path: [] }];
    while (queue.length) {
      let current = queue.shift();
      routes.forEach(({ stops }, r) => {
        const at = stops.indexOf(current.id);
        if (at < 0 || !active[r].length) return;
        for (const [index, to] of stops.entries()) {
          if (!active[r].some((b) => inRun(b, at) && inRun(b, index))) continue;
          if (to === id || found.has(to)) continue;
          let path = [...current.path, { r, to }];
          found.set(to, path);
          if (towns[to].transfer) queue.push({ id: to, path });
        }
      });
    }
    return found;
  });
}
export function startRegion(selected, mode, save) {
  region = selected;
  cities.splice(0, cities.length, ...region.cities);
  resetGame(mode === "growth");
  if (mode === "resume") {
    routes.push(...save.routes);
    for (const line of routes) {
      if (!line.special && !line.manager) {
        line.manager = routePolicy(
          !!(save.manager?.enabled ? !line.manual : line.auto),
        );
        delete line.auto;
        delete line.manual;
      }
      if (!line.special) {
        const m = line.manager,
          fields = routePolicy(m.enabled);
        for (const k of Object.keys(fields)) fields[k] = m[k] ?? fields[k];
        if (m.reserve != null) fields.reserve = m.reserve;

        if (!fields.portrait) fields.portrait = nextPortrait();
        line.manager = fields;
      }
      line.premium ??= 0;
      line.fareLog ??= { ...beginPeriod(line), start: save.time };
    }
    buses.push(...save.buses);
    towns.splice(0, towns.length, ...save.towns);
    Object.assign(state, {
      ...save,
      manager: {
        ceoSince: save.manager?.ceoSince ?? null,
        vpSince: save.manager?.vpSince ?? null,
        rate: save.manager?.rate ?? 15,
        cap: save.manager?.cap ?? 100000,
        opening: save.manager?.opening ?? save.cash,
        openSpent: save.manager?.openSpent ?? save.manager?.spent ?? 0,
        report: save.manager?.report ?? null,
        maintenance: save.manager?.maintenance ?? 0,
        auditStart: save.manager?.auditStart ?? save.time,
        nextBuild: save.manager?.nextBuild ?? 0,
        spent: save.manager?.spent ?? 0,
        works: save.manager?.works ?? [],
        jobs: save.manager?.jobs ?? 0,
        deferred: save.manager?.deferred ?? {},
        reserve: save.manager?.reserve ?? false,
        floor: save.manager?.floor ?? 0,
        log: save.manager?.log ?? [],
      },
      routes,
      buses,
      towns,
    });
    // Old saves mixed automatic and manual proposals in one list.
    // Reassess pending construction on managed routes with fresh observations.
    if (save.manager?.auditStart == null) {
      for (const l of routes)
        if (l.manager?.enabled)
          for (const id of l.stops) {
            const t = towns[id];
            if (t.requests) {
              t.priorRequests = [
                ...new Set([
                  ...(t.priorRequests || []),
                  ...t.requests.filter((k) => k !== "interchange"),
                ]),
              ];
              t.requests = t.requests.filter((k) => k === "interchange");
            }
          }
    }
    // Old limits were unfunded. Back them once from available cash, respecting the floor.
    if (save.manager?.rate == null) {
      const m = state.manager;
      m.maintenance = Math.min(m.maintenance, budgetRoom());
      state.cash -= m.maintenance;
      for (const l of routes)
        if (l.manager) {
          const a = l.manager,
            amount = a.enabled ? Math.min(budgetLeft(a), budgetRoom()) : 0;
          a.allowance = a.usedBudget + amount;
          a.openUse = a.usedBudget;
          state.cash -= amount;
        }
    }
    if (!save.bank) state.bank.opening = operatingProfit();
    state.nextFest = save.nextFest ?? save.challenge?.start ?? state.time + 180;
    for (const t of towns)
      for (const key of Object.keys(t.assets || {}))
        if (upgrades[key] && t.assets[key])
          (t.inspected ??= {})[key] ??= state.time;
    buses.forEach(initialiseBus);
    for (const b of buses)
      if (b.run?.path && b.run.book == null) {
        openBook(b.run, b.m, true);
      }
    for (const b of buses) {
      if (b.terminal != null) b.base ??= b.terminal;
      // Upgrade the old one-spare-per-base rescue link.
      if (b.work?.coverBase != null) {
        const spare = buses.find(
          (s) => s.terminal === b.work.coverBase && s.relief && s.r === b.r,
        );
        if (spare) spare.call = b.work.call = ++state.lastCall;
        delete b.work.coverBase;
      }
    }
    for (const b of buses) {
      // Existing terminal coaches remain owned. Retain explicit pins and live calls.
      delete b.terminal;
      if (b.r === -1 && !b.pinned && b.reserveRoute == null) delete b.base;
      if (b.work?.crew && !b.work.crew.points && b.r >= 0)
        Object.assign(
          b.work.crew,
          responsePaths(busPoint(b))(b.work.crew.base),
        );
      if (b.rescue && !b.rescue.points)
        Object.assign(
          b.rescue,
          responsePaths(busPoint({ ...b, rescue: null }))(b.base),
        );
    }
    connect();
    positionSpares();
    return;
  }
}
export function position(b) {
  if (b.entry) return [b.entry[0].from, b.entry[0].to];
  let s = routes[b.r].stops;
  return [s[b.at], s[b.at + b.dir]];
}
export function nextRide(id, p) {
  return usableRide(id, p);
}
export function waiting(r, id) {
  if (id === undefined)
    return routes[r].stops.reduce((sum, i) => sum + waiting(r, i), 0);
  return towns[id].q.filter((p) => nextRide(id, p)?.r === r).length;
}
// Section bounds use the parent route's stop indices. Track, fares and
// disruptions stay on the original route even when a bus turns early.
export function validRun(stops, from, to) {
  const last = stops.length - 1;
  return (
    [from, to].every((n) => Number.isInteger(n) && n >= 0 && n <= last) &&
    from !== to &&
    (from === 0 || to === 0 || from === last || to === last)
  );
}
function inRun(b, at) {
  return !b.run || (at >= b.run.low && at <= b.run.high);
}
function turnAt(b, at) {
  return !!b.run && (at === b.run.low || at === b.run.high);
}
export function runCandidates(managed = false) {
  return managed
    ? pool()
    : buses.filter(
        (b) =>
          readySpare(b) &&
          !b.special &&
          !b.relief &&
          b.pending == null &&
          (!isElectric(b.m) || b.range > 0),
      );
}
function section(stops, a, z) {
  const ids = stops.slice(Math.min(a, z), Math.max(a, z) + 1);
  return a < z ? ids : ids.reverse();
}
// A proposal must use a nonempty stretch of each line, without loops.
export function partnerTracks(proposer) {
  const own = routes[proposer];
  if (!own?.manager?.enabled || own.special) return [];
  const options = [];
  for (const terminal of [0, own.stops.length - 1]) {
    for (const [join, id] of own.stops.entries()) {
      if (join === terminal) continue;
      const first = section(own.stops, terminal, join);
      routes.forEach((other, r) => {
        if (r === proposer || other.special || !other.manager?.enabled) return;
        const from = other.stops.indexOf(id);
        if (from < 0) return;
        const ends = [];
        for (const dir of [1, -1])
          for (let i = from + dir; other.stops[i] != null; i += dir) {
            if (first.includes(other.stops[i])) break;
            ends.push(i);
          }
        if (ends.length) options.push({ r, terminal, join, from, first, ends });
      });
    }
  }
  return options;
}
function joinTrack(b) {
  const run = b.run,
    back = b.r === run.partner;
  b.r = back ? run.proposer : run.partner;
  const [start, end] = back ? [run.terminal, run.join] : [run.from, run.to];
  b.at = back ? end : start;
  run.home = start;
  run.low = Math.min(start, end);
  run.high = Math.max(start, end);
  run.target = back ? start : end;
  b.dir = Math.sign(run.target - b.at);
  connect();
}
function atJunction(b) {
  return (
    b.run?.partner != null &&
    b.at === (b.r === b.run.partner ? b.run.from : b.run.join)
  );
}
// Separate analytical ledger. Tickets and costs are still posted exactly once
// to the company and the two routes by their original transactions.
function openBook(run, model, partial = false) {
  const entry = {
    owner: run.proposer,
    host: run.partner,
    path: run.path,
    model,
    names: [routes[run.proposer].name, routes[run.partner].name],
    started: state.time,
    managed: run.managed,
    total: run.remaining,
    done: 0,
    passengerKm: [0, 0],
    seatKm: [0, 0],
    fares: [0, 0],
    shared: 0,
    running: 0,
    other: 0,
    partial,
    status: partial ? "Tracking since upgrade" : "In service",
  };
  run.book = state.linkBooks.push(entry) - 1;
}
const bookFor = (b) => state.linkBooks[b.run?.book];
export function tripNet(q) {
  return paise(q.fares[0] + q.fares[1] - q.shared - q.running - q.other);
}
function reviewRound(b) {
  const q = bookFor(b),
    run = b.run;
  if (!q) return false;
  q.done++;
  const net = tripNet(q);
  q.last = paise(net - (q.previous || 0));
  q.previous = net;
  const full = !q.partial || q.done > 1;
  const loss = full && q.managed && q.last <= 0;
  const line = routes[q.owner];
  if (loss) line.linkAfter = state.time + 360;
  const stop = loss && run.remaining > 1;
  q.status = stop
    ? "Stopped early"
    : run.remaining === 1
      ? "Completed"
      : "Continuing";
  if (!full) q.status += " · partial data";
  if (stop || run.remaining === 1) q.closed = true;
  if (q.managed) {
    const reason =
      q.status +
      " · round " +
      q.done +
      " of " +
      q.total +
      " · " +
      (full ? "net ₹" + q.last : "tracking since upgrade");
    line.manager.plan = reason;
    note(b, line, reason);
    note(b, routes[q.host], line.name + " · " + reason);
  }
  return stop;
}
const approvedBatch = Symbol("CEO-approved");
export function startPartnerRun(
  b,
  proposer,
  r,
  terminal,
  from,
  to,
  trips,
  managed = false,
) {
  if (managed && managed !== approvedBatch) return false;
  managed = managed === approvedBatch;
  if (
    !Number.isInteger(trips) ||
    trips < 1 ||
    trips > 99 ||
    !runCandidates(managed).includes(b)
  )
    return false;
  const track = partnerTracks(proposer).find(
    (t) =>
      t.r === r &&
      t.terminal === terminal &&
      t.from === from &&
      t.ends.includes(to),
  );
  if (!track) return false;
  const { first, join } = track,
    own = routes[proposer],
    host = routes[r];
  const path = first.concat(section(host.stops, from, to).slice(1));
  if (
    path.some((id) => towns[id].closed) ||
    crossesBlock(own, terminal, join) ||
    crossesBlock(host, from, to)
  )
    return false;
  const run = {
    proposer,
    partner: r,
    path,
    terminal,
    join,
    from,
    to,
    home: terminal,
    low: Math.min(terminal, join),
    high: Math.max(terminal, join),
    target: join,
    remaining: trips,
    total: trips,
    calls: [],
    managed,
  };
  // A direct CEO dispatch supersedes any identical pending offer.
  if (!managed)
    state.linkOrders = state.linkOrders.filter(
      (q) =>
        q.owner !== proposer || q.host !== r || q.path.join() !== path.join(),
    );
  openBook(run, b.m);
  dispatch(b, proposer, {
    at: terminal,
    dir: Math.sign(join - terminal),
    run,
    keepService: true,
  });
  const info =
    [first[0], first.at(-1), path.at(-1)]
      .map((id) => cities[id].name)
      .join(" → ") +
    " · " +
    trips +
    (trips === 1 ? " round trip" : " round trips");
  note(b, own, "With " + host.name + " · " + info);
  note(b, host, own.name + " · " + info + " · 50% of return fares");
  return true;
}
export function startRun(b, r, from, to, trips = 0, managed = false) {
  const line = routes[r];
  if (
    !line ||
    line.special ||
    !runCandidates(managed).includes(b) ||
    !validRun(line.stops, from, to) ||
    !Number.isInteger(trips) ||
    trips < 0 ||
    trips > 99 ||
    towns[line.stops[from]].closed ||
    towns[line.stops[to]].closed ||
    crossesBlock(line, from, to)
  )
    return false;
  const run = {
    home: from,
    calls: [],
    low: Math.min(from, to),
    high: Math.max(from, to),
    target: to,
    remaining: trips || null,
    total: trips,

    managed,
  };
  dispatch(b, r, {
    at: from,
    dir: Math.sign(to - from),
    run,
    keepService: true,
  });
  const s = line.stops;
  note(
    b,
    line,
    (managed ? "Manager" : "CEO") +
      " · " +
      cities[s[from]].name +
      " → " +
      cities[s[to]].name +
      (trips
        ? " · " + trips + (trips === 1 ? " round trip" : " round trips")
        : " · ongoing"),
  );
  return true;
}
function finishLeg(b, line, id) {
  const run = b.run;
  if (!run || run.target !== b.at) return false;
  if (atJunction(b)) {
    joinTrack(b);
    return false;
  }
  run.target = b.at === run.low ? run.high : run.low;
  if (b.at !== run.home) return false;
  run.calls = [];
  const stop = reviewRound(b);
  if (run.remaining === null || (--run.remaining > 0 && !stop)) return false;
  // A disrupted intermediate stop can leave a prepaid rider aboard.
  if (b.load.length) {
    for (const p of b.load)
      towns[id].q.push({
        ...p,
        prepaid: true,
        transit: true,
        since: state.time,
      });
    recordStop(id, 0, b.load.length, 0);
    b.load = [];
  }
  note(
    b,
    line,
    (stop ? "Stopped after " : "Completed ") +
      (run.total - run.remaining) +
      (run.total - run.remaining === 1 ? " round trip" : " round trips") +
      " · " +
      cities[id].name,
  );
  const target = b.pending ?? -1;
  if (b.work) {
    b.completed = true;
    b.pending = target;
  } else {
    dispatch(b, target);
    if (b.booked) startService(b);
  }
  return true;
}

// New vehicles start on the busiest directional leg.
function dispatch(b, r, preferred) {
  const prior = bookFor(b);
  if (prior && !prior.closed) {
    prior.status = "Reassigned";
    prior.closed = true;
  }
  delete b.fillUntil;
  delete b.lastFill;
  delete b.overnight;
  delete b.completed;
  if (preferred?.run) b.run = preferred.run;
  else delete b.run;
  if (r === -1 && b.originalService != null) {
    b.s = b.originalService;
    delete b.originalService;
  }
  if (r === -1 && b.r >= 0 && !b.rescue)
    b.parked = position(b)[b.t > 0.5 ? 1 : 0];
  if (r >= 0) delete b.parked;
  if (
    r === -1 &&
    b.reserveRoute === b.r &&
    b.relief &&
    !b.duty &&
    !b.rescue &&
    !busy(b) &&
    !b.load.length
  ) {
    const [here] = position(b);
    if (b.t > 0 || here !== b.base) {
      delete b.pending;
      delete b.call;
      delete b.holding;
      b.delay = 0;
      b.duty = "position";
      b.target = b.base;
      if (!b.t) b.dir = Math.sign(routes[b.r].stops.indexOf(b.base) - b.at);
      return;
    }
  }
  delete b.duty;
  delete b.target;
  delete b.pickupDir;
  delete b.entry;
  if (r === -1 && b.r >= 0 && !b.special && !b.relief) b.lastRoute = b.r;
  else if (r >= 0) delete b.lastRoute;
  delete b.rolling;
  if (b.r !== r) delete b.calls;
  if (preferred?.keepService) b.serviceChanged = state.time;
  else delete b.serviceChanged;
  if (r === -1) b.idleSince = state.time;
  else delete b.idleSince;
  delete b.stuck;
  delete b.powerWait;
  delete b.passing;
  delete b.retreat;
  delete b.rescue;
  delete b.call;
  if (r === -1) {
    delete b.relief;
    delete b.special;
  }
  delete b.pending;
  delete b.extra;
  delete b.holding;
  Object.assign(b, { r, at: 0, t: 0, dir: 1, delay: 0 });
  connect();
  if (r === -1) {
    if (b.reserveRoute == null && !b.pinned) delete b.base;
    return;
  }
  if (!b.relief) {
    releaseSpare(b);
    delete b.pinned;
    delete b.base;
  }
  const stops = routes[r].stops;
  let best = -1,
    crowd = Infinity;
  stops.forEach((id, at) => {
    for (const dir of [1, -1]) {
      if (
        towns[id].closed ||
        stops[at + dir] === undefined ||
        crossesBlock(routes[r], at, at + dir)
      )
        continue;
      if (!stopReason(routes[r], at, dir, b)) continue;
      const count = towns[id].q.filter((p) => {
        const leg = nextRide(id, p);
        return (
          leg?.r === r &&
          (stops.indexOf(leg.to) - at) * dir > 0 &&
          accepts(
            p,
            b,
            rideDistance(stops, at, stops.indexOf(leg.to)),
            undefined,
            id,
          )
        );
      }).length;
      const peers = buses.filter(
        (other) =>
          other !== b &&
          other.r === r &&
          other.at === at &&
          other.dir === dir &&
          other.t < 0.1,
      ).length;
      if (count > best || (count === best && peers < crowd)) {
        crowd = peers;
        best = count;
        Object.assign(b, { r, at, dir, t: 0 });
      }
    }
  });
  if (preferred?.at != null) {
    b.at = preferred.at;
    b.dir = preferred.dir;
  }
  // Keep matching coaches from departing in lockstep.
  for (const other of buses) {
    if (
      other !== b &&
      !busy(other) &&
      other.r === r &&
      other.at === b.at &&
      other.dir === b.dir &&
      other.t < 0.1 &&
      other.m === b.m &&
      other.s === b.s
    )
      b.delay = Math.max(b.delay, (other.delay || 0) + 12);
  }
  if (!b.delay) boardAndWait(b, stops[b.at]);
}
export function addBus(r, m, s) {
  deploy(r, m, s);
  dispatch(buses.at(-1), r);
}
// Pinned coaches and route reserves
// stay available for roadside cover, even when the network is busy.
function pool(includeFlat = false) {
  return buses.filter(
    (b) =>
      readySpare(b) &&
      b.reserveRoute == null &&
      !b.pinned &&
      !b.special &&
      !b.relief &&
      b.pending == null &&
      (includeFlat || !isElectric(b.m) || b.range > 0),
  );
}
// Purchasing advice only. Each available coach can satisfy one request.
// Workshop cover counts towards the two-spare target while it is deployed.
export function fleetRequests() {
  const free = pool().sort((a, b) => models[b.m][1] - models[a.m][1]);
  const take = (test) => {
    const i = free.findIndex(test);
    return i < 0 ? null : free.splice(i, 1)[0];
  };
  const requests = [];
  routes.forEach((line, r) => {
    if (
      !line.manager?.enabled ||
      line.special ||
      line.stops.every((id) => towns[id].closed)
    )
      return;
    const team = buses.filter(
      (b) => b.r === r && !b.relief && b.pending == null,
    );
    const cover = buses.filter(
      (b) =>
        b.r === r &&
        b.relief &&
        b.pending == null &&
        !b.duty &&
        !b.rescue &&
        !busy(b),
    );
    const visits = team.filter(
      (b) => scheduled(b.s) && (b.booked || b.work?.kind === "Workshop"),
    ).length;
    const owned = buses.filter(
      (b) => b.reserveRoute === r || (b.r === r && b.relief),
    ).length;
    const standby = routeSpares(r).filter(
      (b) => readySpare(b) && (!isElectric(b.m) || b.range > 0),
    ).length;
    const workshop = Math.max(0, visits - cover.length - standby);
    const spares = keepsSpares(line) ? Math.max(0, 2 - owned - workshop) : 0;
    const seats = team.reduce(
      (n, b) => n + (scheduled(b.s) ? models[b.m][1] : 0),
      0,
    );
    const queue = waiting(r);
    // A full queue triggers a request for extra capacity. A parked
    // Local is still assigned, so closing time never creates a launch bid.
    const open =
      line.weather?.speed !== 0 && !line.stops.some((id) => towns[id].closed);
    let shortage = 0;
    if (open && !team.length) shortage = models[1][1];
    else if (open && seats && queue >= seats) {
      const extra = routeSpares(r)
        .filter((b) => b.duty === "pickup" || b.duty === "extra")
        .reduce((n, b) => n + models[b.m][1] - b.load.length, 0);
      shortage = Math.max(0, queue - seats + 1 - extra);
    }
    // Persistent underserved demand can require a coach before a full load accumulates.
    if (
      open &&
      team.length &&
      line.manager.pressureSince != null &&
      state.time - line.manager.pressureSince >= 30 &&
      queue >= 6
    )
      shortage = Math.max(shortage, 1);
    if (line.manager.procureAfter > state.time) return;
    requests.push({
      r,
      workshop,
      spares,
      shortage,
      queue,
      launch: !team.length,
    });
  });
  for (const req of requests) {
    while (req.workshop && take(() => true)) req.workshop--;
  }
  for (const req of requests) {
    if (req.launch && req.shortage && take((b) => scheduled(b.s)))
      req.shortage = 0;
  }
  for (let pass = 0; pass < 2; pass++)
    for (const req of requests) {
      if (
        req.spares >= 2 - pass &&
        take((b) => !isElectric(b.m) || b.range >= electricRange * 0.3)
      )
        req.spares--;
    }
  for (const req of requests.sort((a, b) => b.shortage - a.shortage)) {
    while (!req.launch && req.shortage > 0) {
      const bus = take((b) => scheduled(b.s));
      if (!bus) break;
      req.shortage -= models[bus.m][1];
    }
    req.regular = Math.ceil(Math.max(0, req.shortage) / models[1][1]);
    req.total = req.regular + req.workshop + req.spares;
  }
  return requests;
}
// Player orders spend company cash above its floor, independently of the
// route manager's operating allowance. Always re-quote on confirmation.
export function requestQuote(route, model, limit = Infinity) {
  const requests = fleetRequests().filter(
    (x) => x.total && (route === -1 || x.r === route),
  );
  const requested = requests.reduce((sum, x) => sum + x.total, 0);
  const price = models[model]?.[3];
  const available = Math.max(0, state.cash - state.manager.floor);
  const affordable = price ? Math.floor(available / price) : 0;
  const valid =
    limit === Infinity || (Number.isSafeInteger(limit) && limit >= 0);
  const count = valid ? Math.min(requested, affordable, limit) : 0;
  return {
    requests,
    requested,
    available,
    affordable,
    count,
    cost: count * (price || 0),
  };
}
export function buyRequests(route, model, service, limit) {
  if (!services[service]) return 0;
  const { requests, count, cost } = requestQuote(route, model, limit);
  return fillRequests(requests, count, cost, model, service);
}

// Each model has at most four listings. Combine its possible batches with
// the best price for each (quantity, total health) from earlier models.
export function marketQuote(
  quantities,
  minHealth = 0,
  budget = Infinity,
  limit = Infinity,
) {
  const valid =
    Number.isInteger(minHealth) &&
    minHealth >= 0 &&
    minHealth <= 100 &&
    (budget === Infinity || (Number.isSafeInteger(budget) && budget >= 0)) &&
    (limit === Infinity || (Number.isSafeInteger(limit) && limit >= 0));
  const room = valid
    ? Math.max(
        0,
        Math.min(budget, Math.floor(state.cash - state.manager.floor)),
      )
    : 0;
  const offers = listings()
    .map((o) => ({ ...o, health: condition(o) }))
    .filter((o) => o.health >= minHealth);
  const empty = { count: 0, cost: 0, health: 0, offers: [] };
  let plans = new Map([[0, empty]]);
  for (let m = 0; m < models.length; m++) {
    const cap = quantities ? quantities[m] : limit;
    if (!cap) continue;
    const choices = [empty];
    for (const o of offers.filter((o) => o.m === m)) {
      for (let i = choices.length - 1; i >= 0; i--) {
        const c = choices[i];
        if (c.count < cap && c.cost + o.price <= room)
          choices.push({
            count: c.count + 1,
            health: c.health + o.health,
            cost: c.cost + o.price,
            offers: [...c.offers, o],
          });
      }
    }
    const next = new Map(plans);
    for (const p of plans.values())
      for (let i = 1; i < choices.length; i++) {
        const c = choices[i],
          count = p.count + c.count,
          cost = p.cost + c.cost,
          health = p.health + c.health;
        if (count > limit || cost > room) continue;
        const key = count * 10000 + health;
        if (!next.has(key) || next.get(key).cost > cost)
          next.set(key, {
            count,
            cost,
            health,
            offers: p.offers.concat(c.offers),
          });
      }
    // Discard dominated batches of the same size. No later model can
    // make a costlier batch with equal or lower health preferable.
    plans = new Map();
    const cheapest = [];
    for (const [key, p] of [...next].sort(
      (a, b) => b[1].health - a[1].health,
    )) {
      if (cheapest[p.count] <= p.cost) continue;
      cheapest[p.count] = p.cost;
      plans.set(key, p);
    }
  }
  const best = [...plans.values()].sort(
    (a, b) => b.count - a.count || b.health - a.health || a.cost - b.cost,
  )[0];
  best.offers.sort((a, b) => b.health - a.health || a.price - b.price);
  return {
    ...best,
    room,
    valid,
    eligible: offers.length,
    selection: best.offers.map((o) => o.key).join(","),
  };
}
export function buyMarket(quantities, minHealth, budget, selection) {
  const q = marketQuote(quantities, minHealth, budget);
  if (!q.count || q.selection !== selection) return 0;
  state.cash -= q.cost;
  for (const o of q.offers) receiveUsed(o, 0);
  return q.count;
}
export function usedRequestQuote(route, limit, minHealth, budget = Infinity) {
  const { requests, requested } = requestQuote(route, 1);
  return {
    requests,
    requested,
    ...marketQuote(null, minHealth, budget, Math.min(limit, requested)),
  };
}
export function buyUsedRequests(
  route,
  service,
  limit,
  minHealth,
  budget,
  selection,
) {
  if (!services[service]) return 0;
  const q = usedRequestQuote(route, limit, minHealth, budget);
  if (q.selection !== selection) return 0;
  return fillRequests(q.requests, q.count, q.cost, null, service, q.offers);
}
function fillRequests(requests, count, cost, model, service, offers) {
  if (!count) return 0;
  // Lock the order before boarding revenue can change affordability.
  state.cash -= cost;
  let left = count;
  for (const role of ["regular", "workshop", "spares"]) {
    for (const req of requests) {
      const r = req.r;
      for (let i = 0; i < req[role] && left > 0; i++) {
        if (offers) receiveUsed(offers[count - left], service);
        else deploy(-1, model, service);
        left--;
        if (role === "regular") {
          dispatch(buses.at(-1), r, { keepService: true });
          continue;
        }
        const b = buses.at(-1);
        if (role === "workshop") {
          // Keep an available coach at the hub until the visit starts.
          if (keepsSpares(routes[r]) && routeSpares(r).length < 2) {
            b.reserveRoute = r;
            b.base = routes[r].stops.find((id) => !towns[id].closed);
          }
          continue;
        }
        const other = routeSpares(r)[0];
        b.reserveRoute = r;
        b.base = bestBases(routes[r], other ? [b, other] : [b])[0];
        if (b.base !== 0) moveSpare(b, r, 0, b.base);
        else b.parked = 0;
      }
    }
  }
  coverRoutes();
  return count;
}
function note(b, line, reason) {
  const entry = {
    time: state.time,
    route: line.name,
    model: b ? models[b.m][0] : "Company",
    reason,
  };
  for (const m of [state.manager, line.manager]) {
    m.log.unshift(entry);
    m.log.length = Math.min(5, m.log.length);
  }
}
function startup(stops, premium, b) {
  const km = lengthOf(stops);
  const trip = tripCost(stops, b.m, b.s);
  const projected = forecast(km, premium, [b], trip.minutes, stops);
  return (projected.profit * 60) / Math.max(1, trip.minutes);
}
export function launchCandidate(stops, premium) {
  const idle = pool();
  if (!idle.length) return;
  let best,
    highest = 0;
  for (const b of idle) {
    if (!scheduled(b.s)) continue;
    const score = startup(stops, premium, b);
    if (score > highest) {
      highest = score;
      best = b;
    }
  }
  return best;
}
export function managedLaunch(stops, name, premium) {
  const fee = permit(stops);
  if (stops.length < 2 || state.cash < fee) return false;
  const b = launchCandidate(stops, premium);
  if (create(stops, name, null, null, b, premium) === false) return false;
  state.cash -= fee;
  appointManager(routes.length - 1, true);
  if (b) note(b, routes.at(-1), "Launched from idle fleet");
  return true;
}
// Quote willing riders in queue order for one direction of travel. Account
// for seats already arriving before adding another bus at this stop.
function opportunity(r, b, active) {
  if (!scheduled(b.s)) return;
  const line = routes[r],
    s = line.stops;
  if (!active.length) {
    if (buses.some((o) => o.r === r && scheduled(o.s))) return;
    return { score: startup(s, line.premium, b), r, b };
  }
  let best;
  s.forEach((id, at) => {
    if (!towns[id].q.length || towns[id].closed) return;
    for (const dir of [1, -1]) {
      if (s[at + dir] == null || !stopReason(line, at, dir, b)) continue;
      // Reserve an approaching seat only for a rider who could board that bus.
      const approaching = [];
      for (const o of active) {
        if (!stopReason(line, at, dir, o)) continue;
        const waitingHere =
          o.at === at &&
          !o.t &&
          o.dir === dir &&
          (o.delay > 0 || o.fillUntil > state.time);
        const inbound =
          o.at + o.dir === at &&
          (o.dir === dir || at === 0 || at === s.length - 1 || turnAt(o, at));
        if (!waitingHere && !inbound) continue;
        const eta =
          (o.delay || 0) +
          (inbound
            ? ((1 - o.t) * tripCost([s[o.at], id], o.m, o.s).minutes) /
              (line.weather?.speed || 1)
            : 0);
        if (eta <= 15)
          approaching.push({
            o,
            free: models[o.m][1] - o.load.filter((p) => p.to !== id).length,
          });
      }
      let oldest = 0;
      const fares = [];
      let revenue = 0,
        seats = models[b.m][1];
      for (const p of towns[id].q) {
        const leg = nextRide(id, p);
        if (leg?.r !== r) continue;
        const end = s.indexOf(leg.to);
        if ((end - at) * dir <= 0) continue;
        const km = rideDistance(s, at, end);
        if (!accepts(p, b, km, line.premium, id)) continue;
        const covering = approaching.find(
          ({ o, free }) =>
            free > 0 &&
            !omitted(o, line, leg.to) &&
            accepts(p, o, km, line.premium, id),
        );
        if (covering) {
          covering.free--;
          continue;
        }
        oldest = Math.max(oldest, state.time - p.since);
        if (!p.prepaid) {
          const ticket = ticketPrice(km, line.premium, b.m, b.s);
          const value =
            ticket + incentive(b.m, ticket) + (towns[id].assets?.cafe ? 6 : 0);
          fares.push({ end, value });
          revenue += value;
        }
        if (!--seats) break;
      }
      if (!revenue) continue;
      const coverage = active.some(
        (o) =>
          !o.run ||
          (o.run.low === 0 && o.run.high === s.length - 1 && !o.run.total),
      );
      if (
        coverage &&
        fares.length >= 4 &&
        !active.some((o) => o.run?.managed)
      ) {
        for (let to = at + dir; s[to] != null; to += dir) {
          if (!validRun(s, at, to)) continue;
          const riders = fares.filter((p) => (p.end - to) * dir <= 0);
          if (riders.length < 4) continue;
          const full = Math.abs(to - at) === s.length - 1;
          if (full && riders.length < models[b.m][1]) continue;
          const segment =
            dir > 0 ? s.slice(at, to + 1) : s.slice(to, at + 1).reverse();
          const estimate = tripCost(segment, b.m, b.s);
          const energy = isElectric(b.m) ? lengthOf(segment) * chargePerKm : 0;
          const inbound = towns[s[to]].q.filter((p) => {
            const ride = nextRide(s[to], p),
              end = s.indexOf(ride?.to);
            return (
              ride?.r === r &&
              !p.prepaid &&
              (end - to) * dir < 0 &&
              (end - at) * dir >= 0 &&
              accepts(p, b, rideDistance(s, to, end), line.premium, s[to])
            );
          });
          const backFares = inbound
            .slice(0, models[b.m][1])
            .reduce((sum, p) => {
              const end = s.indexOf(nextRide(s[to], p).to);
              const price = ticketPrice(
                rideDistance(s, to, end),
                line.premium,
                b.m,
                b.s,
              );
              return sum + price + incentive(b.m, price);
            }, 0);
          const gain =
            riders.reduce((n, p) => n + p.value, 0) +
            backFares -
            estimate.cost -
            tripCost([...segment].reverse(), b.m, b.s).cost -
            2 * energy;
          const hourly =
            (gain * 30) /
            Math.max(1, estimate.minutes / (line.weather?.speed || 1));
          if (hourly > 0 && (!best || hourly > best.score)) {
            const queued = towns[id].q.filter((p) => {
              const ride = nextRide(id, p),
                end = s.indexOf(ride?.to);
              return (
                ride?.r === r && (end - at) * dir > 0 && (end - to) * dir <= 0
              );
            }).length;
            best = {
              score: hourly,
              riders: riders.length,
              oldest,
              r,
              b,
              at,
              dir,
              to,
              trips: Math.min(
                6,
                Math.ceil(Math.max(queued, inbound.length) / models[b.m][1]),
              ),
            };
          }
        }
      }
      const stops = dir === 1 ? s.slice(at) : s.slice(0, at + 1).reverse();
      const trip = tripCost(stops, b.m, b.s);
      const minutes = trip.minutes / (line.weather?.speed || 1);
      const energy = isElectric(b.m) ? lengthOf(stops) * chargePerKm : 0;
      const net =
        revenue -
        trip.cost -
        energy -
        ((minutes - trip.minutes) * crewHourly) / 60;
      const score = (net * 60) / Math.max(1, minutes);
      if (
        score > 0 &&
        !(best?.trips && best.at === at && best.dir === dir) &&
        (!best || score > best.score)
      )
        best = { score, riders: models[b.m][1] - seats, r, b, at, dir, oldest };
    }
  });
  return best;
}
// Managers request vehicles from the CEO. Engineering owns site work and maintenance.
function routePolicy(enabled = false) {
  return {
    enabled,
    portrait: 0,
    debtSince: null,
    procureAfter: 0,
    plan: "Reviewing service",
    pressureSince: null,
    skip: true,
    allowance: 0,
    dynamic: true,
    fareAt: state.time,
    fareReason: "",
    lastUse: 0,
    openUse: 0,
    usedBudget: 0,

    idleCharges: 0,
    log: [],
    traffic: {},
    skips: 0,
    boards: 0,
    wait: 0,
    late: 0,
  };
}
export function managerReview(r) {
  const line = routes[r],
    m = line.manager;
  const revenue = (line.revenue || 0) + (line.sales || 0),
    profit = revenue - (line.cost || 0) - (m.idleCharges || 0);
  const waitingNow = line.stops.flatMap((id) =>
    towns[id].q.filter((p) => nextRide(id, p)?.r === r),
  );
  const overdue = waitingNow.filter((p) => state.time - p.since > 60).length;
  const total = m.boards + overdue;
  const missed = m.late + overdue;
  const quality = total ? Math.round(100 * (1 - missed / total)) : null;
  const margin = revenue ? Math.round((100 * profit) / revenue) : null;
  return {
    profit,
    margin,
    quality,
    wait: m.boards ? Math.round(m.wait / m.boards) : null,
    queue: waitingNow.length,
    overdue,
    oldest: Math.ceil(
      waitingNow.reduce((max, p) => Math.max(max, state.time - p.since), 0),
    ),
    grade: !total
      ? "In review"
      : quality >= 85 && profit > 0
        ? "Strong"
        : quality < 60 || profit < 0
          ? "Needs attention"
          : "On track",
  };
}
const units = { "Repair van": 8500, "Charging van": 10500, Ambulance: 12500 };
export function engineering() {
  const jobs = state.manager.jobs || 0;
  const skill = Math.min(100, 65 + Math.floor(jobs / 2));
  const knowledge = Math.min(
    100,
    55 + Math.floor(state.time / 1440) * 2 + Math.min(25, jobs),
  );
  return {
    jobs,
    skill,
    knowledge,
    available: state.manager.maintenance,
    spent: state.manager.spent,
    threshold: defaultHealth + 5 * Math.floor((skill - 65) / 5),
  };
}
export function engineeringThreshold(b) {
  // Even a freshly serviced old coach can have permanent wear.
  const ceiling = condition({ ...b, sinceService: 0 }) - 1;
  return Math.min(
    ceiling,
    engineering().threshold +
      (b.repairs >= 2 ? 10 : 0) +
      (b.reserveRoute != null || b.pinned || b.vpService ? 5 : 0),
  );
}
const serviceCycle = 5 * 1440;
function overdue(t, key) {
  return (
    t.assets?.[key] &&
    state.time - (t.inspected?.[key] ?? state.time) >= serviceCycle
  );
}
export const gracePeriod = 5 * 1440;
export function debtStatus() {
  const debts = [],
    vp = state.manager;
  function check(holder, key, label, balance) {
    // Ignore only sub-paise arithmetic noise.
    if (paise(balance) >= 0) {
      holder[key] = null;
      return;
    }
    holder[key] ??= state.time;
    debts.push({
      label,
      balance: paise(balance),
      since: holder[key],
      left: Math.max(0, holder[key] + gracePeriod - state.time),
    });
  }
  check(vp, "ceoSince", "CEO", state.cash);
  check(vp, "vpSince", "VP E&M", vp.maintenance);
  for (const line of routes) {
    const m = line.manager;
    if (m) check(m, "debtSince", line.name, budgetLeft(m));
  }
  return debts.sort((a, b) => a.left - b.left);
}
function repayRoutes() {
  const vp = state.manager;
  const owed = routes
    .filter((l) => l.manager && budgetLeft(l.manager) < 0)
    .sort((a, b) => a.manager.debtSince - b.manager.debtSince);
  for (const { manager: m } of owed) {
    if (vp.maintenance <= 0) break;
    const paid = Math.min(vp.maintenance, -budgetLeft(m));
    m.allowance += paid;
    vp.maintenance -= paid;
  }
  debtStatus();
}
function budgetLeft(m) {
  return m.allowance - m.usedBudget;
}
// Only free CEO cash can fund procurement. Wallet transfers never enter P&L.
export function treasury() {
  const vp = state.manager.maintenance;
  const wallets = routes.reduce(
    (n, l) => n + (l.manager ? budgetLeft(l.manager) : 0),
    0,
  );
  return { vp, wallets, total: state.cash + vp + wallets };
}
export function setFunding(rate, cap) {
  if (
    !Number.isInteger(rate) ||
    rate < 0 ||
    rate > 50 ||
    !Number.isSafeInteger(cap) ||
    cap < 0
  )
    return false;
  Object.assign(state.manager, { rate, cap });
  return true;
}
export function reclaimVP(amount) {
  const m = state.manager;
  if (!Number.isFinite(amount) || amount <= 0) return 0;
  const take = Math.max(0, Math.min(m.maintenance, amount));
  m.maintenance -= take;
  state.cash += take;
  debtStatus();
  return take;
}
function returnWallet(line) {
  const m = line?.manager;
  if (!m) return;
  const vp = state.manager;
  vp.maintenance += budgetLeft(m);
  if (vp.maintenance < 0 && m.debtSince != null)
    vp.vpSince = Math.min(vp.vpSince ?? state.time, m.debtSince);
  m.allowance = m.usedBudget;
  debtStatus();
}
function budgetRoom() {
  return Math.max(0, Math.floor(state.cash - state.manager.floor));
}
export function pettyTarget(line) {
  const r = routes.indexOf(line);
  if (!line.manager?.enabled || line.special) return 0;
  const fleet = buses.filter((b) => b.r === r && !b.relief);
  if (!fleet.length && !buses.some((b) => b.lastRoute === r)) return 0;
  const risk = fleet.reduce(
    (n, b) =>
      n +
      (condition(b) < 50 ? 500 : 0) +
      Math.min(500, 100 * b.repairs + 200 * b.accidents),
    0,
  );
  const terrain = tripCost(line.stops, 1, 1);
  const volume = Math.min(
    1500,
    waiting(r) * 10 + fleet.reduce((n, b) => n + b.load.length * 5, 0),
  );
  return (
    Math.ceil(
      (800 +
        300 * fleet.length +
        risk +
        volume +
        Math.min(1200, terrain.cost * 0.1) +
        Math.min(1000, line.manager.lastUse * 0.25)) /
        100,
    ) * 100
  );
}
function pettyRequests() {
  return routes.flatMap((line) => {
    const target = pettyTarget(line);
    if (!target && (!line.manager || budgetLeft(line.manager) >= 0)) return [];
    const gap = Math.ceil(target - budgetLeft(line.manager));
    return gap > 0 ? [{ line, gap, target }] : [];
  });
}
function distribute(limit) {
  const requests = pettyRequests();
  let total = requests.reduce((n, x) => n + x.gap, 0);
  let pool = Math.min(
    total,
    Math.floor(limit),
    Math.floor(state.manager.maintenance),
  );
  for (const { line, gap } of requests) {
    if (!pool) break;
    const amount = Math.min(gap, Math.round((pool * gap) / total));
    line.manager.allowance += amount;
    state.manager.maintenance -= amount;
    pool -= amount;
    total -= gap;
  }
}
function spendPetty(line, amount) {
  const m = line?.manager;
  if (!m?.enabled) return 0;
  m.usedBudget += amount;
  if (budgetLeft(m) < 0) m.debtSince ??= state.time;
  return amount;
}
// Credit is based on current resale values and realised operating earnings.
// Financing principal never enters the profit calculation.
export function operatingProfit() {
  const lines = [state, ...routes, state.festivalLedger];
  const credits = Object.values(serviceResults(lines)).reduce(
    (n, x) => n + x.fees - x.costs,
    0,
  );
  return paise(
    lines
      .slice(1)
      .reduce(
        (n, l) => n + (l.revenue || 0) + (l.sales || 0) - (l.cost || 0),
        credits - state.idleCost,
      ),
  );
}
export function bankStatus() {
  const bank = state.bank;
  let assets = buses.reduce((n, b) => n + salePrice(b), 0);
  for (const t of towns) {
    for (const key of Object.keys(upgrades))
      if (t.assets?.[key])
        assets += Math.floor(upgrades[key][1] * (overdue(t, key) ? 0.4 : 0.65));
    for (const key of Object.keys(t.units || {}))
      assets += Math.floor((units[key] || 0) * 0.6);
  }
  const profit = paise(operatingProfit() + bank.closed - bank.interest);
  const days = bank.history.length;
  const avg = days ? bank.history.reduce((n, x) => n + x, 0) / days : profit;
  const limit = Math.max(
    0,
    Math.floor(
      Math.min(assets, Math.max(assets * 0.2, assets * 0.5 + avg * 3)) / 100,
    ) * 100,
  );
  const outstanding = paise(bank.loans.reduce((n, l) => n + l.balance, 0));
  const daily = paise(bank.loans.reduce((n, l) => n + payment(l).amount, 0));
  const available = Math.max(0, Math.floor(limit - outstanding));
  const rescue = Math.ceil(debtStatus().reduce((n, d) => n - d.balance, 0));
  return {
    assets,
    avg,
    days,
    limit,
    outstanding,
    daily,
    available,
    rescue,
    profit,
  };
}
function payment(loan) {
  const interest = paise(loan.balance * loan.rate);
  const principal =
    loan.left === 1
      ? loan.balance
      : Math.min(loan.balance, paise(loan.emi - interest));
  return { interest, principal, amount: paise(principal + interest) };
}
function reduceLoan(loan) {
  const bill = payment(loan);
  loan.balance = paise(loan.balance - bill.principal);
  loan.left--;
  return bill;
}
export function loanQuote(amount, term) {
  const b = bankStatus();
  if (
    !Number.isSafeInteger(amount) ||
    amount < 1 ||
    amount > b.available ||
    ![7, 14, 30].includes(term) ||
    state.bankrupt
  )
    return null;
  const rate = (b.avg < 0 ? 60 : b.avg > 0 ? 30 : 45) / 10000;
  const emi = paise((amount * rate) / (1 - (1 + rate) ** -term));
  const trial = { balance: amount, left: term, rate, emi };
  let interest = 0,
    last;
  while (trial.left) {
    last = reduceLoan(trial);
    interest += last.interest;
  }
  return {
    amount,
    term,
    rate,
    emi,
    interest: paise(interest),
    total: paise(amount + interest),
    final: last.amount,
  };
}
export function borrow(offer, rescue = false) {
  if (!offer) return false;
  const quote = loanQuote(offer.amount, offer.term);
  if (!quote || quote.rate !== offer.rate || quote.emi !== offer.emi)
    return false;
  const bank = state.bank;
  bank.loans.push({
    ...quote,
    id: ++bank.serial,
    balance: quote.amount,
    left: quote.term,
  });
  state.cash += quote.amount;
  if (rescue) {
    // Restore CEO first. Earmark only the proceeds needed for negative accounts.
    const ops =
      Math.max(0, -state.manager.maintenance) +
      routes.reduce(
        (n, l) => n + Math.max(0, l.manager ? -budgetLeft(l.manager) : 0),
        0,
      );
    const aid = Math.min(quote.amount, Math.max(0, state.cash), ops);
    state.cash -= aid;
    state.manager.maintenance += aid;
    repayRoutes();
  }
  debtStatus();
  return true;
}
export function settleLoan(id) {
  const bank = state.bank,
    l = bank.loans.find((l) => l.id === id);
  if (!l || state.bankrupt || state.cash - state.manager.floor < l.balance)
    return false;
  state.cash -= l.balance;
  bank.repaid = paise(bank.repaid + l.balance);
  bank.loans.splice(bank.loans.indexOf(l), 1);
  return true;
}
function bankClose() {
  const bank = state.bank;
  let amount = 0,
    interest = 0;
  for (const l of bank.loans) {
    const bill = reduceLoan(l);
    amount += bill.amount;
    interest += bill.interest;
  }
  bank.loans = bank.loans.filter((l) => l.left > 0);
  bank.interest = paise(bank.interest + interest);
  bank.repaid = paise(bank.repaid + amount - interest);
  state.cash -= paise(amount);
  bank.last = { amount: paise(amount), interest: paise(interest) };
  const profit = paise(operatingProfit() + bank.closed - bank.interest);
  bank.history.push(paise(profit - bank.opening));
  if (bank.history.length > 7) bank.history.shift();
  bank.opening = profit;
}

function closeDay() {
  bankClose();
  const m = state.manager,
    closing = state.cash;
  const transfer = Math.max(
    0,
    Math.min(
      Math.floor(((closing - m.floor) * m.rate) / 100),
      Math.floor(m.cap - m.maintenance),
    ),
  );
  state.cash -= transfer;
  m.maintenance += transfer;
  for (const line of routes) {
    const a = line.manager;
    if (!a?.enabled) continue;
    a.lastUse = a.usedBudget - a.openUse;
    a.openUse = a.usedBudget;
    const excess = Math.max(0, budgetLeft(a) - pettyTarget(line));
    a.allowance -= excess;
    m.maintenance += excess;
  }
  engineeringReview(true);
  const board = companyBoard();
  const total = treasury().total;
  m.report = {
    day: Math.floor(state.time / 1440),
    closing,
    transfer,
    total,
    change: total - m.opening,
    spent: m.spent - m.openSpent,
    need: board.need,
    requests:
      board.projects.length + fleetRequests().reduce((n, x) => n + x.total, 0),
  };
  m.opening = total;
  m.openSpent = m.spent;
}
// Twelve six-hour windows keep one-off surges from funding permanent facilities.
function siteSample(t) {
  const slot = Math.floor(state.time / 360);
  const rows = (t.activity ??= []);
  if (rows.at(-1)?.slot !== slot) {
    rows.push({
      slot,
      paid: 0,
      fares: 0,
      overflow: 0,
      lounge: 0,
      running: 0,
      electric: 0,
    });
    while (rows[0].slot <= slot - 12) rows.shift();
  }
  return rows.at(-1);
}
function recent(t) {
  const cutoff = Math.floor(state.time / 360) - 12;
  const totals = {
    paid: 0,
    fares: 0,
    overflow: 0,
    lounge: 0,
    running: 0,
    electric: 0,
  };
  for (const row of t.activity || []) {
    if (row.slot <= cutoff) continue;
    for (const key in totals) totals[key] += row[key] || 0;
  }
  return totals;
}
function dailyCare(key) {
  return Math.round(upgrades[key][1] * 0.08) / 5;
}
function forecastSite(p, days) {
  const t = towns[p.id],
    a = recent(t);
  let gross = 0;
  if (p.key === "cafe") gross = a.paid * 6;
  if (p.key === "charger") gross = a.electric * 0.3;
  if (p.key === "depot") gross = a.running * 0.12;
  // Only credit part of potentially recoverable fares. Added capacity
  // cannot create demand or sell seats the fleet doesn't have.
  if (p.key === "lounge") gross = a.lounge * 0.5;
  if (p.key === "terminal" && a.paid)
    gross = ((Math.min(a.overflow, a.paid * 0.25) * a.fares) / a.paid) * 0.35;
  const upkeep = dailyCare(p.key);
  const daily = paise(gross / days - upkeep);
  return {
    daily,
    dailyUpkeep: upkeep,
    payback: daily > 0 ? Math.ceil(p.price / daily) : null,
  };
}
function investmentPlan(projects, pettyNeed) {
  const bank = bankStatus(),
    days = Math.max(
      1,
      Math.min(3, (state.time - state.manager.auditStart) / 1440),
    );
  const maxDays = bank.avg < bank.daily ? 14 : 30;
  const manual = [],
    essential = [],
    candidates = [],
    held = [];
  let reserve = 0;
  for (const t of towns) {
    for (const key of Object.keys(upgrades))
      if (t.assets?.[key]) reserve += dailyCare(key);
    reserve += 60 * Object.keys(t.units || {}).length;
  }
  const pause =
    state.cash < 0 ||
    state.manager.maintenance < 0 ||
    routes.some((l) => l.manager && budgetLeft(l.manager) < 0)
      ? "Clear overdrafts first"
      : state.cash - bank.daily < state.manager.floor
        ? "Protect cash floor and loan payment"
        : state.time - state.manager.auditStart < 720
          ? "Collecting 12 hours of traffic"
          : state.time < state.manager.nextBuild
            ? "Next six-hour review"
            : null;
  for (const p of projects) {
    if (p.unit) continue;
    if (p.upkeep) {
      essential.push(p);
      continue;
    }
    if (p.key !== "interchange") Object.assign(p, forecastSite(p, days));
    if (towns[p.id].requests?.includes(p.key)) {
      p.manual = true;
      manual.push(p);
      continue;
    }
    p.hold =
      pause ||
      (!p.payback
        ? "Upkeep exceeds return"
        : p.payback > maxDays
          ? "Payback exceeds " + maxDays + " days"
          : null);
    if (p.hold) held.push(p);
    else candidates.push(p);
  }
  candidates.sort(
    (a, b) => b.daily / b.price - a.daily / a.price || b.daily - a.daily,
  );
  const best = candidates.shift();
  for (const p of candidates) {
    p.hold = "Lower return per rupee";
    held.push(p);
  }
  const facilities = [...essential, ...manual];
  if (best) facilities.push(best);
  // A funded project must leave enough cash for route wallets and a day of care.
  const buffer = best ? Math.ceil(reserve + best.dailyUpkeep) : 0;
  const need = Math.max(
    0,
    facilities.reduce((sum, p) => sum + p.price, 0) +
      buffer +
      pettyNeed -
      state.manager.maintenance,
  );
  return {
    facilities,
    held,
    maxDays,
    buffer,
    pettyNeed,
    need: Math.ceil(need),
  };
}

export function companyBoard() {
  const projects = new Map(),
    reviews = [];
  const vp = engineering();
  const propose = (r, id, key, reason, score = 100) => {
    const t = towns[id],
      unit = units[key],
      upkeep = overdue(t, key);
    if (t.closed || (unit ? t.units?.[key] : t.assets?.[key] && !upkeep))
      return;
    const code =
      (upkeep ? "care" : unit ? "unit" : "build") +
      "-" +
      id +
      "-" +
      key.replaceAll(" ", "");
    if (
      unit &&
      (state.manager.deferred?.[code] > state.time ||
        routes[r]?.manager?.procureAfter > state.time)
    )
      return;
    const technical = !unit && (key === "charger" || key === "depot");
    const rating = Math.round(score + (vp.skill + vp.knowledge) / 2);
    const approved = unit || upkeep || !technical || rating >= 100;
    if (
      technical &&
      !upkeep &&
      r >= 0 &&
      !reviews.some((x) => x.id === id && x.key === key && x.r === r)
    )
      reviews.push({ id, key, r, approved, reason, rating });
    if (!approved) return;
    if (!projects.has(code))
      projects.set(code, {
        code,
        id,
        key,
        reason,
        upkeep,
        unit: !!unit,
        technical,
        lines: [],
        title: unit ? key : upgrades[key][0],
        price: unit || Math.round(upgrades[key][1] * (upkeep ? 0.08 : 1)),
      });
    const entry = projects.get(code);
    if (r >= 0 && !entry.lines.includes(r)) entry.lines.push(r);
  };
  routes.forEach((line, r) => {
    const m = line.manager;
    if (!m?.enabled || line.special) return;
    const fleet = buses.filter((b) => b.r === r && !b.relief);
    const ev =
      fleet.some((b) => isElectric(b.m)) ||
      buses.some((b) => b.lastRoute === r && isElectric(b.m));
    if (!fleet.length) return;
    let far = null,
      distance = 0;
    const baseIds = line.stops.filter((i) => !i || towns[i].assets?.depot);
    for (const id of line.stops) {
      const t = towns[id],
        queue = waiting(r, id),
        activity = recent(t),
        traffic = activity.paid;
      if (t.closed) continue;
      const gap = Math.min(
        ...(baseIds.length ? baseIds : [0]).map((a) => dist(a, id)),
      );
      if (gap > distance) {
        distance = gap;
        far = id;
      }
      if (queue >= 50 || activity.overflow)
        propose(r, id, "terminal", queue + " in queue");
      if (queue >= 20 || activity.lounge)
        propose(r, id, "lounge", queue + " in queue");
      if (traffic >= 80) propose(r, id, "cafe", traffic + " boardings");
      if (ev && activity.electric >= 1500 && id)
        propose(r, id, "charger", "Electric running costs", 50);
      if ((traffic >= 120 || activity.running >= 7500) && gap >= 60)
        propose(
          r,
          id,
          "depot",
          Math.round(gap) + " km from a bay",
          30 + gap / 6,
        );
    }
    if (far != null && distance >= 45)
      propose(
        r,
        far,
        "Repair van",
        Math.round(distance) + " km from a bay",
        25 + distance / 4,
      );
    const end = line.stops
      .filter((i) => i && !towns[i].closed)
      .sort((a, b) => dist(0, b) - dist(0, a))[0];
    if (end != null) {
      if (ev) {
        propose(
          r,
          end,
          "charger",
          "EV terminus · " + Math.round(dist(0, end)) + " km from hub",
          40 + dist(0, end) / 5,
        );
        if (!towns[end].assets?.charger && dist(0, end) > 110)
          propose(r, end, "Charging van", "Remote EV corridor", 45);
      }
      if (fleet.some((b) => b.accidents) || fleet.length >= 4)
        propose(r, end, "Ambulance", "Incident or high fleet exposure", 45);
    }
  });
  // Facility renewals remain visible even if the original manager leaves.
  towns.forEach((t, id) => {
    for (const key of Object.keys(upgrades))
      if (overdue(t, key)) propose(-1, id, key, "Five-day inspection");
  });
  for (const [id, t] of towns.entries()) {
    for (const key of t.priorRequests || [])
      if (Object.hasOwn(upgrades, key) && !t.assets?.[key])
        propose(-1, id, key, "Prior request");
    for (const key of t.requests || []) {
      if (t.closed) continue;
      if (key === "interchange") {
        if (!t.transfer && !t.closed)
          projects.set("link-" + id, {
            code: "link-" + id,
            id,
            key,
            price: interchangeFee(id),
            title: "Interchange",
            reason: "Stop request",
            lines: [],
          });
      } else propose(-1, id, key, "Stop request");
    }
    for (const [kind, u] of Object.entries(t.units || {})) {
      if (state.time - u.last >= serviceCycle)
        projects.set("service-" + id + kind, {
          id,
          key: kind,
          service: true,
          upkeep: true,
          price: 300,
          title: kind,
          reason: "Five-day service",
          lines: [],
        });
    }
  }
  buses.forEach((b, index) => {
    if (b.vpService)
      projects.set("spare-" + index, {
        bus: b,
        id: b.base ?? b.parked ?? 0,
        upkeep: true,
        title: "Spare bus " + (index + 1),
        price: serviceQuote(b).price,
        reason: "Workshop visit",
        lines: [],
      });
  });
  const all = [...projects.values()];
  const pettyNeed = pettyRequests().reduce((n, x) => n + x.gap, 0);
  return {
    interRoute: pendingTrips(),
    ...investmentPlan(all, pettyNeed),
    projects: all.filter((p) => p.unit),
    reviews,
    room: budgetRoom(),
  };
}
export function fundEngineering(limit) {
  if (!Number.isSafeInteger(limit) || limit <= 0) return 0;
  const grant = Math.min(budgetRoom(), limit);
  if (grant) {
    state.cash -= grant;
    state.manager.maintenance += grant;
    engineeringReview(true);
  }
  return grant;
}
export function requestFacility(id, key) {
  const t = towns[id];
  if (!t || !available(id) || t.closed) return false;
  if (key === "unlink") {
    if (!t.transfer || toggleInterchange(id)) return false;
    const log = state.manager.works;
    log.unshift("Disabled interchange · " + cities[id].name);
    log.length = Math.min(6, log.length);
    return true;
  }
  if (
    key === "interchange"
      ? !id || t.transfer
      : !Object.hasOwn(upgrades, key) || t.assets?.[key]
  )
    return false;
  if (!(t.requests ??= []).includes(key)) t.requests.push(key);
  engineeringReview();
  return true;
}
export function approveProjects(code, approved) {
  let total = 0;
  const { projects } = companyBoard();
  for (const p of projects) {
    if (approved && !approved.has(p.code)) continue;
    if (
      (p.code !== code && code !== "all") ||
      state.cash - state.manager.floor < p.price
    )
      continue;
    const t = towns[p.id];
    state.cash -= p.price;
    state.capital += p.price;
    (t.units ??= {})[p.key] = { last: state.time, calls: 0 };
    total += p.price;
    for (const r of p.lines)
      if (routes[r])
        note(
          null,
          routes[r],
          "CEO approved " + p.title + " · " + cities[p.id].name,
        );
  }
  return total;
}
export function postponeOrders(r, reject = false) {
  const line = routes[r];
  if (!line?.manager?.enabled) return;
  line.manager.procureAfter = reject
    ? (Math.floor(state.time / 1440) + 1) * 1440
    : state.time + 360;
  note(
    null,
    line,
    reject ? "CEO declined today's orders" : "CEO deferred orders for 6h",
  );
}
export function deferProject(code) {
  if (!companyBoard().projects.some((x) => x.code === code)) return false;
  (state.manager.deferred ??= {})[code] = state.time + 360;
  return true;
}
function engineeringReview(allocate = false) {
  const m = state.manager;
  repayRoutes();
  const { facilities, buffer } = companyBoard();
  let allocated = false;
  for (const p of facilities) {
    if (allocate && !allocated && !p.upkeep) {
      distribute(m.maintenance * 0.25);
      allocated = true;
    }
    const t = towns[p.id];
    if (!p.upkeep && !p.manual) {
      distribute(m.maintenance);
      if (m.maintenance < p.price + buffer) continue;
    }
    if (!p.upkeep && m.maintenance < p.price) continue;
    if (p.bus) {
      delete p.bus.vpService;
      if (!startBooking(p.bus, true)) {
        p.bus.vpService = true;
        continue;
      }
    } else if (p.upkeep) {
      if (p.service) {
        t.units[p.key].last = state.time;
        m.jobs++;
      } else (t.inspected ??= {})[p.key] = state.time;
      state.idleCost += p.price;
    } else if (p.key === "interchange") {
      if (changeInterchange(p.id, true)) continue;
    } else if (!buildFacility(p.id, p.key, true)) continue;
    if (t.priorRequests)
      t.priorRequests = t.priorRequests.filter((k) => k !== p.key);
    if (t.requests) t.requests = t.requests.filter((key) => key !== p.key);
    if (!p.upkeep && !p.manual) m.nextBuild = state.time + 360;
    m.maintenance -= p.price;
    m.spent += p.price;
    const reason =
      (p.upkeep ? "Serviced " : "Built ") +
      p.title +
      " · " +
      cities[p.id].name +
      " · ₹" +
      p.price +
      (p.manual
        ? " · CEO request"
        : p.payback
          ? " · estimated " + p.payback + "d payback"
          : "");
    m.works.unshift(reason);
    m.works.length = Math.min(6, m.works.length);
    for (const r of p.lines)
      if (routes[r]?.manager) note(null, routes[r], "VP · " + reason);
  }
  if (m.maintenance >= 1) distribute(m.maintenance);
  debtStatus();
}
// One sweep of the assigned section. Only count seats over the distance
// travelled, and never sell the same waiting rider to two coaches.
function projectRun(line, b, price, dir, claimed = new Set()) {
  const low = b.run?.low ?? 0,
    high = b.run?.high ?? line.stops.length - 1;
  const stops = line.stops.slice(low, high + 1);
  if (dir < 0) stops.reverse();
  const cap = models[b.m][1],
    exits = stops.map(() => 0);
  let used = 0,
    km = 0,
    count = 0,
    revenue = 0,
    urgent = 0,
    late = false;
  for (let i = 0; i < stops.length - 1; i++) {
    const at = dir > 0 ? low + i : high - i,
      id = stops[i];
    used -= exits[i];
    if (used < cap && (exits[i] || stopReason(line, at, dir, b, price))) {
      for (const p of towns[id].q) {
        if (used >= cap) break;
        if (claimed.has(p)) continue;
        const end = stops.indexOf(
          line.through && stops.includes(p.dest)
            ? p.dest
            : usableRide(id, p)?.to,
        );
        if (
          end <= i ||
          omitted(b, line, id) ||
          omitted(b, line, stops[end]) ||
          crossesBlock(line, at, at + dir * (end - i))
        )
          continue;
        const distance = rideDistance(stops, i, end);
        if (!accepts(p, b, distance, price, id)) continue;
        claimed.add(p);
        used++;
        count++;
        exits[end]++;
        if (p.transit || p.prepaid || state.time - p.since >= 45) urgent++;
        if (state.time - p.since >= 60) late = true;
        if (!p.prepaid) {
          const fare = ticketPrice(distance, price, b.m, b.s);
          revenue +=
            fare + incentive(b.m, fare) + (towns[id].assets?.cafe ? 6 : 0);
        }
      }
    }
    km += used * dist(id, stops[i + 1]);
  }
  const distance = lengthOf(stops),
    trip = tripCost(stops, b.m, b.s);
  const net =
    revenue - trip.cost - (isElectric(b.m) ? distance * chargePerKm : 0);
  return {
    km,
    capacity: distance * cap,
    count,
    urgent,
    late,
    revenue,
    hourly: (net * 60) / Math.max(1, trip.minutes),
  };
}
const loadPct = (q) => Math.round((100 * q.km) / Math.max(1, q.capacity));
function serviceChoice(b, line) {
  if (atJunction(b)) return;
  if (b.run?.path) {
    if (b.load.length || !turnAt(b, b.at)) return;
    const path = b.run.path,
      back = b.r === b.run.partner;
    const proxy = {
      ...b,
      run: null,
      at: back ? path.length - 1 : 0,
      dir: back ? -1 : 1,
    };
    serviceChoice(proxy, { ...operator(b), stops: path, through: true });
    b.s = proxy.s;
    b.serviceChanged = proxy.serviceChanged;
    return;
  }
  const m = line.manager;
  if (
    !m?.enabled ||
    b.load.length ||
    b.relief ||
    line.special ||
    line.weather?.speed === 0 ||
    (b.run ? !turnAt(b, b.at) : b.at !== 0 && b.at !== line.stops.length - 1)
  )
    return;
  const current = projectRun(line, b, line.premium, b.dir);
  let best = current,
    choice = b.s;
  for (let s = 0; s < services.length; s++) {
    if (s === b.s || !scheduled(s)) continue;
    const q = projectRun(line, { ...b, s }, line.premium, b.dir);
    if (q.urgent < current.urgent || q.count < current.count || !q.count)
      continue;
    if (s === 3 && q.km < 0.6 * q.capacity && q.km <= current.km) continue;
    if (
      q.km > best.km + 1e-6 ||
      (Math.abs(q.km - best.km) < 1e-6 &&
        (q.count > best.count ||
          (q.count === best.count &&
            q.hourly > best.hourly + 25 &&
            state.time - (b.serviceChanged ?? -Infinity) >= 60)))
    ) {
      best = q;
      choice = s;
    }
  }
  m.serviceForecast =
    cities[line.stops[b.at]].name +
    " · " +
    services[choice][0] +
    " · " +
    loadPct(best) +
    "% projected load";
  if (choice === b.s) return;
  note(
    b,
    line,
    services[b.s][0] +
      " → " +
      services[choice][0] +
      " · " +
      loadPct(current) +
      "% → " +
      loadPct(best) +
      "% projected load",
  );
  b.s = choice;
  b.serviceChanged = state.time;
}
// Overrides belong to a single coach on its current assignment, in both directions.
export function requiredCall(line, at, b) {
  const id = line.stops[at],
    town = towns[id];
  if (!inRun(b, at)) return "Outside section";
  if (turnAt(b, at))
    return b.run?.partner != null &&
      id === routes[b.run.proposer].stops[b.run.join]
      ? "Shared stop"
      : "Turnaround";
  if (!at || at === line.stops.length - 1) return "Endpoint";
  if (id === 0 || town.transfer || town.assets?.terminal) return "Connection";
  if (
    b.relief ||
    line.special ||
    state.challenge?.dest === id ||
    line.weather?.speed === 0 ||
    (isElectric(b.m) && town.assets?.charger)
  )
    return "Priority stop";
  return "";
}
export function setCall(b, id, choice) {
  const line = routes[b.r],
    at = line?.stops.indexOf(id);
  if (
    !line ||
    at < 0 ||
    line.special ||
    b.relief ||
    !["auto", "stop", "skip"].includes(choice)
  )
    return false;
  if (choice === "auto") {
    if (b.calls) delete b.calls[id];
  } else {
    if (requiredCall(line, at, b)) return false;
    (b.calls ??= {})[id] = choice;
  }
  return true;
}
function omitted(b, line, id) {
  if (!inRun(b, line.stops.indexOf(id))) return true;
  return (
    b.calls?.[id] === "skip" && !requiredCall(line, line.stops.indexOf(id), b)
  );
}
// Stops behind the coach are previewed in its return direction.
export function callPlan(b) {
  const line = routes[b?.r];
  if (!line) return new Map();
  return new Map(
    line.stops.map((id, at) => {
      const dir = (at - b.at) * b.dir > 0 ? b.dir : -b.dir;
      const reason = stopReason(line, at, dir, b);
      return [id, reason];
    }),
  );
}
export function stopReason(line, at, dir, b, price = line.premium) {
  if (!inRun(b, at)) return "";
  const id = line.stops[at],
    town = towns[id],
    city = cities[id];
  if (town.closed) return "";
  if (emptyRun(b))
    return id === b.target
      ? b.duty === "pickup"
        ? "Extra pickup"
        : "Spare base"
      : "";
  if (b.load?.some((p) => p.to === id)) return "Drop-off";
  const required = requiredCall(line, at, b);
  if (required) return required;
  if (b.calls?.[id] === "skip") return "";
  if (b.calls?.[id] === "stop") return "Always stop";
  if (b.run && b.run.target === b.run.home && b.run.calls.includes(id))
    return "Return stop";
  if (line.manager?.enabled && !line.manager.skip) return "All stops";
  if (b.s === 0 || b.s === 3) return "All stops";
  if (city.size >= 3) return "Major city";
  if (b.s === 2 && city.type === "T") return "Tourist stop";
  let count = 0;
  for (const p of town.q) {
    const end = line.stops.indexOf(nextRide(id, p)?.to);
    if (
      end < 0 ||
      omitted(b, line, line.stops[end]) ||
      (end - at) * dir <= 0 ||
      crossesBlock(line, at, end)
    )
      continue;
    if (
      p.prepaid ||
      p.transit ||
      state.time - p.since >= (line.manager?.enabled ? 30 : 60)
    )
      return "Waiting rider";
    if (
      b.s === 1 &&
      accepts(p, b, rideDistance(line.stops, at, end), price, id) &&
      ++count >= 5
    )
      return "Group pickup";
  }
  return "";
}
function skipStop(b, line, id) {
  if (
    busy(b) ||
    b.booked ||
    b.pending != null ||
    stopReason(line, b.at, b.dir, b)
  )
    return false;
  const m = line.manager;
  if (m?.enabled) {
    m.skips++;
    note(
      b,
      line,
      services[b.s][0] +
        " passed " +
        cities[id].name +
        " · " +
        (b.calls?.[id] === "skip"
          ? "manual skip"
          : b.s === 1
            ? "fewer than 5 riders"
            : "outside priority stops"),
    );
  }
  return true;
}
function topUpIdle() {
  if (towns[0].outage) return;
  const candidates = pool(true).filter(
    (b) => isElectric(b.m) && b.range < electricRange * 0.3,
  );
  for (const b of candidates.sort((a, b) => a.range - b.range)) {
    const line = routes[b.lastRoute];
    if (!line?.manager?.enabled) continue;
    const price = Math.ceil(chargePerKm * (electricRange - b.range));
    if (budgetLeft(line.manager) < price) continue;

    if (chargeIdle(b)) {
      state.cash += spendPetty(line, price);
      line.manager.idleCharges += price;
      note(b, line, "Charging at hub · ₹" + price);
    }
  }
}
// Compare actual quoted fares for the queue once per hour. Reward serving
// waiting riders, especially on lines with a history of late pickups.
function reviewFare(line, r) {
  const m = line.manager;
  if (
    !m?.enabled ||
    !m.dynamic ||
    line.weather?.speed === 0 ||
    state.time < m.fareAt + 60
  )
    return;
  m.fareAt = state.time;
  const fleet = buses.filter(
    (b) =>
      b.r === r &&
      !b.run?.path &&
      scheduled(b.s) &&
      !busy(b) &&
      !emptyRun(b) &&
      b.pending == null,
  );
  if (!fleet.length) return;
  // Compare the busier direction of a full service cycle at each fare.
  // A crowd at opposite ends cannot fill the same departure.
  function quote(price) {
    const claimed = new Set();
    let peak = 0,
      revenue = 0,
      km = 0,
      urgent = 0,
      late = false;
    for (const dir of [1, -1]) {
      let used = 0,
        capacity = 0;
      for (const b of fleet) {
        const q = projectRun(line, b, price, dir, claimed);
        used += q.km;
        capacity += q.capacity;
        revenue += q.revenue;
        urgent += q.urgent;
        late ||= q.late;
      }
      peak = Math.max(peak, used / Math.max(1, capacity));
      km += used;
    }
    return { peak, km, revenue, urgent, late, count: claimed.size };
  }
  const current = line.premium,
    base = quote(current);
  let next = current,
    chosen = base,
    reason = "Holding fare";
  const late = base.late || managerReview(r).overdue > 0;
  const last = fleet.filter((b) => b.lastFill != null);
  const observed = last.length
    ? last.reduce((n, b) => n + b.lastFill, 0) / last.length
    : 1;
  if (current > 0) {
    const lower = Math.max(0, paise(current - 0.1)),
      q = quote(lower);
    if (
      q.km > base.km + 1e-6 ||
      q.count > base.count ||
      base.peak < 0.65 ||
      observed < 0.65 ||
      late
    ) {
      next = lower;
      chosen = q;
      reason = late ? "Long waits" : "Fill more seats";
    }
  }
  if (
    next === current &&
    !late &&
    base.peak >= 0.9 &&
    observed >= 0.8 &&
    current < maxPremium
  ) {
    const higher = Math.min(maxPremium, paise(current + 0.1)),
      q = quote(higher);
    if (
      q.count >= base.count &&
      q.urgent >= base.urgent &&
      q.km + 1e-6 >= base.km &&
      q.peak >= base.peak &&
      q.revenue > base.revenue
    ) {
      next = higher;
      chosen = q;
      reason = "Strong demand";
    }
  }
  m.fareReason =
    reason + " · " + Math.round(chosen.peak * 100) + "% projected peak load";
  if (setPremium(line, next))
    note(null, line, m.fareReason + " · premium ₹" + next.toFixed(2) + "/km");
}
// Look for groups travelling across a junction. Reserve only one temporary
// service per pair and charge both legs against the proposing share.
function throughBid(r, groups) {
  const line = routes[r];
  if (
    !groups.size ||
    buses.some(
      (b) => b.run?.path && (b.run.partner === r || b.run.proposer === r),
    )
  )
    return;
  let best;
  for (const t of partnerTracks(r)) {
    const host = routes[t.r];
    if (
      host.weather ||
      host.linkAfter > state.time ||
      state.linkOrders.some((q) => q.owner === t.r || q.host === t.r) ||
      buses.some(
        (b) => b.run?.path && (b.run.partner === t.r || b.run.proposer === t.r),
      )
    )
      continue;
    const hub = t.first.at(-1);
    const demand = towns[t.first[0]].q.filter(
      (p) =>
        !p.prepaid &&
        (p.dest === hub || t.ends.includes(host.stops.indexOf(p.dest))),
    );
    if (demand.length < 6) continue;
    for (const to of t.ends) {
      if (
        !demand.some((p) => p.dest === host.stops[to]) &&
        !towns[hub].q.some((p) => p.dest === host.stops[to] && !p.prepaid)
      )
        continue;
      const path = t.first.concat(section(host.stops, t.from, to).slice(1));
      if (path.some((z) => towns[z].closed)) continue;
      const proxy = { ...line, through: true, stops: path };
      for (const group of groups.values()) {
        const candidate = group.at(-1);
        if (!candidate) continue;
        for (let s = 1; s < services.length; s++) {
          const bus = {
            ...candidate,
            s,
            r,
            at: 0,
            dir: 1,
            run: null,
            calls: null,
          };
          const out = projectRun(proxy, bus, line.premium, 1),
            back = projectRun(proxy, bus, line.premium, -1);
          const fill = (out.km + back.km) / (out.capacity + back.capacity);
          if (out.km < out.capacity * 0.6) continue;
          const a = tripCost(path, bus.m, s),
            z = tripCost([...path].reverse(), bus.m, s);
          const gain =
            out.revenue +
            back.revenue / 2 -
            a.cost -
            z.cost -
            (isElectric(bus.m) ? 2 * lengthOf(path) * chargePerKm : 0);
          const score = (gain * 60) / Math.max(1, a.minutes + z.minutes);
          if (
            score <= 0 ||
            (best &&
              (best.fill > fill || (best.fill === fill && best.score >= score)))
          )
            continue;
          const n = demand.filter(
            (p) =>
              path.includes(p.dest) &&
              accepts(
                p,
                bus,
                lengthOf(path.slice(0, path.indexOf(p.dest) + 1)),
                line.premium,
                path[0],
              ),
          ).length;
          if (n < 6) continue;
          best = {
            r,
            group,
            link: t,
            path,
            gain,
            projected: [loadPct(out), loadPct(back)],
            to,
            s,
            score,
            fill,
            priority: score,
            at: t.terminal,
            trips: Math.min(6, Math.ceil(n / models[bus.m][1])),
          };
        }
      }
    }
  }
  return best;
}
// A request identifies a plan, never a mutable fleet index. The CEO can
// authorize only that exact itinerary and coach type while it is still valid.
export function pendingTrips() {
  return state.linkOrders.filter(
    (q) =>
      state.time < q.expires &&
      routes[q.owner]?.manager?.enabled &&
      routes[q.host]?.manager?.enabled,
  );
}
function proposeTrips(bid) {
  const { r, link, group, path, trips, s, to, gain, projected } = bid;
  const q = {
    id: state.nextOrder++,
    owner: r,
    host: link.r,
    terminal: link.terminal,
    from: link.from,
    to,
    path,
    trips,
    model: group.at(-1).m,
    s,
    gain,
    projected,
    expires: state.time + 180,
  };
  state.linkOrders.push(q);
  note(
    null,
    routes[r],
    "CEO request · " + trips + " rounds with " + routes[q.host].name,
  );
}
export function decideTrip(id, approve) {
  const q = pendingTrips().find((o) => o.id === id);
  if (!q) return "Request expired";
  const own = routes[q.owner],
    host = routes[q.host];
  if (approve) {
    const b = pool()
      .filter((o) => o.m === q.model)
      .sort((a, b) => (b.range || 0) - (a.range || 0))[0];
    if (!b) return "No idle " + models[q.model][0] + " available";
    const track = partnerTracks(q.owner).find(
      (t) =>
        t.r === q.host &&
        t.terminal === q.terminal &&
        t.from === q.from &&
        t.ends.includes(q.to),
    );
    if (
      !track ||
      track.first.concat(section(host.stops, q.from, q.to).slice(1)).join() !==
        q.path.join()
    )
      return "Track changed";
    const old = b.s;
    b.s = q.s;
    if (
      !startPartnerRun(
        b,
        q.owner,
        q.host,
        q.terminal,
        q.from,
        q.to,
        q.trips,
        approvedBatch,
      )
    ) {
      b.s = old;
      return "Trip unavailable · check closures";
    }
  } else own.linkAfter = state.time + 1440;
  state.linkOrders = state.linkOrders.filter((o) => o.id !== id);
  own.manager.plan =
    (approve ? "CEO approved" : "CEO declined") + " · " + host.name;
  note(null, own, own.manager.plan);
  return true;
}
function manageNetwork() {
  state.linkOrders = pendingTrips();
  routes.forEach(reviewFare);
  topUpIdle();
  positionSpares();
  routes.forEach((_, r) => peakService(r));
  const options = [];
  const idle = pool();
  // Reuse quotes across identical vehicles.
  const groups = new Map();
  for (const b of idle) {
    const key = b.m;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(b);
  }
  for (const group of groups.values())
    group.sort((a, b) => (a.range || 0) - (b.range || 0));
  // Leave one matching coach per pending order out of routine bids.
  // Manual assignments and emergency cover still have priority.
  for (const q of state.linkOrders) groups.get(q.model)?.pop();
  routes.forEach((line, r) => {
    if (
      !line.manager?.enabled ||
      line.special ||
      line.weather?.speed === 0 ||
      line.stops.some((i) => towns[i].closed)
    ) {
      if (line.manager?.enabled)
        line.manager.plan = "Monitoring closure · regular dispatch paused";
      delete line.quietSince;
      return;
    }
    const active = buses.filter(
      (b) =>
        b.r === r &&
        scheduled(b.s) &&
        !b.relief &&
        !b.special &&
        !busy(b) &&
        b.pending == null,
    );
    const m = line.manager;
    const review = managerReview(r);
    const occupied =
      active.reduce((n, b) => n + b.load.length, 0) + review.queue;
    if (review.overdue >= 6) m.pressureSince ??= state.time;
    else m.pressureSince = null;
    m.plan = review.queue
      ? review.overdue
        ? "Late pickups · checking relief capacity"
        : "Monitoring queues and inbound seats"
      : "Holding current service";
    if (!active.length) m.plan = "Seeking an available coach";
    if (m.pressureSince != null && state.time - m.pressureSince >= 30)
      m.plan = "Persistent delays · requesting capacity";

    const seats = active.reduce((n, b) => n + models[b.m][1], 0);
    if (active.length > 1 && !review.overdue && occupied < seats * 0.25) {
      line.quietSince ??= state.time;
      if (
        state.time - line.quietSince >= 45 &&
        active.every((b) => !b.extra || state.time - b.extra >= 90)
      ) {
        const release = active
          .filter(
            (b) =>
              !b.run &&
              active.some((o) => o !== b && !o.run) &&
              occupied <= (seats - models[b.m][1]) * 0.75,
          )
          .sort(
            (a, b) =>
              a.load.length - b.load.length || models[b.m][4] - models[a.m][4],
          )[0];
        if (release && detach(release)) {
          m.plan = "Light demand · releasing a coach";
          note(
            release,
            line,
            release.pending === -1
              ? "Returning after drop-offs"
              : "Returned to fleet · light demand",
          );
          delete line.quietSince;
          return;
        }
      }
    } else delete line.quietSince;
    if (routeSpares(r).some((b) => b.duty === "pickup")) {
      m.plan = "Spare on the way for pickup";
      return;
    }
    const pending = state.linkOrders.some((q) => q.owner === r || q.host === r);
    const through =
      !pending && state.time >= (line.linkAfter || 0) && throughBid(r, groups);
    if (through) {
      proposeTrips(through);
      through.group.pop();
    }
    if (pending || through) m.plan = "Inter-route trips · awaiting CEO";
    if (active.length && !review.queue) return;
    for (const group of groups.values()) {
      const candidate = group.at(-1);
      if (!candidate) continue;
      let best;
      for (let s = 0; s < services.length; s++) {
        if (!scheduled(s)) continue;
        const bid = opportunity(r, { ...candidate, s }, active);
        if (!bid || bid.score <= 0) continue;
        const priority = bid.score * (1 + Math.min(1, (bid.oldest || 0) / 90));
        if (
          !best ||
          (bid.riders ?? 0) > (best.riders ?? 0) ||
          (bid.riders === best.riders && priority > best.priority)
        )
          best = { ...bid, priority, s, group };
      }
      if (best) options.push(best);
    }
  });
  const changed = new Set();
  for (const bid of options.sort((a, b) => b.priority - a.priority)) {
    if (changed.has(bid.r) || !bid.group.length) continue;
    const bus = bid.group.pop(),
      line = routes[bid.r],
      prior = bus.s;
    bus.s = bid.s;
    const pickup =
      bid.at == null ? "full route" : cities[line.stops[bid.at]].name;
    const plan =
      services[bid.s][0] +
      " · " +
      pickup +
      " · estimated +₹" +
      Math.round(bid.score) +
      "/h";
    if (bid.trips) {
      const launched = startRun(bus, bid.r, bid.at, bid.to, bid.trips, true);
      if (!launched) {
        bus.s = prior;
        bid.group.push(bus);
        continue;
      }
    } else {
      dispatch(bus, bid.r, { ...bid, keepService: true });
      bus.extra = state.time;
    }
    delete line.quietSince;
    line.manager.plan = plan;
    note(bus, line, plan);
    changed.add(bid.r);
  }
}
export function appointManager(r, enabled) {
  const line = routes[r];
  if (!line?.manager || line.special) return;
  if (!enabled) returnWallet(line);
  line.manager.enabled = enabled;
  if (!enabled) state.linkOrders = pendingTrips();
  positionSpares();
  delete line.quietSince;
  delete line.shortage;
}
export function reviewOperations() {
  engineeringReview();
  if (routes.some((line) => line.manager?.enabled)) manageNetwork();
}
export function detach(b) {
  if (b.special || b.relief || busy(b) || b.r === -1 || b.pending != null)
    return false;
  if (b.load.length) b.pending = -1;
  else dispatch(b, -1);
  return true;
}
export function duplicate(b, qty) {
  if (!routes[b.r] || !Number.isSafeInteger(qty) || qty < 1) return false;
  if (
    b.run &&
    [b.run.low, b.run.high].some((at) => towns[routes[b.r].stops[at]].closed)
  )
    return false;
  if (b.run?.path) {
    const u = b.run;
    if (
      !routes[u.proposer].manager.enabled ||
      !routes[u.partner].manager.enabled ||
      u.path.some((id) => towns[id].closed) ||
      crossesBlock(routes[u.proposer], u.terminal, u.join) ||
      crossesBlock(routes[u.partner], u.from, u.to)
    )
      return false;
  }
  const cost = models[b.m][3] * qty;
  if (cost > state.cash) return false;
  state.cash -= cost;
  for (let i = 0; i < qty; i++) {
    if (!b.run) {
      addBus(b.r, b.m, b.s);
      continue;
    }
    deploy(-1, b.m, b.s);
    if (b.run.path) {
      const { proposer, partner, terminal, from, to, total } = b.run;
      startPartnerRun(
        buses.at(-1),
        proposer,
        partner,
        terminal,
        from,
        to,
        total,
      );
      continue;
    }
    const run = { ...b.run, calls: [], remaining: b.run.total || null };
    run.target = run.home === run.low ? run.high : run.low;
    dispatch(buses.at(-1), b.r, {
      run,
      at: run.home,
      dir: Math.sign(run.target - run.home),
      keepService: true,
    });
  }
  return true;
}
export function canMove(b) {
  if (b.special || busy(b) || b.relief || b.terminal != null) return false;
  if (b.r === -1) return true;
  return (
    b.pending == null &&
    buses.some(
      (other) =>
        other !== b &&
        !other.relief &&
        other.r === b.r &&
        other.pending == null,
    )
  );
}
export function moveBus(b, r) {
  if (!routes[r] || routes[r].special || b.r === r || !canMove(b)) return false;
  if (b.load.length) b.pending = r;
  else dispatch(b, r);
  return true;
}
// Only passenger departures follow the timetable. Emergency response
// and empty positioning trips must still reach their destinations.
function scheduled(service) {
  const minute = state.time % 1440;
  return service !== 0 || (minute >= 360 && minute < 1080);
}
export function offDuty(b) {
  return (
    b.r >= 0 &&
    !scheduled(b.s) &&
    !b.t &&
    !b.passing &&
    !b.rescue &&
    !b.retreat &&
    !emptyRun(b)
  );
}
function parkOvernight(b, id) {
  delete b.fillUntil;
  b.overnight = true;
  b.delay = 0;
  b.holding = false;
  // Keep the paid leg valid on the next bus, even without an interchange.
  if (b.load.length) {
    recordStop(id, 0, b.load.length, 0);
    for (const p of b.load)
      towns[id].q.push({
        ...p,
        prepaid: true,
        transit: true,
        since: state.time,
      });
    b.load = [];
  }
  if (b.pending != null) dispatch(b, b.pending);
}
// Wait only at turnarounds, never between pickups. Existing timetable
// delays already give the queue time to form and do not start another hold.
function canWait(b, line) {
  if (atJunction(b)) return false;
  if (
    !line.manager?.enabled ||
    line.special ||
    line.weather ||
    b.duty ||
    b.booked ||
    b.pending != null ||
    b.relief ||
    b.rescue ||
    b.work ||
    b.t ||
    b.stuck ||
    (b.run ? !turnAt(b, b.at) : b.at !== 0 && b.at !== line.stops.length - 1) ||
    (b.s === 0 && state.time % 1440 >= 1065)
  )
    return false;
  const threshold = Math.ceil(models[b.m][1] * 0.6);
  const priority = (p) => p.transit || p.prepaid || state.time - p.since >= 30;
  if (b.load.length >= threshold || b.load.some(priority)) return false;
  if (
    line.stops.some((id) =>
      towns[id].q.some((p) => priority(p) && usableRide(id, p)?.r === b.r),
    )
  )
    return false;
  if (b.run?.path) {
    const path = b.run.path;
    const back = b.r === b.run.partner;
    const proxy = {
      ...b,
      run: null,
      at: back ? path.length - 1 : 0,
      dir: back ? -1 : 1,
    };
    const owner = operator(b);
    const q = projectRun(
      { ...owner, through: true, stops: path },
      proxy,
      owner.premium,
      proxy.dir,
    );
    return !q.urgent && q.count + b.load.length < threshold;
  }
  let demand = b.load.length;
  for (let at = b.at; inRun(b, at) && line.stops[at] != null; at += b.dir) {
    const id = line.stops[at];
    if (towns[id].closed) return false;
    if (omitted(b, line, id)) continue;
    for (const p of towns[id].q) {
      const end = line.stops.indexOf(usableRide(id, p)?.to);
      if (
        end < 0 ||
        (end - at) * b.dir <= 0 ||
        omitted(b, line, line.stops[end])
      )
        continue;
      if (priority(p)) return false;
      if (
        accepts(p, b, rideDistance(line.stops, at, end), line.premium, id) &&
        ++demand >= threshold
      )
        return false;
    }
  }
  return true;
}
function boardAndWait(b, id) {
  board(b, id);
  const line = routes[b.r];
  if (!scheduled(b.s) || !canWait(b, line)) return;
  const wait = 15 - (state.time % 15);
  if (b.load.length && wait > 8) return;
  b.fillUntil = state.time + wait;
}
function board(b, id) {
  if (!scheduled(b.s)) return;
  delete b.overnight;
  if (emptyRun(b) || routes[b.r]?.special <= state.time) return;
  if (busy(b) || b.pending != null || towns[id].closed || b.retreat) return;
  const town = towns[id],
    line = routes[b.r],
    s = line.stops;
  serviceChoice(b, line);
  const previousLoad = b.load.length;
  let fares = 0;
  town.q = town.q.filter((p) => {
    if (b.load.length >= models[b.m][1]) return true;
    const run = b.run,
      link = run?.path;
    const back = link && run.target === run.home;
    let leg = usableRide(id, p),
      km;
    if (link && link.includes(p.dest)) {
      const a = link.indexOf(id),
        z = link.indexOf(p.dest);
      if (
        (z - a) * (back ? -1 : 1) <= 0 ||
        towns[p.dest].closed ||
        b.calls?.[p.dest] === "skip"
      )
        return true;
      const segment = section(link, a, z);
      if (
        segment.some(
          (v, i) =>
            i &&
            [run.proposer, run.partner].some((r) => {
              const l = routes[r],
                k = blockIndex(l);
              return (
                k >= 0 &&
                ((l.stops[k] === v && l.stops[k + 1] === segment[i - 1]) ||
                  (l.stops[k + 1] === v && l.stops[k] === segment[i - 1]))
              );
            }),
        )
      )
        return true;
      km = lengthOf(segment);
      leg = { to: p.dest };
    } else {
      const end = s.indexOf(leg?.to);
      if (
        !leg ||
        end < 0 ||
        omitted(b, line, id) ||
        omitted(b, line, leg.to) ||
        crossesBlock(line, b.at, end) ||
        (end - b.at) * b.dir <= 0
      )
        return true;
      km = rideDistance(s, b.at, end);
    }
    const premium = operator(b).premium;
    if (!accepts(p, b, km, premium, id)) {
      if (
        !town.assets?.lounge &&
        !p.loungeTrial &&
        p.budget < interest(km, premium, b.s, (state.time - p.since) * 0.5, b.m)
      ) {
        p.loungeTrial = true;
        siteSample(town).lounge += ticketPrice(km, premium, b.m, b.s);
      }
      line.fareLog.declines++;
      return true;
    }
    const paid = p.prepaid ? (p.paid ?? 0) : ticketPrice(km, premium, b.m, b.s);
    const bonus = p.prepaid ? 0 : incentive(b.m, paid);
    const split = p.prepaid
      ? p.split
      : b.run?.proposer != null
        ? {
            owner: b.run.proposer,
            host: run.partner,
            book: run.book,
            back: b.run.target === b.run.home,
          }
        : undefined;
    if (!p.prepaid) {
      const sample = siteSample(town);
      sample.paid++;
      sample.fares += paid;
      fares += paid + bonus;
      postTicket(line, paise(paid + bonus), split);
      if (bonus) line.evBonus = paise((line.evBonus || 0) + bonus);
      if (town.assets?.cafe) {
        town.sales = (town.sales || 0) + 6;
        line.sales = (line.sales || 0) + 6;
        b.net += 6;
        state.cash += 6;
      }
      if (line.manager)
        line.manager.traffic[id] = (line.manager.traffic[id] || 0) + 1;
      if (line.manager) {
        const wait = Math.max(0, state.time - p.since);
        line.manager.boards++;
        line.manager.wait += wait;
        if (wait > 60) line.manager.late++;
      }
      line.fareLog.boards++;
      line.fareLog.wait += Math.max(0, state.time - p.since);
    }
    b.load.push({
      ...p,
      ...(split ? { split } : {}),
      // A refund also reverses the corresponding share of the incentive.
      paid: paise(paid + bonus),
      origin: p.origin ?? id,
      to: leg.to,
    });
    return false;
  });
  recordStop(id, b.load.length - previousLoad, 0, fares);
  state.cash += fares;
  b.net += fares;
}
export function period(time = state.time) {
  const hour = (time % 1440) / 60;
  return hour < 5 || hour >= 22
    ? "Night"
    : hour >= 7 && hour < 10
      ? "Morning rush"
      : hour >= 16 && hour < 19
        ? "Evening rush"
        : "Off-peak";
}
export function demandFactor(c, time = state.time) {
  const phase = period(time);
  const weekend = Math.floor(time / 1440) % 7 >= 5;
  if (phase === "Night") return 0.2;
  if (c.type === "T" && weekend) return 1.9;
  if (phase === "Morning rush") return c.type === "R" ? 2.1 : 1.3;
  if (phase === "Evening rush") return c.type === "B" ? 2.1 : 1.3;
  return 0.85;
}
// Estimated time between services, using the combined frequency of the fleet.
export function headway(r) {
  const line = routes[r],
    active = buses.filter(
      (b) =>
        b.r === r &&
        scheduled(b.s) &&
        !emptyRun(b) &&
        b.pending == null &&
        !busy(b),
    );
  const speed =
    (line.weather?.speed || 1) *
    active.reduce((v, b) => v + models[b.m][2] * services[b.s][2], 0);
  if (!speed) return 0;
  const pressure = waiting(r) / active.reduce((n, b) => n + models[b.m][1], 0);
  return Math.max(
    2,
    Math.round(
      (120 *
        line.stops
          .slice(1)
          .reduce((km, v, i) => km + road(line.stops[i], v).timed, 0)) /
        speed /
        (1 + Math.min(1, pressure)),
    ),
  );
}
function spaceBus(b, z) {
  const line = routes[b.r];
  if (
    line.spacing === false ||
    !buses.some((o) => o !== b && o.r === b.r && o.pending == null)
  )
    return;
  const slots = (line.departures ??= {});
  const key = z + "/" + b.dir;
  let gap = Math.min(30, headway(b.r));
  if (line.manager?.enabled) {
    const q = towns[z].q.filter((p) => {
      const ride = nextRide(z, p);
      return (
        ride?.r === b.r &&
        (line.stops.indexOf(ride.to) - b.at) * b.dir > 0 &&
        !omitted(b, line, ride.to)
      );
    });
    if (q.length >= models[b.m][1] || q.some((p) => state.time - p.since >= 45))
      gap = 0;
    else if (q.length >= models[b.m][1] / 2) gap = Math.min(gap, 5);
  }
  const next = Math.max(state.time, (slots[key] ?? -Infinity) + gap);
  slots[key] = next;
  b.delay = next - state.time;
}
// These rotate within each region on game time, independently of calendar dates.
const calendar = {
  east: [
    ["Rath Yatra", "Puri"],
    ["Konark Dance Festival", "Konark"],
    ["Durga Puja", "Kolkata"],
    [
      "Millet & Seed Exchange",
      "Koraput",
      "farm",
      "Hill farmers swap hardy millet seeds and compete in a blind tasting of ragi dishes.",
    ],
    [
      "Brass Casting Workshop",
      "Dhenkanal",
      "craft",
      "Visitors shape wax models and watch artisans cast them in brass.",
    ],
    [
      "Beach Kabaddi Cup",
      "Gopalpur",
      "sport",
      "Fishing villages field teams for a knockout tournament on the sand.",
    ],
    [
      "Chilika Catch Fair",
      "Balugaon",
      "farm",
      "Lake cooperatives hold a dawn auction and a freshwater cooking contest.",
    ],
    [
      "Forest Fibre Studio",
      "Phulbani",
      "craft",
      "Weavers teach visitors to turn local grasses into baskets and mats.",
    ],
    [
      "Hill Trail Relay",
      "Daringbadi",
      "sport",
      "Relay teams trade batons at checkpoints through the coffee hills.",
    ],
  ],
  north: [
    ["Holi", "Mathura"],
    ["Taj Mahotsav", "Agra"],
    ["Diwali", "Ayodhya"],

    [
      "Basmati Field Days",
      "Karnal",
      "farm",
      "Growers compare fragrant rice varieties and show off small harvesting tools.",
    ],
    [
      "Aipan Painting Studio",
      "Almora",
      "craft",
      "Artists teach families to paint rice-paste patterns on red panels.",
    ],
    [
      "River Paddle Cup",
      "Rishikesh",
      "sport",
      "Paddlers compete in timed heats along a marked river course.",
    ],
    [
      "Orchard Exchange",
      "Haldwani",
      "farm",
      "Hill growers trade fruit saplings and demonstrate grafting techniques.",
    ],
    [
      "Brassware Workshop",
      "Rewari",
      "craft",
      "Metalworkers guide visitors through hammering and engraving a small bowl.",
    ],
    [
      "Akharas Wrestling Meet",
      "Sonipat",
      "sport",
      "Local wrestling schools send their best pairs to compete in the mud ring.",
    ],
  ],
  west: [
    ["Ganesh Chaturthi", "Pune"],
    ["Navratri", "Vadodara"],
    ["Kite Festival", "Ahmedabad"],

    [
      "Alphonso Harvest Fair",
      "Ratnagiri",
      "farm",
      "Orchards compete for the sweetest mango and trade grafted saplings.",
    ],
    [
      "Kutch Block Print Lab",
      "Bhuj",
      "craft",
      "Printers show how carved wooden blocks build a pattern one colour at a time.",
    ],
    [
      "Monsoon Trail Cup",
      "Matheran",
      "sport",
      "Runners tackle a ridge relay between hilltop viewpoints.",
    ],
    [
      "Spice & Cashew Market",
      "Mapusa",
      "farm",
      "Smallholders share spice blends and roast cashews at open-air stalls.",
    ],
    [
      "Desert Embroidery Circle",
      "Barmer",
      "craft",
      "Visitors stitch mirrored patches alongside desert embroidery groups.",
    ],
    [
      "Coastal Football Shield",
      "Margao",
      "sport",
      "Village clubs meet for a five-a-side cup with a floodlit final.",
    ],
  ],
  south: [
    ["Dasara", "Mysuru"],
    ["Pongal", "Chennai"],
    ["Thrissur Pooram", "Thrissur"],

    [
      "Coffee Blossom Fair",
      "Madikeri",
      "farm",
      "Plantation families host a coffee tasting and a seedling exchange.",
    ],
    [
      "Stone Carving Studio",
      "Hampi",
      "craft",
      "Sculptors teach visitors to carve geometric patterns into practice stone.",
    ],
    [
      "Hill Climb Classic",
      "Nandi Hills",
      "sport",
      "Cyclists race uphill in team time trials to the summit.",
    ],
    [
      "Tea Leaf Challenge",
      "Munnar",
      "farm",
      "Tea growers run leaf grading contests and compare small-batch brews.",
    ],
    [
      "Silk Loom Workshop",
      "Kanchipuram",
      "craft",
      "Weavers invite apprentices to design a border and work a handloom.",
    ],
    [
      "Backwater Boat Sprint",
      "Alappuzha",
      "sport",
      "Rowing crews race short heats through the backwaters.",
    ],
  ],
  central: [
    ["Orange harvest fair", "Amravati"],
    ["Tribal dance festival", "Raipur"],
    ["Simhastha", "Ujjain"],

    [
      "Rice Diversity Fair",
      "Bhandara",
      "farm",
      "Growers display heirloom paddy and invite cooks to a rice tasting.",
    ],
    [
      "Bell Metal Workshop",
      "Kanker",
      "craft",
      "Artisans demonstrate lost-wax casting and help visitors shape clay moulds.",
    ],
    [
      "Satpura Trail Games",
      "Pachmarhi",
      "sport",
      "Teams navigate a forest-edge orienteering course using paper maps.",
    ],
    [
      "Lac Growers Market",
      "Seoni",
      "farm",
      "Forest producers compare resin harvests and sell natural dyes.",
    ],
    [
      "Terracotta Studio",
      "Sirpur",
      "craft",
      "Potters run small workshops in tile stamping and clay relief.",
    ],
    [
      "Village Archery League",
      "Jagdalpur",
      "sport",
      "District clubs compete in a team target archery tournament.",
    ],
  ],
  northeast: [
    ["Cherry Blossom Festival", "Shillong"],
    ["Bihu", "Jorhat"],
    ["Hornbill Festival", "Kohima"],

    [
      "Rice & Fish Fair",
      "Ziro",
      "farm",
      "Growers demonstrate how paddy fields can also support fish farming.",
    ],
    [
      "Mask Making Workshop",
      "Majuli",
      "craft",
      "Visitors build bamboo frames and paint expressive theatre masks.",
    ],
    [
      "River Kayak Cup",
      "Dawki",
      "sport",
      "Pairs navigate a slalom course on the Umngot River.",
    ],
    [
      "Orchard Harvest Day",
      "Bomdila",
      "farm",
      "Apple growers trade saplings and judge fresh juice blends.",
    ],
    [
      "Bamboo Weaving Lab",
      "Haflong",
      "craft",
      "Makers teach visitors to split bamboo and weave patterned baskets.",
    ],
    [
      "Highland Football Cup",
      "Sohra",
      "sport",
      "Teams from the surrounding hills play a seven-a-side knockout cup.",
    ],
  ],
};
const formats = {
  major: {
    label: "Festival Express",
    goals: [30, 90],
    rewards: [8000, 22000],
    hours: 8,
  },
  farm: {
    label: "Harvest fair",
    goals: [24, 60],
    rewards: [6500, 16000],
    hours: 6,
    tip: "Most growers travel in the first two hours. Have buses ready at the hub when the fair opens.",
  },
  craft: {
    label: "Craft workshop",
    goals: [18, 42],
    rewards: [5000, 12500],
    hours: 6,
    tip: "Class groups leave every 90 minutes. Stagger departures to catch each session.",
  },
  sport: {
    label: "Sports meet",
    goals: [36, 84],
    rewards: [9500, 21500],
    hours: 7,
    tip: "Fans travel in two waves, at opening and three hours later. Keep seats free for the second wave.",
  },
};
export const festivalOptions = () => calendar[region.id];
export const hostOpen = (index) => {
  const option = festivalOptions()[index];
  return !!option && available(cities.findIndex((c) => c.name === option[1]));
};
export function chooseFestival(index) {
  if (state.challenge || !Number.isInteger(index) || !hostOpen(index))
    return false;
  state.round = index;
  return true;
}

export function festival() {
  const run = state.challenge;
  const choices = festivalOptions();
  // Older saves used a three-event rotation. Keep accepted destinations intact.
  const index = run
    ? choices.findIndex(([, place]) => place === cities[run.dest].name)
    : state.round % choices.length;
  const [title, place, kind = "major", story] = choices[index];
  const format = formats[kind];
  const dest = cities.findIndex((c) => c.name === place);
  const hours = format.hours + Math.ceil(dist(0, dest) / 45);
  const status = !run
    ? "offer"
    : run.won
      ? "won"
      : state.time >= run.end
        ? "missed"
        : state.time < run.start
          ? "prep"
          : "live";
  return {
    title,
    kind,
    index,
    format,
    story,
    place,
    dest,
    hours,
    status,
    connected: !!usableRide(0, { dest }),
    run,
  };
}
export function acceptFestival(hard) {
  if (state.challenge && state.time >= state.challenge.start) return;
  const { hours, dest, format, kind } = festival();
  const start = state.nextFest;
  state.challenge = {
    start,
    end: start + hours * 60,
    dest,
    count: 0,
    kind,
    goal: format.goals[hard ? 1 : 0],
    reward: format.rewards[hard ? 1 : 0],
    won: false,
  };
}
// The regional clock rotates between major festivals and smaller hosts.
const hostOrder = [0, 3, 1, 4, 2, 5, 6, 7, 8];
export function nextFestival() {
  const { run, index, place } = festival();
  if (!run || state.time < run.end) return;
  state.lastFestival = {
    place,
    won: run.won,
    count: run.count,
    reward: run.reward,
  };
  const offset = hostOrder.indexOf(index);
  for (let i = 1; i <= hostOrder.length; i++) {
    const candidate = hostOrder[(offset + i) % hostOrder.length];
    if (hostOpen(candidate)) {
      state.round = candidate;
      break;
    }
  }
  state.challenge = null;
  state.nextFest = run.end + 360;
}
function specialDeparture(b, run) {
  let r = routes.findIndex((line) => line.special === run.end);
  if (r < 0) {
    r = routes.length;
    const line = {
      name: cities[run.dest].name + " Special",
      stops: [0, run.dest],
      color: nextColor(),
      premium: 0,
      revenue: 0,
      cost: 0,
      special: run.end,
    };
    line.fareLog = beginPeriod(line);
    routes.push(line);
  }
  const others = buses.filter((o) => o.r === r && o.at === 0 && !o.t);
  Object.assign(b, {
    r,
    at: 0,
    dir: 1,
    t: 0,
    delay: others.length
      ? Math.max(...others.map((o) => o.delay || 0)) + 12
      : state.time - run.start < 1 ||
          towns[0].q.some((p) => p.dest === run.dest)
        ? 0.01
        : 15 - (state.time % 15),
  });
  connect();
}
export function festivalBus(b) {
  if (!buses.includes(b) || b.r !== -1 || b.terminal != null) return false;
  if (b.special) {
    delete b.special;
    return true;
  }
  if (busy(b) || due(b) || b.pending != null) return false;
  if (!state.challenge) acceptFestival(false);
  const run = state.challenge;
  if (state.time >= run.end) return false;
  releaseSpare(b);
  b.special = run.end;
  if (state.time >= run.start) specialDeparture(b, run);
  return true;
}
function festivalClock() {
  if (!state.challenge && state.time >= state.nextFest) acceptFestival(false);
  const run = state.challenge;
  if (run && state.time >= run.end) nextFestival();
  else if (run && state.time >= run.start) {
    for (const b of buses)
      if (b.special === run.end && b.r === -1) specialDeparture(b, run);
  }
  for (const b of buses) {
    if (b.r === -1) {
      if (b.special <= state.time) delete b.special;
      continue;
    }
    if (!(routes[b.r].special <= state.time)) continue;
    if (b.load.length || busy(b)) b.pending = -1;
    else dispatch(b, -1);
  }
}
function retireSpecials() {
  for (let r = routes.length - 1; r >= 0; r--) {
    const line = routes[r];
    if (!(line.special <= state.time) || buses.some((b) => b.r === r)) continue;
    for (const key of [
      "revenue",
      "cost",
      "sales",
      "refunds",
      "penalties",
      "upkeep",
      "tolls",
      "terrain",
      "savings",
      "servicing",
      "breakdownCost",
      "accidentCost",
      "recovery",
      "disruptionCost",
      "chargingCost",
      "spareCost",
      "weatherLoss",
    ])
      state.festivalLedger[key] =
        (state.festivalLedger[key] || 0) + (line[key] || 0);
    state.festivalLedger.serviceBook = serviceResults([
      state.festivalLedger,
      line,
    ]);
    deleteRoute(r);
  }
}
// Extra riders at the regional hub and at each other connected stop per 15 minutes.
export function festivalWave(kind, elapsed) {
  if (kind === "craft") return elapsed % 90 < 15 ? [14, 4] : [0, 0];
  if (kind === "farm") return elapsed < 120 ? [12, 4] : [2, 1];
  if (kind === "sport")
    return elapsed < 60 || (elapsed >= 180 && elapsed < 240) ? [12, 4] : [2, 1];
  return [7, 2];
}
function festivalDemand() {
  const run = state.challenge;
  if (!run || state.time < run.start || state.time >= run.end) return;
  const [hub, local] = festivalWave(run.kind, state.time - run.start);
  for (const [i, town] of towns.entries()) {
    if (!paths[i].has(run.dest)) continue;
    const extra = i === 0 ? hub : local;
    for (let j = 0; j < extra && town.q.length < capacity(i); j++) {
      town.demand++;
      town.q.push({
        origin: i,
        dest: run.dest,
        since: state.time,
        budget: Math.random() * 100,
      });
    }
  }
}
function festivalArrival(dest) {
  const run = state.challenge;
  if (
    !run ||
    dest !== run.dest ||
    run.won ||
    state.time < run.start ||
    state.time >= run.end
  )
    return;
  if (++run.count === run.goal) {
    run.won = true;
    state.cash += run.reward;
    state.bonuses += run.reward;
  }
}
function demand() {
  towns.forEach((t, id) => {
    let c = cities[id],
      options = [...new Set([...paths[id].keys(), ...throughDestinations[id]])];
    if (!options.length) {
      t.q = t.q.filter((p) => state.time - p.since < (p.prepaid ? 1440 : 720));
      return;
    }
    // More trips go to nearby destinations and compatible workplaces or homes.
    const weights = options.map(
      (dest) =>
        (attraction(dest) * (sourceType(dest) === c.type ? 2 : 1)) /
        (30 + dist(id, dest)),
    );
    const total = weights.reduce((n, v) => n + v, 0);
    const destination = () => {
      let roll = Math.random() * total;
      return (
        options.find((_, i) => (roll -= weights[i]) <= 0) ?? options.at(-1)
      );
    };
    let volume =
      demandFactor(c) *
      c.size *
      (0.55 + t.dev / 60) *
      (c.type === "T" ? 1.2 : 1);
    for (let i = 0; i < Math.floor(volume + Math.random()); i++) {
      t.demand++;
      if (t.q.length >= capacity(id)) siteSample(t).overflow++;
      else
        t.q.push({
          dest: destination(),
          origin: id,
          budget: Math.random() * 100,
          since: state.time,
        });
    }
    t.q = t.q.filter((p) => state.time - p.since < (p.prepaid ? 1440 : 720));
  });
}
const pick = (items) => items[Math.floor(Math.random() * items.length)];
function disruptions() {
  for (const t of towns)
    if (t.outage && t.outage.until <= state.time) {
      t.restoredAt = t.outage.until;
      delete t.outage;
    }
  for (const t of towns)
    if (t.closed && t.closed.until <= state.time) {
      recall(t.closed.crew, t.closed.until);
      delete t.closed;
    }
  for (const r of routes)
    if (r.weather && r.weather.until <= state.time) {
      recall(r.weather.crew, r.weather.until);
      delete r.weather;
    }
  if (state.time < state.nextEvent) return;
  const active = routes.filter((r, i) => buses.some((b) => b.r === i));
  if (!active.length) return;
  state.nextEvent = state.time + 240 + Math.floor(Math.random() * 240);
  if (buses.some((b) => isElectric(b.m)) && Math.random() < 0.2) {
    const site = pick(
      towns.filter(
        (t, i) => (i === 0 || t.assets?.charger) && !t.closed && !t.outage,
      ),
    );
    if (site) {
      site.outage = { until: state.time + 45 + Math.floor(Math.random() * 76) };
      return;
    }
  }
  const line = pick(active);
  if (Math.random() < 0.45) {
    // Leave the home depot accessible even on a two-stop route.
    const id = pick(line.stops.filter((i) => i !== 0));
    towns[id].closed = {
      reason: pick([
        "Local roadworks",
        "Station flooding",
        "Street procession",
      ]),
      until: state.time + 45 + Math.floor(Math.random() * 76),
    };
  } else {
    const [reason, speed] = pick([
      ["Heavy rain", 0.7],
      ["Dense fog", 0.55],
      ["Thunderstorm", 0],
    ]);
    line.weather = {
      ...(speed === 0
        ? { block: Math.floor(Math.random() * (line.stops.length - 1)) }
        : {}),
      reason,
      speed,
      until: state.time + 60 + Math.floor(Math.random() * 121),
    };
  }
  responders();
}
// The hold is saved with the bus, so reloading or ticking never repeats a charge.
function strand(b, event, town) {
  delete b.fillUntil;
  if (b.stuck) return;
  const line = routes[b.r];
  b.stuck = {
    until: event.until,
    town,
    started: state.time,
    arrival: event.crew?.arrival ?? state.time,
    fares: onboardFares(b),
    protection: protection(line),
    loss: 0,
    waiting: !!event.crew,
  };
  settleHold(b);
}
function usableRide(id, p) {
  const path = paths[id].get(p.dest);
  return !towns[id].closed &&
    path &&
    !path.some((step) => towns[step.to].closed)
    ? path[0]
    : undefined;
}
export function tick(minutes) {
  if (state.bankrupt || !(minutes > 0)) return;
  // Keep daily debits and overdraft deadlines in chronological order.
  if (!Number.isFinite(minutes)) return;
  let midnight = 1440 - (state.time % 1440);
  while (minutes > midnight + 1e-8) {
    tick(midnight);
    if (state.bankrupt) return;
    minutes -= midnight;
    midnight = 1440 - (state.time % 1440);
  }
  const first = debtStatus()[0];
  if (first && first.left <= minutes) {
    state.time += first.left;
    state.bankrupt = { ...first, left: 0, time: state.time };
    return;
  }
  let old = state.time;

  responders(); // Includes calls from saves made before response vehicles.
  state.time += minutes;
  festivalClock();
  if (state.returning.length)
    state.returning = state.returning.filter((c) => c.homeAt > state.time);
  disruptions();

  for (const b of buses) {
    settleHold(b);
    if (
      b.stuck &&
      !(b.stuck.town == null
        ? routes[b.r]?.weather?.speed === 0
        : towns[b.stuck.town].closed)
    ) {
      const held = b.stuck.town == null;
      delete b.stuck;
      if (held && b.r >= 0 && !b.t && !b.delay) board(b, position(b)[0]);
    }
    if (b.r < 0 || b.work || b.stuck) continue;
    const [a] = position(b);
    if (!b.rescue && !b.t && !b.passing && towns[a].closed)
      strand(b, towns[a].closed, a);
    // Cancel a pickup if the destination shuts before arrival. A coach on
    // the road reverses along the same track, preserving its exact position.
    if (
      b.duty === "pickup" &&
      towns[b.target].closed &&
      !b.stuck &&
      !b.retreat
    ) {
      b.duty = "position";
      b.target = b.base;
      if (b.t > 0) {
        b.at += b.dir;
        b.dir *= -1;
        b.t = 1 - b.t;
      } else if (b.reserveRoute == null || a === b.base) parkSpare(b, a);
      else b.dir = Math.sign(routes[b.r].stops.indexOf(b.base) - b.at);
    }
  }
  if (Math.floor(old / 1440) !== Math.floor(state.time / 1440)) {
    state.sold = [];
  }
  for (const b of buses) autoService(b);
  if (
    buses.some(
      (b) =>
        b.reserveRoute != null &&
        ((b.r === -1 && busy(b)) ||
          ((b.r === -1 || b.duty) && towns[b.base]?.closed)),
    )
  )
    positionSpares();
  coverRoutes();
  if (Math.floor(old / 15) !== Math.floor(state.time / 15)) {
    festivalDemand();
    demand();
    reviewOperations();
  } else if (Math.floor(old / 5) !== Math.floor(state.time / 5))
    routes.forEach((_, r) => peakService(r));
  buses.forEach((b) => {
    let running = progressWork(b, minutes);
    if (b.r === -1) return;
    let line = routes[b.r];
    if (offDuty(b) && !b.work && !b.stuck) {
      parkOvernight(b, position(b)[0]);
      return;
    }
    const wages = (crewHourly * minutes) / 60;
    state.cash -= wages;
    b.net -= wages;
    const payer = operator(b);
    payer.cost = (payer.cost ?? 0) + wages;
    const ledger = bookFor(b);
    if (ledger) ledger.running += wages;
    if (!running || b.stuck || b.work) return;
    if (b.rescue && line.weather?.speed === 0) return;
    if (b.rescue) {
      running = meetCoach(b, running);
      if (!running) return;
    }
    const [origin] = position(b);
    if (!b.t && !b.passing && towns[origin].closed)
      return strand(b, towns[origin].closed, origin);
    if (roadHold(b, line)) return;
    if (b.fillUntil != null) {
      const wait = b.fillUntil - old;
      if (state.time < b.fillUntil && canWait(b, line)) return;
      delete b.fillUntil;
      if (!b.t && b.pending == null && !b.booked) board(b, origin);
      if (wait <= minutes) running -= Math.max(0, wait);
      if (running <= 0) return;
    }
    if (b.overnight && !b.t) board(b, origin);
    if (b.delay > 0) {
      running -= b.delay;
      b.delay = Math.max(0, b.delay - minutes);
      if (b.delay) return;
      b.holding = false;
      board(b, position(b)[0]);
    }
    while (running > 0) {
      if (roadHold(b, line)) break;
      const [a, z] = position(b),
        model = models[b.m],
        service = services[emptyRun(b) ? 0 : b.s],
        rev = b.dir < 0;
      const from = rev ? z : a,
        to = rev ? a : z;
      const profile = road(from, to);
      let travelTime =
        (60 * profile.timed) /
        (model[2] * service[2] * (line.weather?.speed || 1));
      if (!b.t && line.manager?.enabled && !emptyRun(b) && !b.relief)
        b.lastFill = b.load.length / model[1];
      if (b.rolling) travelTime -= Math.min(2, travelTime * 0.1);
      const prev = b.t;
      if (isElectric(b.m)) {
        const fast =
          prev === 0 &&
          !towns[a].closed &&
          !towns[a].outage &&
          (a === 0 || towns[a].assets?.charger);
        if (
          b.range < 1e-6 ||
          (fast &&
            b.range < electricRange - 1e-6 &&
            (b.range < electricRange * 0.5 || b.range < profile.km))
        ) {
          // Keep an empty bus in place until a charging van can actually depart.
          if (
            !fast &&
            !towns.some(
              (t, i) => !t.closed && !t.outage && (!i || t.assets?.charger),
            )
          ) {
            b.powerWait = true;
            break;
          }
          delete b.powerWait;
          chargeBattery(b, fast);
          break;
        }
      }
      // Hold outside a closed terminal. Intermediate closures are pass-through.
      const blocked =
        towns[z].closed &&
        (b.entry ||
          turnAt(b, b.at + b.dir) ||
          line.stops[b.at + 2 * b.dir] === undefined);
      const limit = blocked ? Math.max(prev, 0.98) : 1;
      b.t = Math.min(
        limit,
        prev + running / travelTime,
        isElectric(b.m) ? prev + b.range / profile.km : 1,
      );
      running -= (b.t - prev) * travelTime;
      const fraction = b.t - prev;
      let toll = 0;
      for (const p of leg(region, from, to).phases) {
        const crossing = rev ? 1 - p.mid : p.mid;
        if (prev < crossing && b.t >= crossing) toll += roadRates[p.kind][2];
      }
      const unit = model[4] + service[3];
      const base = unit * profile.weighted * fraction;
      const discounted = base * savings(a, b.m);
      const sample = siteSample(towns[a]);
      sample.running += discounted;
      if (isElectric(b.m)) sample.electric += discounted;
      const cost = discounted + toll;
      line.tolls = (line.tolls || 0) + toll;
      line.terrain = (line.terrain || 0) + base - unit * profile.km * fraction;
      line.savings = (line.savings || 0) + base - discounted;
      if (emptyRun(b)) {
        line.positionCost = (line.positionCost || 0) + cost;
        line.positionKm = (line.positionKm || 0) + profile.km * fraction;
        b.positionCost = (b.positionCost || 0) + cost;
        b.positionKm = (b.positionKm || 0) + profile.km * fraction;
      }
      if (b.duty === "extra" && line.manager?.enabled) {
        state.cash += spendPetty(line, cost);
      }
      operator(b).cost += cost;
      if (ledger) {
        const d = Number(b.run.target === b.run.home),
          km = profile.km * fraction;
        ledger.seatKm[d] += km * model[1];
        ledger.passengerKm[d] += km * b.load.length;
        ledger.running += cost;
      }
      state.cash -= cost;
      b.net -= cost;
      wear(b, profile.km * fraction);
      autoService(b);
      if (b.t > 0) delete b.passing;
      if (blocked && b.t >= limit) {
        strand(b, towns[z].closed, z);
        break;
      }
      if (b.t < 1 - 1e-10) break;
      delete b.rolling;
      b.t = 0;
      if (b.entry) {
        b.entry.shift();
        if (b.entry.length) {
          b.dir = b.entry[0].dir;
          continue;
        }
        arriveSpare(b, line, z);
        break;
      }
      b.at += b.dir;
      if (b.retreat) {
        b.dir = b.retreat;
        delete b.retreat;
      }
      if (line.stops[b.at + b.dir] === undefined || !inRun(b, b.at + b.dir))
        b.dir *= -1;
      let town = towns[z];
      // Keep through riders and missed drop-offs on board until the next
      // open visit. No pickups, transfers, visits or growth at a closed stop.
      if (town.closed) {
        b.passing = true;
        if (b.work) break;
        continue;
      }
      if (emptyRun(b)) {
        if (b.reserveRoute == null || z === b.target) arriveSpare(b, line, z);
        else b.dir = Math.sign(line.stops.indexOf(b.target) - b.at);
        if (b.r < 0 || b.work) break;
        continue;
      }
      if (!offDuty(b) && skipStop(b, line, z)) {
        b.rolling = true;
        continue;
      }
      if (
        b.run &&
        b.run.target !== b.run.home &&
        !turnAt(b, b.at) &&
        !b.run.calls.includes(z)
      )
        b.run.calls.push(z);
      town.visits++;
      const arriving = b.load.length;
      b.load = b.load.filter((p) => {
        if (p.to !== z) return true;
        if (p.dest === z) {
          festivalArrival(z);
          state.riders++;
          town.served++;
          if (qualifies(p.origin, z))
            town.qualified = (town.qualified ?? 0) + 1;
        } else
          town.q.push({
            dest: p.dest,
            origin: p.origin,
            budget: p.budget,
            since: state.time,
            transit: true,
          });
        return false;
      });
      recordStop(z, 0, arriving - b.load.length, 0);
      if (finishLeg(b, line, z)) break;
      line = routes[b.r];
      if (offDuty(b)) {
        parkOvernight(b, z);
        if (b.duty === "extra" && b.r >= 0) arriveSpare(b, line, z);
        break;
      }
      if (b.duty === "extra" && !b.load.length) {
        arriveSpare(b, line, z);
        if (b.r < 0 || b.work) break;
        continue;
      }
      if (b.work) break;
      if (b.booked && !b.load.length) {
        startService(b);
        break;
      }
      if ((b.pending == null || b.load.length) && roadHold(b, line)) break;
      if (b.pending == null) {
        if (
          !b.load.length &&
          !atJunction(b) &&
          (turnAt(b, b.at) || b.at === 0 || b.at === line.stops.length - 1)
        )
          spaceBus(b, z);
        if (!b.delay) boardAndWait(b, z);
      } else if (!b.load.length) {
        dispatch(b, b.pending);
        break;
      }
      if (b.delay || b.fillUntil) break;
    }
  });
  coverRoutes();
  retireSpecials();
  if (Math.floor(old / 360) !== Math.floor(state.time / 360)) {
    const growing = [];
    towns.forEach((t, i) => {
      if (t.locked) return;
      let wait =
        t.q.reduce((n, p) => n + state.time - p.since, 0) /
        Math.max(t.q.length, 1);
      t.previous = t.dev;
      const ratio = (t.qualified ?? 0) / growthGoal(i);
      const delta =
        ratio >= 1
          ? Math.min(2, ratio) +
            Math.min(0.5, t.visits / 10) +
            (t.assets?.terminal ? 0.5 : 0)
          : -0.5 * (1 - ratio);
      t.dev = Math.max(
        5,
        Math.min(100, t.dev + delta - Math.min(2, wait / 180)),
      );
      if (delta > Math.min(2, wait / 180)) growing.push(i);
      t.qualified = 0;
      t.served = t.visits = t.demand = 0;
    });
    expand(growing);
  }
  if (Math.floor(old / 1440) !== Math.floor(state.time / 1440)) closeDay();
  debtStatus();
}
