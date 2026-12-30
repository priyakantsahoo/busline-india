import { leg } from "./terrain.js";
import { regions } from "./regions.js";
export let region = regions[0];
export const cities = [...region.cities];
export const models = [
  ["City Mini", 24, 58, 18000, 13],
  ["Standard Coach", 42, 68, 32000, 21],
  ["AC Cruiser", 36, 82, 48000, 25],
  ["Double Decker", 66, 62, 64000, 34],
  ["Electric Coach", 40, 74, 56000, 16],
];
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
export const vehicleRates = [1.25, 1.65, 2.1, 1.9, 1.8];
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
        [0, 0, 12, 6, 8][model] -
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
    active = buses.filter((b) => b.r === r && b.pending == null && !busy(b));
  const counts = { total: 0, current: 0, preview: 0 };
  line.stops.forEach((id, start) => {
    for (const p of towns[id].q) {
      const leg = nextRide(id, p);
      if (leg?.r !== r || p.prepaid) continue;
      const km = rideDistance(line.stops, start, line.stops.indexOf(leg.to));
      counts.total++;
      if (active.some((b) => accepts(p, b, km, undefined, id)))
        counts.current++;
      if (active.some((b) => accepts(p, b, km, proposed, id))) counts.preview++;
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
      count * (ticket + (stops && towns[stops[0]].assets?.cafe ? 6 : 0)) -
      (stops
        ? tripCost(stops, b.m, b.s).cost
        : km * (unit + extra + crewHourly / (speed * factor)));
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
    "240 waiting spaces instead of 150. Successful growth reviews add 0.5 more development.",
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
    "Save 12% on vehicle running costs for legs leaving here.",
  ],
  charger: [
    "Charging station",
    14000,
    "Electric coaches save another 30% on running costs leaving here.",
  ],
};
export const interchangeFee = (i) => (i ? 3000 + 1000 * cities[i].size : 0);
export function invest(i, key) {
  const t = towns[i];
  if (!t || !Object.hasOwn(upgrades, key) || t.assets?.[key]) return false;
  const price = upgrades[key][1];
  if (state.cash < price) return false;
  state.cash -= price;
  state.capital += price;
  (t.assets ??= {})[key] = true;
  return true;
}
export function toggleInterchange(i) {
  const t = towns[i];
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
  return (assets?.depot ? 0.88 : 1) * (m === 4 && assets?.charger ? 0.7 : 1);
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
  challenge: null,
  round: 0,
  bonuses: 0,
  capital: 0,
  idleCost: 0,
  sold: [],
  cash: 125000,
  riders: 0,
  time: 360,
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
export function resetGame() {
  stopActivity.clear();
  const fresh = freshGame();
  routes.length = buses.length = 0;
  towns.splice(0, towns.length, ...fresh.towns);
  Object.assign(state, { ...fresh, towns, routes, buses });
  connect();
}
export function nextColor() {
  return (
    colors.find((color) => !routes.some((r) => r.color === color)) ??
    colors[routes.length % colors.length]
  );
}
// A vehicle's lifetime distance survives transfers, servicing and resale.
export const serviceInterval = 2500;
export const electricRange = 360;
function initialiseBus(b) {
  b.km ??= 0;
  b.sinceService ??= 0;
  b.acquired ??= state.time;
  b.priorDays ??= b.used ? Math.ceil(b.km / 500) : 0;
  b.services ??= 0;
  b.repairs ??= 0;
  if (b.m === 4) b.range ??= electricRange;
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
      100 - Math.min(40, b.km / 2500 + ageDays(b) / 15) - b.sinceService / 65,
    ),
  );
}
// Independent checks at 25 km milestones, never per animation frame.
export function failureRisk(b) {
  if (b.km < 500) return 0;
  const overdue =
    Math.max(0, b.sinceService - serviceInterval) / serviceInterval;
  return Math.min(
    0.95,
    Math.min(0.09, b.km / 800000 + ageDays(b) / 8000) +
      0.01 * Math.min(1, b.sinceService / serviceInterval) +
      0.13 * overdue ** 2,
  );
}
export const busy = (b) => !!(b.work || b.booked);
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
  if (index < 0 || busy(b) || b.r !== -1 || b.load.length) return false;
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
  const { m, km, sinceService, repairs, price } = offer;
  state.cash -= price;
  state.sold.push(key);
  deploy(-1, m, 0);
  Object.assign(buses.at(-1), {
    km,
    sinceService,
    repairs,
    priorDays: Math.ceil(km / 500),
    used: true,
  });
  return true;
}
export function serviceQuote(b) {
  const depot =
    b.r === -1
      ? towns[0].assets?.depot
      : routes[b.r].stops.some((i) => towns[i].assets?.depot);
  return {
    price: Math.round(
      (models[b.m][3] * 0.025 + (100 - condition(b)) * 15) * (depot ? 0.75 : 1),
    ),
    minutes: depot ? 45 : 90,
  };
}
function chargeExpense(b, amount) {
  state.cash -= amount;
  b.net -= amount;
  const line = routes[b.r];
  if (line) {
    line.cost = (line.cost || 0) + amount;
    line.upkeep = (line.upkeep || 0) + amount;
  } else state.idleCost += amount;
}
function pauseBus(b, kind, minutes) {
  b.work = { kind, left: minutes, minutes };
}
function startService(b) {
  pauseBus(b, "Workshop", b.booked);
  delete b.booked;
  b.delay = 0;
  b.holding = false;
}
export function bookService(b) {
  if (!buses.includes(b) || busy(b) || b.pending != null) return false;
  const { price, minutes } = serviceQuote(b);
  if (state.cash < price) return false;
  chargeExpense(b, price);
  b.booked = minutes;
  if (b.r === -1 || (!b.load.length && b.t === 0)) startService(b);
  return true;
}
function chargeBattery(b, fast) {
  const kind = fast ? "Fast charge" : "Mobile charge";
  if (!fast) chargeExpense(b, 650);
  pauseBus(
    b,
    kind,
    Math.ceil((1 - b.range / electricRange) * (fast ? 40 : 100)),
  );
}
export function chargeIdle(b) {
  if (
    !buses.includes(b) ||
    b.m !== 4 ||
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
  const spent = Math.min(minutes, job.left);
  job.left -= spent;
  if (job.kind.endsWith("charge"))
    b.range += ((electricRange - b.range) * spent) / (job.left + spent);
  if (job.left > 0) return 0;
  delete b.work;
  if (job.kind === "Workshop") {
    b.sinceService = 0;
    b.services++;
  } else if (job.kind.endsWith("charge")) b.range = electricRange;
  if (b.r !== -1 && b.t === 0 && job.kind === "Roadside repair") {
    if (!b.load.length && b.booked) startService(b);
    else if (!b.load.length && b.pending != null) dispatch(b, b.pending);
    else if (b.pending == null) board(b, position(b)[0]);
    if (b.work) return 0;
  }
  if (job.kind === "Workshop" && b.r !== -1) board(b, position(b)[0]);
  return minutes - spent;
}
function wear(b, km) {
  const prev = b.km;
  b.km += km;
  b.sinceService += km;
  if (b.m === 4) b.range = Math.max(0, b.range - km);
  if (Math.floor(prev / 25) === Math.floor(b.km / 25)) return;
  if (Math.random() < 1 - (1 - failureRisk(b)) ** 0.25) {
    b.repairs++;
    // Refund only the current ride, at the ticket price actually collected.
    // Clear each fare so a second breakdown cannot refund it again.
    const line = routes[b.r],
      refund = onboardFares(b),
      penalty = refund / 5;
    for (const passenger of b.load) passenger.paid = 0;
    line.revenue -= refund;
    line.refunds = (line.refunds || 0) + refund;
    line.penalties = (line.penalties || 0) + penalty;
    line.cost += penalty;
    b.net -= refund + penalty;
    state.cash -= refund + penalty;
    const repair = Math.round(models[b.m][3] * 0.045 + 700);
    b.incident = { refund, penalty, repair, riders: b.load.length };
    chargeExpense(b, repair);
    pauseBus(b, "Roadside repair", 75);
  }
}
export function refund(r) {
  return buses.reduce((total, b) => total + (b.r === r ? salePrice(b) : 0), 0);
}
export function deleteRoute(r) {
  if (!routes[r]) return;
  state.cash += refund(r);
  for (let i = buses.length - 1; i >= 0; i--) {
    const b = buses[i];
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
      buses.splice(i, 1);
      continue;
    }
    if (b.r > r) b.r--;
    if (b.pending === r) delete b.pending;
    else if (b.pending > r) b.pending--;
  }
  routes.splice(r, 1);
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
    stops.some((i) => !cities[i])
  )
    return false;
  if (stops.join() === line.stops.join()) return true;
  const assigned = buses.filter((b) => b.r === r);
  if (assigned.some(busy)) return false;
  for (const b of assigned) {
    const [a, z] = position(b),
      near = b.t < 0.5 ? a : z;
    const stop = stops.reduce((best, i) =>
      dist(i, near) < dist(best, near) ? i : best,
    );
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
    b.at = stops.indexOf(stop);
    if (stops[b.at + b.dir] === undefined) b.dir *= -1;
    b.delay = b.t = 0;
  }
  line.stops = [...stops];
  line.departures = {};
  connect();
  pruneTrips();
  for (const b of assigned) {
    if (b.pending != null) dispatch(b, b.pending);
    else board(b, stops[b.at]);
  }
  return true;
}
export function deploy(r, m, s, at = 0) {
  buses.push(initialiseBus({ r, m, s, at, dir: 1, t: 0, load: [], net: 0 }));
}
export function create(stops, name, m, s, idle, premium = 0) {
  let r = routes.length;
  routes.push({
    stops,
    name,
    color: nextColor(),
    revenue: 0,
    cost: 0,
    premium,
  });
  routes[r].fareLog = beginPeriod(routes[r]);
  if (idle) {
    dispatch(idle, r);
    return;
  }
  deploy(r, m, s);
  connect();
  board(buses.at(-1), stops[0]);
}
let paths = [];
// Each leg is a single ride. Only designated stops can extend a journey.
export function connect() {
  const active = new Set(buses.map((b) => b.r));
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
  resetGame();
  if (mode === "resume") {
    routes.push(...save.routes);
    for (const line of routes) {
      line.premium ??= 0;
      line.fareLog ??= { ...beginPeriod(line), start: save.time };
    }
    buses.push(...save.buses);
    towns.splice(0, towns.length, ...save.towns);
    Object.assign(state, { ...save, routes, buses, towns });
    buses.forEach(initialiseBus);
    connect();
    return;
  }
}
export function position(b) {
  let s = routes[b.r].stops;
  return [s[b.at], s[b.at + b.dir]];
}
export function nextRide(id, p) {
  return paths[id].get(p.dest)?.[0];
}
export function waiting(r, id) {
  if (id === undefined)
    return routes[r].stops.reduce((sum, i) => sum + waiting(r, i), 0);
  return towns[id].q.filter((p) => nextRide(id, p)?.r === r).length;
}
// New vehicles start on the busiest directional leg.
function dispatch(b, r) {
  delete b.pending;
  delete b.extra;
  delete b.holding;
  Object.assign(b, { r, at: 0, t: 0, dir: 1, delay: 0 });
  connect();
  if (r === -1) return;
  const stops = routes[r].stops;
  let best = -1,
    crowd = Infinity;
  stops.forEach((id, at) => {
    for (const dir of [1, -1]) {
      if (stops[at + dir] === undefined) continue;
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
  // Keep matching coaches from departing in lockstep.
  for (const other of buses) {
    if (
      other !== b &&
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
export function autoFleet() {
  routes.forEach((line, r) => {
    if (!line.auto) return;
    const fleet = buses.filter(
      (b) => b.r === r && b.pending == null && !busy(b),
    );
    if (!fleet.length) return;
    const seats = fleet.reduce((n, b) => n + models[b.m][1], 0);
    const idle = buses.find((b) => b.r === -1 && !busy(b));
    const spare = fleet.find((b) => b.extra && state.time - b.extra >= 90);
    if (idle && waiting(r) > seats) {
      dispatch(idle, r);
      idle.extra = state.time;
    } else if (spare && fleet.length > 1 && waiting(r) < seats * 0.15)
      detach(spare);
  });
}
export function detach(b) {
  if (busy(b) || b.r === -1 || b.pending != null) return false;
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
  if (busy(b)) return false;
  if (b.r === -1) return true;
  return (
    b.pending == null &&
    buses.some(
      (other) => other !== b && other.r === b.r && other.pending == null,
    )
  );
}
export function moveBus(b, r) {
  if (!routes[r] || b.r === r || !canMove(b)) return false;
  if (b.load.length) b.pending = r;
  else dispatch(b, r);
  return true;
}
function board(b, id) {
  if (busy(b)) return;
  const town = towns[id],
    line = routes[b.r],
    s = line.stops;
  const previousLoad = b.load.length;
  let fares = 0;
  town.q = town.q.filter((p) => {
    const leg = paths[id].get(p.dest)?.[0];
    const end = s.indexOf(leg?.to);
    // A second line serving the same drop-off can also pick up a waiting rider.
    if (
      !leg ||
      end < 0 ||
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
    if (!p.prepaid) {
      fares += paid;
      if (town.assets?.cafe) {
        town.sales = (town.sales || 0) + 6;
        line.sales = (line.sales || 0) + 6;
        b.net += 6;
        state.cash += 6;
      }
      line.fareLog.boards++;
      line.fareLog.wait += Math.max(0, state.time - p.since);
    }
    b.load.push({ ...p, paid, origin: p.origin ?? id, to: leg.to });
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
    active = buses.filter((b) => b.r === r && b.pending == null && !busy(b));
  const speed = active.reduce(
    (v, b) => v + models[b.m][2] * services[b.s][2],
    0,
  );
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
  ],
  north: [
    ["Holi", "Mathura"],
    ["Taj Mahotsav", "Agra"],
    ["Diwali", "Ayodhya"],
  ],
  west: [
    ["Ganesh Chaturthi", "Pune"],
    ["Navratri", "Vadodara"],
    ["Kite Festival", "Ahmedabad"],
  ],
  south: [
    ["Dasara", "Mysuru"],
    ["Pongal", "Chennai"],
    ["Thrissur Pooram", "Thrissur"],
  ],
  central: [
    ["Orange harvest fair", "Amravati"],
    ["Tribal dance festival", "Raipur"],
    ["Simhastha", "Ujjain"],
  ],
  northeast: [
    ["Cherry Blossom Festival", "Shillong"],
    ["Bihu", "Jorhat"],
    ["Hornbill Festival", "Kohima"],
  ],
};
export function festival() {
  const run = state.challenge;
  const [title, place] =
    calendar[region.id][state.round % calendar[region.id].length];
  const dest = cities.findIndex((c) => c.name === place);
  const hours = 8 + Math.ceil(dist(0, dest) / 45);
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
    place,
    dest,
    hours,
    status,
    connected: paths[0]?.has(dest),
    run,
  };
}
export function acceptFestival(hard) {
  if (state.challenge) return;
  const { hours, dest } = festival();
  const start = state.time + 60;
  state.challenge = {
    start,
    end: start + hours * 60,
    dest,
    count: 0,
    goal: hard ? 90 : 30,
    reward: hard ? 22000 : 8000,
    won: false,
  };
}
export function nextFestival() {
  if (!["won", "missed"].includes(festival().status)) return;
  state.round++;
  state.challenge = null;
}
function festivalDemand() {
  const run = state.challenge;
  if (!run || run.won || state.time < run.start || state.time >= run.end)
    return;
  for (const [i, town] of towns.entries()) {
    if (!paths[i].has(run.dest)) continue;
    const extra = i === 0 ? 7 : 2;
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
      t.q = t.q.filter((p) => state.time - p.since < 720);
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
    t.q = t.q.filter((p) => state.time - p.since < 720);
  });
}
export function tick(minutes) {
  if (!(minutes > 0)) return;
  let old = state.time;
  state.time += minutes;
  if (Math.floor(old / 1440) !== Math.floor(state.time / 1440)) state.sold = [];
  if (Math.floor(old / 15) !== Math.floor(state.time / 15)) {
    festivalDemand();
    demand();
    autoFleet();
  }
  buses.forEach((b) => {
    let running = progressWork(b, minutes);
    if (b.r === -1) return;
    const line = routes[b.r];
    const wages = (crewHourly * minutes) / 60;
    state.cash -= wages;
    b.net -= wages;
    line.cost = (line.cost ?? 0) + wages;
    if (!running) return;
    if (b.delay > 0) {
      running -= b.delay;
      b.delay = Math.max(0, b.delay - minutes);
      if (b.delay) return;
      b.holding = false;
      board(b, position(b)[0]);
    }
    while (running > 0) {
      const [a, z] = position(b),
        model = models[b.m],
        service = services[b.s],
        rev = b.dir < 0;
      const from = rev ? z : a,
        to = rev ? a : z;
      const profile = road(from, to);
      const travelTime = (60 * profile.timed) / (model[2] * service[2]);
      const prev = b.t;
      if (b.m === 4) {
        const fast = prev === 0 && (a === 0 || towns[a].assets?.charger);
        if (
          b.range < 1e-6 ||
          (fast &&
            b.range < electricRange - 1e-6 &&
            (b.range < electricRange * 0.5 || b.range < profile.km))
        ) {
          chargeBattery(b, fast);
          break;
        }
      }
      b.t = Math.min(
        1,
        prev + running / travelTime,
        b.m === 4 ? prev + b.range / profile.km : 1,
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
      line.cost += cost;
      state.cash -= cost;
      b.net -= cost;
      wear(b, profile.km * fraction);
      if (b.t < 1 - 1e-10) break;
      b.t = 0;
      b.at += b.dir;
      if (line.stops[b.at + b.dir] === undefined) b.dir *= -1;
      let town = towns[z];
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
      if (b.work) break;
      if (b.booked && !b.load.length) {
        startService(b);
        break;
      }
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
  if (Math.floor(old / 360) !== Math.floor(state.time / 360))
    towns.forEach((t, i) => {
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
      t.qualified = 0;
      t.served = t.visits = t.demand = 0;
    });
}
