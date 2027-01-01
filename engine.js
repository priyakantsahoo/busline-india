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
  const t = towns[i];
  if (!available(i) || !Object.hasOwn(upgrades, key) || t.assets?.[key])
    return false;
  const price = upgrades[key][1];
  if (state.cash < price) return false;
  state.cash -= price;
  state.capital += price;
  (t.assets ??= {})[key] = true;
  return true;
}
export function toggleInterchange(i) {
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
  if (state.cash < fee && fee) return "Insufficient balance";
  state.cash -= fee;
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
  expansion: null,
  growthBackup: null,
  manager: { reserve: false, floor: 0, log: [] },
  challenge: null,
  nextFest: 540,
  lastFestival: null,
  festivalLedger: {},
  round: 0,
  bonuses: 0,
  capital: 0,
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
  // null records an explicit Manual only choice, including after a reload.
  if (b.schedule === undefined)
    b.schedule = { mode: "health", value: defaultHealth };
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
  !!(b.powerWait || b.work || b.booked || b.stuck || (b.special && b.r === -1));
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
export function listings() {
  const day = Math.floor(state.time / 1440);
  return models
    .map((model, m) => {
      const seed = (day * 29 + m * 17 + region.cities.length) % 53;
      const b = {
        m,
        km: 8500 + seed * 850,
        sinceService: 450 + ((seed * 371) % 3900),
        repairs: Math.floor(seed / 14),
        key: day * 10 + m,
      };
      return {
        ...b,
        price: Math.round((salePrice(b) + model[3] * 0.065) / 50) * 50,
      };
    })
    .filter((b) => !state.sold.includes(b.key));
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
export function setSchedule(b, mode, value) {
  if (!buses.includes(b)) return false;
  if (mode === "off") {
    b.schedule = null;
    return true;
  }
  if (
    !Number.isInteger(value) ||
    !(mode === "km"
      ? value >= 100 && value <= 10000
      : mode === "health" && value >= 5 && value <= 99)
  )
    return false;
  b.schedule = { mode, value };
  autoService(b);
  return true;
}
export function due(b) {
  const rule = b.schedule;
  if (!rule) return false;
  if (serviceDue(b)) return true;
  if (rule.mode === "km") return b.sinceService >= rule.value;
  // A tired vehicle may never regain the chosen threshold. Avoid booking
  // endless workshop visits by falling back to the standard interval.
  return (
    condition(b) <= rule.value &&
    b.sinceService > 0 &&
    (condition({ ...b, sinceService: 0 }) > rule.value || !b.services)
  );
}
function autoService(b) {
  if (b.schedule && !busy(b) && !b.relief && b.pending == null && due(b))
    bookService(b);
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
    if (!scheduled(b.s) || !readySpare(b) || b.base == null) continue;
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
    const parked = team.filter((b) => b.r === -1);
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

function chargeExpense(b, amount, category) {
  b[category] = (b[category] || 0) + amount;
  state.cash -= amount;
  b.net -= amount;
  const line = routes[b.r];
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
  const travel = 2 + (km * 60) / 90;
  return {
    kind,
    base,
    x,
    y,
    angle,
    ...path(base),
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
  state.cash -= event.fee;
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
  const { price, minutes, station } = serviceQuote(b);
  if (state.cash < price) return false;
  chargeExpense(b, price, "servicing");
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
  } else if (job.kind.endsWith("charge")) b.range = electricRange;
  if (
    b.r !== -1 &&
    b.t === 0 &&
    ["Roadside repair", "Accident repair"].includes(job.kind)
  ) {
    if (!b.load.length && b.booked) startService(b);
    else if (!b.load.length && b.pending != null) dispatch(b, b.pending);
    else if (b.pending == null) board(b, position(b)[0]);
    if (b.work) return 0;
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
function refundRiders(b, record, riders, wait, weather = false) {
  const line = routes[b.r],
    rate = fareLossRate(wait) * (1 - record.protection / 100);
  let loss = 0;
  for (const p of riders) {
    const paid = p.paid ?? 0,
      amount = paise(paid * rate);
    p.paid = paise(paid - amount);
    loss += amount;
  }
  loss = paise(loss);
  const category = weather ? "weatherLoss" : "refunds";
  line[category] = (line[category] || 0) + loss;
  line.revenue -= loss;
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
  }
  b.net -= loss + penalty;
  state.cash -= loss + penalty;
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
    (total, b) => total + (b.r === r && !b.relief ? salePrice(b) : 0),
    0,
  );
}
export function deleteRoute(r) {
  if (!routes[r] || (routes[r].special && buses.some((b) => b.r === r))) return;
  recall(routes[r].weather?.crew);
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
  const assigned = buses.filter((b) => b.r === r);
  if (line.weather?.speed === 0 || assigned.some(busy)) return false;
  for (const b of assigned) {
    const [a, z] = position(b),
      near = b.t < 0.5 ? a : z;
    const stop = stops
      .filter((i) => !towns[i].closed)
      .reduce((best, i) => (dist(i, near) < dist(best, near) ? i : best));
    for (const p of b.load)
      towns[stop].q.push({
        dest: p.dest,
        origin: p.origin,
        budget: p.budget,
        since: state.time,
        prepaid: true,
        paid: p.paid ?? 0,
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
    if (stops[b.at + b.dir] === undefined) b.dir *= -1;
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
    manager: routePolicy(),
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
let paths = [];
// Each leg is a single ride. Only designated stops can extend a journey.
export function connect() {
  const active = new Set(buses.filter((b) => !emptyRun(b)).map((b) => b.r));
  paths = cities.map(({ id }) => {
    let found = new Map(),
      queue = [{ id, path: [] }];
    while (queue.length) {
      let current = queue.shift();
      routes.forEach(({ stops }, r) => {
        if (!active.has(r) || !stops.includes(current.id)) return;
        for (let to of stops) {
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
      line.premium ??= 0;
      line.fareLog ??= { ...beginPeriod(line), start: save.time };
    }
    buses.push(...save.buses);
    towns.splice(0, towns.length, ...save.towns);
    Object.assign(state, {
      ...save,
      manager: {
        reserve: save.manager?.reserve ?? false,
        floor: save.manager?.floor ?? 0,
        log: save.manager?.log ?? [],
      },
      routes,
      buses,
      towns,
    });
    state.nextFest = save.nextFest ?? save.challenge?.start ?? state.time + 180;
    buses.forEach(initialiseBus);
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
// New vehicles start on the busiest directional leg.
function dispatch(b, r, preferred) {
  delete b.overnight;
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
  if (!b.delay) board(b, stops[b.at]);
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
    // Use the same full queue trigger as automatic purchases. A parked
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
// route manager's automatic buying budget. Always re-quote on confirmation.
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

// Today's market has at most nine listings. Check all affordable combinations
// so one expensive coach cannot crowd out a healthier full batch.
export function usedRequestQuote(route, limit, minHealth, budget = Infinity) {
  const { requests, requested, available } = requestQuote(route, 1);
  const valid =
    Number.isInteger(minHealth) &&
    minHealth >= 0 &&
    minHealth <= 100 &&
    (budget === Infinity || (Number.isSafeInteger(budget) && budget >= 0)) &&
    Number.isSafeInteger(limit) &&
    limit > 0;
  const room = valid ? Math.min(budget, Math.floor(available)) : 0;
  const offers = listings()
    .map((o) => ({ ...o, health: condition(o) }))
    .filter((o) => o.health >= minHealth)
    .sort((a, b) => b.health - a.health || a.price - b.price);
  const chosen = [];
  let best = [],
    score = 0,
    cost = 0;
  function choose(start, total, health) {
    if (
      chosen.length > best.length ||
      (chosen.length === best.length &&
        (health > score || (health === score && total < cost)))
    ) {
      best = chosen.slice();
      score = health;
      cost = total;
    }
    if (chosen.length >= Math.min(requested, limit)) return;
    for (let i = start; i < offers.length; i++) {
      const o = offers[i];
      if (total + o.price > room) continue;
      chosen.push(o);
      choose(i + 1, total + o.price, health + o.health);
      chosen.pop();
    }
  }
  if (valid) choose(0, 0, 0);
  return {
    requests,
    requested,
    room,
    valid,
    eligible: offers.length,
    offers: best,
    count: best.length,
    cost,
    selection: best.map((o) => o.key).join(","),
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
    model: b ? models[b.m][0] : "Station",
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
  setAutoPlay(routes.length - 1, true);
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
      let covered = 0;
      for (const o of active) {
        if (o.dir !== dir || !stopReason(line, at, dir, o)) continue;
        const approaching = o.at + dir === at && o.t >= 0.65;
        if (
          approaching ||
          (o.at === at && o.t === 0 && o.delay > 0 && o.delay <= 15)
        )
          covered += models[o.m][1] - o.load.length;
      }
      let revenue = 0,
        seats = models[b.m][1];
      for (const p of towns[id].q) {
        const leg = nextRide(id, p);
        if (leg?.r !== r) continue;
        const end = s.indexOf(leg.to);
        if ((end - at) * dir <= 0) continue;
        const km = rideDistance(s, at, end);
        if (!accepts(p, b, km, line.premium, id)) continue;
        if (covered > 0) {
          covered--;
          continue;
        }
        if (!p.prepaid) {
          const ticket = ticketPrice(km, line.premium, b.m, b.s);
          revenue +=
            ticket + incentive(b.m, ticket) + (towns[id].assets?.cafe ? 6 : 0);
        }
        if (!--seats) break;
      }
      if (!revenue) continue;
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
      if (score > 0 && (!best || score > best.score))
        best = { score, r, b, at, dir };
    }
  });
  return best;
}
// Purchase authority is a cumulative cap. Neither resale proceeds nor a new
// game day reset spending. Ordinary operating expenses remain independent.
function routePolicy(enabled = false) {
  return {
    enabled,
    service: true,
    skip: true,
    infra: false,
    autoCharge: false,
    source: "off",
    sell: false,
    budget: 0,
    spent: 0,
    proceeds: 0,
    charging: 0,
    built: 0,
    log: [],
    traffic: {},
    skips: 0,
  };
}
export function routeFunds(line) {
  const m = line.manager;
  return Math.max(
    0,
    Math.floor(
      (line.revenue || 0) +
        (line.sales || 0) -
        (line.cost || 0) +
        m.proceeds -
        m.spent -
        m.charging,
    ),
  );
}
export function purchaseRoom(line) {
  const m = line.manager;
  return Math.max(
    0,
    Math.min(
      routeFunds(line),
      m.budget - m.spent,
      Math.floor(state.cash - state.manager.floor),
    ),
  );
}
export function setTrading(r, source, sell, budget, floor) {
  const line = routes[r];
  if (
    !line?.manager ||
    line.special ||
    !["off", "both", "new", "used"].includes(source) ||
    typeof sell !== "boolean" ||
    ![budget, floor].every((v) => Number.isSafeInteger(v) && v >= 0)
  )
    return false;
  if (line.manager.source !== source) delete line.shortage;
  Object.assign(line.manager, { source, sell, budget });
  state.manager.floor = floor;
  return true;
}
function investRoute(line, r, active) {
  const m = line.manager;
  if (
    !m.infra ||
    !active.length ||
    state.time - (m.lastBuild ?? -Infinity) < 360
  )
    return;
  const room = purchaseRoom(line);
  if (room < 6500) return;
  let best;
  for (const id of line.stops) {
    const traffic = m.traffic[id] || 0,
      queue = waiting(r, id);
    const hasEV = active.some((b) => isElectric(b.m));
    const ratings = {
      terminal: queue >= 50 ? 6 + queue / 100 : 0,
      charger: hasEV && id !== 0 && traffic >= 30 ? 5 : 0,
      lounge: queue >= 20 ? 4 + queue / 100 : 0,
      depot:
        traffic >= 120 && !line.stops.some((i) => towns[i].assets?.depot)
          ? 3
          : 0,
      cafe: traffic >= 80 ? 2 : 0,
    };
    for (const [key, score] of Object.entries(ratings)) {
      const [name, price] = upgrades[key];
      if (
        score &&
        !towns[id].assets?.[key] &&
        price <= room &&
        (!best || score > best.score)
      )
        best = { id, key, name, price, score };
    }
  }
  if (best && invest(best.id, best.key)) {
    m.spent += best.price;
    m.built += best.price;
    m.lastBuild = state.time;
    note(
      null,
      line,
      best.name +
        " at " +
        cities[best.id].name +
        " · ₹" +
        best.price.toLocaleString("en-IN"),
    );
  }
}
// Estimate one outbound run using current queues. Reuse seats after drop-offs.
function serviceChoice(b, line) {
  const m = line.manager;
  if (
    !m?.enabled ||
    !m.service ||
    b.load.length ||
    b.relief ||
    state.time - (b.serviceChanged ?? -Infinity) < 60 ||
    (b.at !== 0 && b.at !== line.stops.length - 1)
  )
    return;
  const stops = b.dir === 1 ? line.stops : [...line.stops].reverse();
  const queues = stops.slice(0, -1).map((id, i) =>
    towns[id].q.flatMap((p) => {
      const end = stops.indexOf(nextRide(id, p)?.to);
      return end > i && !omitted(b, line, id) && !omitted(b, line, stops[end])
        ? [{ p, end, km: rideDistance(stops, i, end) }]
        : [];
    }),
  );
  if (queues.reduce((sum, q) => sum + q.length, 0) < 4) return;
  const scores = services.map((_, s) => {
    if (!scheduled(s)) return -Infinity;
    const bus = { ...b, s },
      trip = tripCost(stops, b.m, s),
      exits = stops.map(() => 0);
    let seats = models[b.m][1],
      revenue = 0;
    for (const [i, queue] of queues.entries()) {
      seats += exits[i];
      if (
        !queue.length ||
        (!exits[i] && !stopReason(line, b.at + b.dir * i, b.dir, bus))
      )
        continue;
      const id = stops[i];
      for (const { p, km, end } of queue) {
        if (!seats) break;
        if (!accepts(p, bus, km, line.premium, id)) continue;
        seats--;
        exits[end]++;
        if (!p.prepaid) {
          const fare = ticketPrice(km, line.premium, b.m, s);
          revenue +=
            fare + incentive(b.m, fare) + (towns[id].assets?.cafe ? 6 : 0);
        }
      }
    }
    const energy = isElectric(b.m) ? lengthOf(stops) * chargePerKm : 0;
    return ((revenue - trip.cost - energy) * 60) / Math.max(1, trip.minutes);
  });
  const best = scores.indexOf(Math.max(...scores));
  if (scores[best] > Math.max(0, scores[b.s] + 25)) {
    const old = b.s;
    b.s = best;
    b.serviceChanged = state.time;
    note(
      b,
      line,
      services[old][0] +
        " → " +
        services[best][0] +
        " at " +
        cities[stops[0]].name,
    );
  }
}
// Overrides belong to a single coach on its current assignment, in both directions.
export function requiredCall(line, at, b) {
  const id = line.stops[at],
    town = towns[id];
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
export function stopReason(line, at, dir, b) {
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
    if (p.prepaid || p.transit || state.time - p.since >= 60)
      return "Waiting rider";
    if (
      b.s === 1 &&
      accepts(p, b, rideDistance(line.stops, at, end), line.premium, id) &&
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
function purchaseOffers(line) {
  const m = line.manager,
    room = purchaseRoom(line);
  if (!room || m.source === "off") return [];
  const offers =
    m.source === "used"
      ? []
      : models.map((model, i) => ({ m: i, price: model[3], health: 100 }));
  if (m.source !== "new") {
    for (const offer of listings()) {
      const health = condition(offer);
      if (health >= 60) offers.push({ ...offer, health });
    }
  }
  return offers.filter((o) => o.price <= room);
}
function tradeFleet(line, r, changed) {
  const m = line.manager;
  if (
    !m?.enabled ||
    line.special ||
    line.weather?.speed === 0 ||
    line.stops.some((i) => towns[i].closed)
  )
    return;
  let best = null;
  const active = buses.filter(
    (b) =>
      b.r === r &&
      scheduled(b.s) &&
      !emptyRun(b) &&
      !busy(b) &&
      b.pending == null,
  );
  const seats = active.reduce((n, b) => n + models[b.m][1], 0);
  // Paused routes have no reachable destinations yet, so use the startup forecast.
  const paused = !buses.some((b) => b.r === r);
  const short = paused || (seats > 0 && waiting(r) >= seats);
  if (routeSpares(r).some((b) => b.duty === "pickup")) return;
  if (changed.has(r) || !short || m.source === "off") delete line.shortage;
  if (changed.has(r)) return;
  if (short && m.source !== "off") {
    line.shortage ??= state.time;
    const offers =
      state.time - line.shortage >= 30 &&
      state.time - (m.lastBuy ?? -Infinity) >= 90
        ? purchaseOffers(line)
        : [];
    for (const offer of offers) {
      const bid = opportunity(r, { m: offer.m, s: 0 }, active);
      if (!bid) continue;
      // Allow for wear and require projected recovery within 96 service hours.
      const value = (bid.score * offer.health) / 100 - offer.price / 96;
      if (value > 0 && (!best || value > best.value))
        best = { value, offer, bid, line };
    }
  }
  if (best) {
    const { offer, bid } = best;
    if (offer.price > purchaseRoom(line)) return;
    const used = offer.key != null;
    if (!(used ? buyUsed(offer.key) : buyIdle(offer.m, 0))) return;
    const b = buses.at(-1);
    m.spent += offer.price;
    m.lastBuy = state.time;
    delete line.shortage;
    delete line.quietSince;
    dispatch(b, bid.r, bid);
    b.extra = state.time;
    note(
      b,
      line,
      "Bought " +
        (used ? "used" : "new") +
        " · ₹" +
        offer.price.toLocaleString("en-IN") +
        " · est. +₹" +
        Math.round(bid.score) +
        "/h",
    );
    return;
  }
  if (!short || m.source === "off") investRoute(line, r, active);
  if (!m.sell || short || state.time - (m.lastSale ?? -Infinity) < 360) return;
  const candidate = buses
    .filter(
      (b) =>
        b.r === -1 &&
        !busy(b) &&
        !b.load.length &&
        !b.pinned &&
        b.terminal == null &&
        !b.relief &&
        !b.special &&
        b.pending == null &&
        b.lastRoute === r &&
        ageDays(b) >= 30 &&
        state.time - b.idleSince >= 2880 &&
        b.reserveRoute == null,
    )
    .sort((a, b) => condition(a) - condition(b) || ageDays(b) - ageDays(a))[0];
  if (!candidate) return;
  const price = salePrice(candidate);
  if (sellBus(candidate)) {
    m.lastSale = state.time;
    m.proceeds += price;
    note(
      candidate,
      line,
      "Sold · +₹" +
        price.toLocaleString("en-IN") +
        " · " +
        ageDays(candidate) +
        " days old",
    );
  }
}

function topUpIdle() {
  if (towns[0].outage) return;
  const candidates = pool(true).filter(
    (b) => isElectric(b.m) && b.range < electricRange * 0.3,
  );
  for (const b of candidates.sort((a, b) => a.range - b.range)) {
    const line = routes[b.lastRoute];
    if (!line?.manager?.enabled || !line.manager.autoCharge) continue;
    const price = Math.ceil(chargePerKm * (electricRange - b.range));
    if (routeFunds(line) < price) continue;
    if (state.cash - price < state.manager.floor) continue;
    if (chargeIdle(b)) {
      line.manager.charging += price;
      note(b, line, "Charging at hub · ₹" + price);
    }
  }
}
function manageNetwork() {
  topUpIdle();
  positionSpares();
  routes.forEach((_, r) => peakService(r));
  const options = [];
  const idle = pool();
  // Reuse quotes across identical vehicles.
  const groups = new Map();
  for (const b of idle) {
    const key = b.m + "-" + b.s;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(b);
  }
  for (const group of groups.values())
    group.sort((a, b) => (a.range || 0) - (b.range || 0));
  routes.forEach((line, r) => {
    if (
      !line.manager?.enabled ||
      line.special ||
      line.weather?.speed === 0 ||
      line.stops.some((i) => towns[i].closed)
    ) {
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
    const occupied = active.reduce((n, b) => n + b.load.length, 0) + waiting(r);
    const seats = active.reduce((n, b) => n + models[b.m][1], 0);
    if (active.length > 1 && occupied < seats * 0.25) {
      line.quietSince ??= state.time;
      if (
        state.time - line.quietSince >= 45 &&
        active.every((b) => !b.extra || state.time - b.extra >= 90)
      ) {
        const release = active
          .filter((b) => occupied <= (seats - models[b.m][1]) * 0.75)
          .sort(
            (a, b) =>
              a.load.length - b.load.length || models[b.m][4] - models[a.m][4],
          )[0];
        if (release && detach(release)) {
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
    if (routeSpares(r).some((b) => b.duty === "pickup")) return;
    for (const group of groups.values()) {
      const bid = opportunity(r, group.at(-1), active);
      if (bid?.score > 0) options.push({ ...bid, group });
    }
  });
  const changed = new Set();
  for (const bid of options.sort((a, b) => b.score - a.score)) {
    if (changed.has(bid.r) || !bid.group.length) continue;
    const bus = bid.group.pop();
    dispatch(bus, bid.r, bid);
    bus.extra = state.time;
    const line = routes[bid.r];
    delete line.quietSince;
    note(bus, line, "Dispatched · est. +₹" + Math.round(bid.score) + "/h");
    changed.add(bid.r);
  }
  routes.forEach((line, r) => tradeFleet(line, r, changed));
}
export function setAutoPlay(r, enabled) {
  const line = routes[r];
  if (!line?.manager || line.special) return;
  line.manager.enabled = enabled;
  positionSpares();
  delete line.quietSince;
  delete line.shortage;
}
export function autoFleet() {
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
  const cost = models[b.m][3] * qty;
  if (cost > state.cash) return false;
  state.cash -= cost;
  for (let i = 0; i < qty; i++) addBus(b.r, b.m, b.s);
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
    const leg = usableRide(id, p);
    const end = s.indexOf(leg?.to);
    if (end >= 0 && (omitted(b, line, id) || omitted(b, line, leg.to)))
      return true;
    // A second line serving the same drop-off can also pick up a waiting rider.
    if (
      !leg ||
      end < 0 ||
      crossesBlock(line, b.at, end) ||
      (end - b.at) * b.dir <= 0 ||
      b.load.length >= models[b.m][1]
    )
      return true;
    const km = rideDistance(s, b.at, end);
    if (!accepts(p, b, km)) {
      line.fareLog.declines++;
      return true;
    }
    const paid = p.prepaid
      ? (p.paid ?? 0)
      : ticketPrice(km, line.premium, b.m, b.s);
    const bonus = p.prepaid ? 0 : incentive(b.m, paid);
    if (!p.prepaid) {
      fares += paid + bonus;
      if (bonus) line.evBonus = paise((line.evBonus || 0) + bonus);
      if (town.assets?.cafe) {
        town.sales = (town.sales || 0) + 6;
        line.sales = (line.sales || 0) + 6;
        b.net += 6;
        state.cash += 6;
      }
      if (line.manager)
        line.manager.traffic[id] = (line.manager.traffic[id] || 0) + 1;
      line.fareLog.boards++;
      line.fareLog.wait += Math.max(0, state.time - p.since);
    }
    b.load.push({
      ...p,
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
  line.revenue = (line.revenue ?? 0) + fares;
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
  const gap = Math.min(30, headway(b.r));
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
      options = [...paths[id].keys()];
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
      if (t.q.length < capacity(id))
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
  if (!(minutes > 0)) return;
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
    autoFleet();
  } else if (Math.floor(old / 5) !== Math.floor(state.time / 5))
    routes.forEach((_, r) => peakService(r));
  buses.forEach((b) => {
    let running = progressWork(b, minutes);
    if (b.r === -1) return;
    const line = routes[b.r];
    if (offDuty(b) && !b.work && !b.stuck) {
      parkOvernight(b, position(b)[0]);
      return;
    }
    const wages = (crewHourly * minutes) / 60;
    state.cash -= wages;
    b.net -= wages;
    line.cost = (line.cost ?? 0) + wages;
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
        (b.entry || line.stops[b.at + 2 * b.dir] === undefined);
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
      line.cost += cost;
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
      if (line.stops[b.at + b.dir] === undefined) b.dir *= -1;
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
        if (!b.load.length && (b.at === 0 || b.at === line.stops.length - 1))
          spaceBus(b, z);
        if (!b.delay) board(b, z);
      } else if (!b.load.length) {
        dispatch(b, b.pending);
        break;
      }
      if (b.delay) break;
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
}
