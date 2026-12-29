import { regions } from "./regions.js";
export let region = regions[0];
export const cities = [...region.cities];
export const models = [
  ["City Mini", 24, 58, 18000, 13],
  ["Standard Coach", 42, 68, 32000, 21],
  ["AC Cruiser", 36, 82, 48000, 25],
  ["Double Decker", 66, 62, 64000, 34],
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
export const vehicleRates = [1.25, 1.65, 2.1, 1.9];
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
      94 + services[service][1] + [0, 0, 12, 6][model] - fatigue - 81 * markup,
    ),
  );
}
function accepts(p, b, km, premium = routes[b.r].premium) {
  return (
    p.prepaid ||
    (p.budget ?? 0) < interest(km, premium, b.s, state.time - p.since, b.m)
  );
}
function rideDistance(stops, start, end) {
  return lengthOf(stops.slice(Math.min(start, end), Math.max(start, end) + 1));
}
// Quote each queued passenger using their own stop pair and time already waited.
export function queuePreview(r, proposed) {
  const line = routes[r],
    active = buses.filter((b) => b.r === r && b.pending == null);
  const counts = { total: 0, current: 0, preview: 0 };
  line.stops.forEach((id, start) => {
    for (const p of towns[id].q) {
      const leg = nextRide(id, p);
      if (leg?.r !== r || p.prepaid) continue;
      const km = rideDistance(line.stops, start, line.stops.indexOf(leg.to));
      counts.total++;
      if (active.some((b) => accepts(p, b, km))) counts.current++;
      if (active.some((b) => accepts(p, b, km, proposed))) counts.preview++;
    }
  });
  return counts;
}
function beginPeriod(line) {
  return {
    start: state.time,
    revenue: line.revenue ?? 0,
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
    net: (line.revenue ?? 0) - log.revenue - ((line.cost ?? 0) - log.cost),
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
export function forecast(km, premium, fleet, minutes) {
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
      (30 * interest(km, premium, b.s, minutes, b.m)) / 100,
    );
    tickets += ticket;
    riders += count;
    profit +=
      count * ticket - km * (unit + extra + crewHourly / (speed * factor));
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
export const sourceType = (i) => (cities[i].type === "R" ? "B" : "R");
export const growthGoal = (i) =>
  Math.ceil(cities[i].size * 2 + towns[i].dev / 12);
const freshGame = () => ({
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
export function refund(r) {
  return buses.reduce(
    (total, b) => total + (b.r === r ? models[b.m][3] : 0),
    0,
  );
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
  buses.push({ r, m, s, at, dir: 1, t: 0, load: [], net: 0 });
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
          accepts(p, b, rideDistance(stops, at, stops.indexOf(leg.to)))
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
    const fleet = buses.filter((b) => b.r === r && b.pending == null);
    if (!fleet.length) return;
    const seats = fleet.reduce((n, b) => n + models[b.m][1], 0);
    const idle = buses.find((b) => b.r === -1);
    const spare = fleet.find((b) => b.extra && state.time - b.extra >= 90);
    if (idle && waiting(r) > seats) {
      dispatch(idle, r);
      idle.extra = state.time;
    } else if (spare && fleet.length > 1 && waiting(r) < seats * 0.15)
      detach(spare);
  });
}
export function detach(b) {
  if (b.r === -1 || b.pending != null) return false;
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
    if (!p.prepaid) {
      fares += ticketPrice(km, line.premium, b.m, b.s);
      line.fareLog.boards++;
      line.fareLog.wait += Math.max(0, state.time - p.since);
    }
    b.load.push({ ...p, origin: p.origin ?? id, to: leg.to });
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
    active = buses.filter((b) => b.r === r && b.pending == null);
  const speed = active.reduce(
    (v, b) => v + models[b.m][2] * services[b.s][2],
    0,
  );
  if (!speed) return 0;
  const pressure = waiting(r) / active.reduce((n, b) => n + models[b.m][1], 0);
  return Math.max(
    2,
    Math.round(
      (120 * lengthOf(line.stops)) / speed / (1 + Math.min(1, pressure)),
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
      (dest) => (sourceType(dest) === c.type ? 2 : 1) / (30 + dist(id, dest)),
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
      if (t.q.length < 150)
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
  let old = state.time;
  state.time += minutes;
  if (Math.floor(old / 15) !== Math.floor(state.time / 15)) {
    demand();
    autoFleet();
  }
  buses.forEach((b) => {
    if (b.r === -1) return;
    const line = routes[b.r];
    const wages = (crewHourly * minutes) / 60;
    state.cash -= wages;
    b.net -= wages;
    line.cost = (line.cost ?? 0) + wages;
    let running = minutes;
    if (b.delay > 0) {
      running -= b.delay;
      b.delay = Math.max(0, b.delay - minutes);
      if (b.delay) return;
      b.holding = false;
      board(b, position(b)[0]);
    }
    let [a, z] = position(b),
      model = models[b.m],
      service = services[b.s],
      km = (model[2] * service[2] * running) / 60;
    const cost = km * (model[4] + service[3]);
    line.cost += cost;
    state.cash -= cost;
    b.net -= cost;
    b.t += km / dist(a, z);
    if (b.t >= 1) {
      b.t = (b.t - 1) * dist(a, z);
      b.at += b.dir;
      if (routes[b.r].stops[b.at + b.dir] === undefined) b.dir *= -1;
      b.t /= dist(...position(b));
      let town = towns[z];
      town.visits++;
      const arriving = b.load.length;
      b.load = b.load.filter((p) => {
        if (p.to !== z) return true;
        if (p.dest === z) {
          state.riders++;
          town.served++;
          if (cities[p.origin]?.type === sourceType(z))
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
      if (b.pending == null) {
        if (!b.load.length && (b.at === 0 || b.at === line.stops.length - 1))
          spaceBus(b, z);
        if (!b.delay) board(b, z);
      } else if (!b.load.length) dispatch(b, b.pending);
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
          ? Math.min(2, ratio) + Math.min(0.5, t.visits / 10)
          : -0.5 * (1 - ratio);
      t.dev = Math.max(
        5,
        Math.min(100, t.dev + delta - Math.min(2, wait / 180)),
      );
      t.qualified = 0;
      t.served = t.visits = t.demand = 0;
    });
}
