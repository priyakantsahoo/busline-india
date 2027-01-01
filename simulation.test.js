import assert from "node:assert/strict";
global.localStorage = { getItem: () => null };
const { state, create, tick, models, connect } = await import("./engine.js");
const { regions } = await import("./regions.js");
const { startRegion, deploy, ticketPrice, permit, crewHourly, growthGoal } =
  await import("./engine.js");
for (const region of regions) {
  startRegion(region, "empty");
  assert.equal(state.buses.length, 0);
  create([0, 1, 2], "Simulation", 1, 0);
  for (let minute = 0; minute < 1440; minute++) tick(1);
  assert(state.riders > 0 && Number.isFinite(state.cash));
  const copy = structuredClone(state);
  startRegion(region, "empty");
  assert.equal(state.routes.length, 0);
  startRegion(region, "resume", copy);
  assert.deepEqual(state, copy);
}
startRegion(regions[0], "empty");
create([0, 1, 2, 3], "Coastal", 2, 1);
create([0, 4, 5], "Western", 1, 0);
create([0, 6, 7], "Southern", 0, 2);
deploy(0, 1, 0, 2);
deploy(1, 2, 3, 1);
deploy(2, 1, 0, 1);
create([0, 8], "Puri Line", 1, 3);
const dispatchFixture = structuredClone(state);
const passenger = { dest: 8, to: 0, since: 360 };
let bus = state.buses[0];
bus.dir = -1;
bus.at = 1;
bus.t = 0.999;
bus.load = [passenger];
tick(1);
assert(state.towns[0].q.some((p) => p.dest === 8 && p.transit));
let received = false;
for (let i = 0; i < 1440; i++) {
  tick(1);
  if (state.buses.at(-1).load.some((p) => p.dest === 8 && p.transit))
    received = true;
  for (let b of state.buses) {
    assert(b.t >= 0 && b.t < 1);
    assert(b.load.length <= models[b.m][1]);
  }
}
assert(received);
assert(state.riders > 0 && isFinite(state.cash));
assert(state.towns[0].dev !== 54);
console.log("Transfers, bus capacity, economy and development passed");
const { moveBus, waiting, canMove, addBus } = await import("./engine.js");
// Start with open stops and available drivers regardless of the simulated day above.
startRegion(regions[0], "resume", dispatchFixture);
bus = state.buses[0];
for (const t of state.towns) t.q = [];
state.towns[5].q.push({ dest: 0, since: state.time });
assert.equal(waiting(1), 1);
assert.equal(waiting(0), 0);
bus.at = 0;
bus.dir = 1;
bus.t = 0.999;
bus.load = [{ dest: 1, to: 1 }];
assert(moveBus(bus, 1));
assert.equal(bus.r, 0);
assert(!canMove(state.buses[3]));
tick(1);
assert.equal(bus.r, 1);
assert.equal(bus.load[0].dest, 0);
assert.equal(waiting(1), 0);
assert(!canMove(state.buses[3]));
state.towns[3].q.push({ dest: 0, since: state.time });
addBus(0, 1, 0);
assert.equal(state.buses.at(-1).load.length, 1);
assert(canMove(state.buses[3]));
console.log("Demand dispatch, protected last bus and reassignment passed");
const { deleteRoute, refund, resetGame, position, nextColor } =
  await import("./engine.js");
const balance = state.cash + refund(1);
state.buses.find((b) => b.r === 0).pending = 1;
state.buses.find((b) => b.r === 2).pending = 3;
const removedColor = state.routes[1].color;
deleteRoute(1);
assert.equal(nextColor(), removedColor);
assert.equal(state.cash, balance);
assert.equal(state.buses.find((b) => b.r === 0).pending, undefined);
assert.equal(state.buses.find((b) => b.r === 1).pending, 2);
for (const b of state.buses) assert(position(b).every(Number.isInteger));
while (state.routes.length) deleteRoute(0);
assert.equal(state.buses.length, 0);
assert(state.towns.every((t) => !t.q.length));
resetGame();
assert.equal(state.cash, 125000);
assert.equal(state.time, 360);
assert.equal(state.riders, 0);
assert(state.towns[0].transfer);
create([0, 8], "Puri", 1, 0);
tick(15);
assert(state.towns[8].q.length);
console.log("Route deletion, pending moves, refunds and reset passed");
const { detach, duplicate } = await import("./engine.js");
const original = state.buses[0];
original.load = [{ dest: 8, to: 8 }];
original.t = 0.999;
assert(detach(original));
assert.equal(original.pending, -1);
tick(1);
assert.equal(original.r, -1);
assert.equal(original.load.length, 0);
const parkedCash = state.cash;
tick(30);
assert.equal(state.cash, parkedCash);
assert(moveBus(original, 0));
assert(!duplicate(original, 0));
assert(!duplicate(original, 1.5));
assert(!duplicate(original, 10000));
assert(duplicate(original, 2));
assert(
  Math.abs(
    state.cash -
      (parkedCash - 2 * models[original.m][3] + state.routes[0].revenue),
  ) < 1e-6,
);
assert.equal(state.buses.length, 3);
assert(
  state.buses.every(
    (b) => b.r === 0 && b.m === original.m && b.s === original.s,
  ),
);
const spare = state.buses.at(-1);
spare.load = [];
detach(spare);
deleteRoute(0);
assert.equal(state.buses.length, 1);
create([0, 1], "Cuttack", spare.m, spare.s, spare);
assert.equal(state.buses.length, 1);
assert.equal(spare.r, 0);
console.log("Idle fleet, reactivation and duplicate purchases passed");
state.cash = 125000;
assert(duplicate(spare, 2));
const delayed = state.buses.find((b) => b.delay > 0);
assert(delayed);
tick(5);
assert.equal(delayed.t, 0);
tick(8);
assert(delayed.t > 0);
console.log("Staggered departures passed");
const { editRoute, period, demandFactor, reviewOperations, headway, cities } =
  await import("./engine.js");
resetGame();
create([0, 1, 2], "Test", 1, 0);
const line = state.routes[0];
const cash = state.cash;
tick(2);
assert(Math.abs(cash + line.revenue - line.cost - state.cash) < 0.001);
assert.equal(period(480), "Morning rush");
assert(demandFactor(cities[0], 480) > demandFactor(cities[0], 720));
assert(demandFactor(cities[8], 5 * 1440 + 720) > demandFactor(cities[8], 720));
assert(!editRoute(0, [0]));
assert(!editRoute(0, [0, 1, 1]));
assert(editRoute(0, [0, 8, 2]));
assert.equal(state.routes[0], line);
assert.equal(state.buses.length, 1);
const gap = headway(0);
addBus(0, 0, 1);
const extra = state.buses[1];
detach(extra);
line.manager.enabled = true;
for (let i = 0; i < 50; i++)
  state.towns[0].q.push({ dest: 2, since: state.time });
reviewOperations();
assert.equal(extra.r, 0);
assert(headway(0) < gap);
state.towns[0].q = [];
state.time += 91;
reviewOperations();
assert.equal(extra.r, 0); // No early return with riders still aboard.
tick(1);
assert.equal(state.buses[0].r, 0);
console.log("Route edits, financial totals, rush hours and auto fleet passed");

const { lengthOf, services } = await import("./engine.js");
const close = (actual, expected) =>
  assert(Math.abs(actual - expected) < 1e-6, actual + " != " + expected);
resetGame();
const opening = state.cash;
state.towns[0].q.push({ dest: 2, since: state.time });
create([0, 1, 2], "Boarding", 1, 1, undefined, 1);
const route = state.routes[0],
  coach = state.buses[0];
const ticket = ticketPrice(lengthOf([0, 1, 2]), 1, 1, 1);
close(state.cash, opening + ticket);
close(route.revenue, ticket);
close(coach.net, ticket);
tick(1);
assert(route.cost > 0);
close(route.revenue, ticket);
close(state.cash, opening + ticket - route.cost);
close(coach.net, ticket - route.cost);
editRoute(0, [0, 1, 2, 3]);
close(route.revenue, ticket);
assert.equal(coach.load.length, 1);
coach.t = 0.999;
tick(1);
close(route.revenue, ticket);
state.towns[2].q.push({ dest: 0, since: state.time - 60 });
coach.t = 0.999;
tick(1);
close(route.revenue, ticket);
coach.t = 0.999;
tick(1);
coach.t = 0.999;
tick(1);
close(route.revenue, 2 * ticket);
resetGame();
create([1, 0], "Feeder", 1, 0);
create([0, 8], "Connection", 1, 2, undefined, 2);
state.towns[1].q.push({ dest: 8, since: state.time });
addBus(0, 0, 0);
const feeder = state.buses.at(-1);
close(state.routes[0].revenue, ticketPrice(lengthOf([1, 0]), 0, 0, 0));
feeder.t = 0.999;
tick(1);
assert(state.towns[0].q.some((p) => p.transit));
close(state.routes[1].revenue, 0);
addBus(1, 0, 2);
close(state.routes[1].revenue, ticketPrice(lengthOf([0, 8]), 2, 0, 2));
console.log(
  "Upfront fares, reverse trips, forced reboarding and transfer tickets passed",
);

const { stopActivity } = await import("./engine.js");
resetGame();
assert.equal(stopActivity.size, 0);
create([0, 1, 2], "Stop activity", 1, 0);
const vehicle = state.buses[0];
vehicle.load = [
  { to: 1, dest: 1 },
  { to: 1, dest: 1 },
  { to: 2, dest: 2 },
];
state.towns[1].q.push(
  { dest: 2, since: state.time },
  { dest: 0, since: state.time },
);
vehicle.t = 0.999;
tick(1);
const activity = stopActivity.get(1);
assert.equal(activity.on, 1);
assert.equal(activity.off, 2);
close(activity.fares, state.routes[0].revenue);
assert.equal(vehicle.load.length, 2);
vehicle.t = 0.999;
tick(1);
assert.equal(stopActivity.get(2).off, 2);
assert.equal(stopActivity.get(2).fares, 0);
assert.equal(stopActivity.get(2).on, 0);
console.log("Boarding, through riders and drop-off receipts passed");
resetGame();
create([0, 1], "Growth", 1, 0);
state.nextEvent = Infinity; // Isolate development from temporary stop closures.
const growBus = state.buses[0];
const arrivalTest = (origin) => {
  const before = state.towns[1].dev;
  state.towns[1].q = []; // Isolate origin eligibility from the wait penalty.
  growBus.load = Array.from({ length: growthGoal(1) }, () => ({
    dest: 1,
    to: 1,
    origin,
  }));
  growBus.at = 0;
  growBus.dir = 1;
  growBus.t = 0.999;
  state.time = Math.ceil((state.time + 1) / 360) * 360 - 1;
  tick(1);
  return state.towns[1].dev - before;
};
assert(arrivalTest(3) <= 0);
assert(arrivalTest(0) > 0);
resetGame();
state.towns[0].q.push({ dest: 1, origin: 0, budget: 90, since: 360 });
const { setPremium, interest, results, forecast } = await import("./engine.js");
create([0, 1], "Fare test", 1, 2, undefined, 1);
assert.equal(state.buses[0].load.length, 0);
setPremium(state.routes[0], 0);
addBus(0, 0, 0);
assert.equal(state.buses[1].load.length, 1);
assert.equal(permit([0, 1]), 1500 + Math.ceil(25 * lengthOf([0, 1])));
assert.equal(permit([0, 1], [0, 1, 2]), 0);
tick(1);
assert(state.routes[0].cost > (2 * crewHourly) / 60);
console.log(
  "Growth by origin, price sensitivity, staff and permit costs passed",
);
assert(interest(100, 0.8, 2, 30) > interest(100, 0.8, 0, 30));
assert(interest(100, 0.8, 1, 30) > interest(100, 0.8, 1, 120));
assert(interest(100, 0.8, 0, 30) < interest(100, 0, 0, 30));
resetGame();
state.towns[0].q.push(
  { dest: 8, budget: 32, since: state.time },
  { dest: 8, budget: 86, since: state.time },
);
create([0, 8], "Premium test", 1, 0, undefined, 0.7);
create([0, 1], "Other route", 0, 0);
const priced = state.routes[0];
assert.equal(priced.fareLog.boards, 1);
assert.equal(priced.fareLog.declines, 1);
assert.equal(state.towns[0].q.length, 1);
const { queuePreview } = await import("./engine.js");
assert.deepEqual(queuePreview(0, 0), { total: 1, current: 0, preview: 1 });
const paid = priced.revenue;
tick(1);
assert(!setPremium(priced, -1));
assert(!setPremium(priced, Infinity));
assert(setPremium(priced, 0));
assert.equal(priced.previousFare.boards, 1);
close(priced.previousFare.net, paid - priced.cost);
assert.equal(priced.revenue, paid);
assert.equal(results(priced).boards, 0);
addBus(0, 0, 0);
assert.equal(results(priced).boards, 1);
assert.equal(state.routes[1].premium, 0);
assert.equal(priced.revenue, paid + ticketPrice(lengthOf([0, 8]), 0, 0, 0));
assert(setPremium(priced, 0.5));
const low = forecast(100, 0, state.buses, 30),
  high = forecast(100, 2, state.buses, 30);
assert(
  high.ticket > low.ticket &&
    high.riders < low.riders &&
    high.profit < low.profit,
);
const legacy = structuredClone(state);
delete legacy.routes[0].premium;
delete legacy.routes[0].fareLog;
startRegion(regions[0], "resume", legacy);
assert.equal(state.routes[0].premium, 0);
close(results(state.routes[0]).net, 0);
console.log(
  "Price, service, waiting, forecasts, fare changes and legacy saves passed",
);
const { operatingMargin } = await import("./engine.js");
assert.equal(operatingMargin(1000, 625), 37.5);
assert.equal(operatingMargin(200, 250), -25);
assert.equal(operatingMargin(0, 30), null);
assert.equal(operatingMargin(1200, 875).toFixed(1), "27.1");
const { fareRate } = await import("./engine.js");
for (const [m, base] of [1.25, 1.65, 2.1, 1.9].entries()) {
  for (const [s, fee] of [0, 0.2, 0.5, 0.35].entries()) {
    resetGame();
    const km = lengthOf([0, 8]),
      premium = 0.45;
    close(fareRate(m, s, premium), base + fee + premium);
    const expected = Math.round((km * (base + fee + premium)) / 5) * 5;
    state.towns[0].q.push({ dest: 8, budget: 0, since: state.time });
    create([0, 8], "Fare", m, s, undefined, premium);
    close(state.routes[0].revenue, expected);
    close(forecast(km, premium, state.buses, 0).ticket, expected);
  }
}
const mixture = [
  { m: 0, s: 0 },
  { m: 2, s: 2 },
];
const mixed = forecast(100, 0.2, mixture, 30);
close(
  mixed.profit,
  mixture.reduce(
    (total, b) => total + forecast(100, 0.2, [b], 30).profit / 2,
    0,
  ),
);
console.log(
  "All 16 bus/service prices, bookings and mixed fleet forecasts passed",
);

const { leg } = await import("./terrain.js");
assert.equal(regions.length, 6);
assert.equal(regions[0].cities[0].name, "Bhubaneswar");
const kinds = new Set();
for (const region of regions) {
  assert(region.states.length >= 4);
  assert.equal(
    new Set(region.cities.map((c) => c.name)).size,
    region.cities.length,
  );
  for (const city of region.cities.slice(1)) {
    const route = leg(region, 0, city.id);
    const end = route.at(1);
    assert(Math.hypot(end.x - city.x, end.y - city.y) < 0.001);
    let last = 0;
    for (const phase of route.phases) {
      assert(phase.start >= 0 && phase.end <= 1 && phase.mid >= last);
      last = phase.mid;
      kinds.add(phase.kind);
    }
  }
}
assert.equal(kinds.size, 6);
assert.equal(leg(regions[0], 0, 1).phases[0].name, "Kathajodi");
console.log(
  "Six regions, projected stops and ordered terrain crossings passed",
);

const {
  toggleInterchange,
  interchangeFee,
  invest,
  capacity,
  attraction,
  road,
  tripCost,
  festival,
  acceptFestival,
  nextFestival,
} = await import("./engine.js");
for (const region of regions) {
  startRegion(region, "empty");
  for (state.round = 0; state.round < 3; state.round++)
    assert(festival().dest > 0);
}
startRegion(regions[0], "empty");
assert(toggleInterchange(0));
state.cash = 1;
assert(toggleInterchange(1));
assert(!invest(0, "cafe"));
assert(!state.towns[1].transfer);
resetGame();
assert.equal(toggleInterchange(1), "");
assert.equal(state.cash, 125000 - interchangeFee(1));
assert.equal(toggleInterchange(1), "");
assert.equal(state.cash, 125000 - interchangeFee(1));
assert(attraction(8, 5 * 1440 + 720) > attraction(8, 720));
assert(attraction(0, 420) > attraction(0, 930));
assert(invest(0, "terminal"));
assert.equal(capacity(0), 240);
assert(invest(0, "lounge"));
assert(invest(0, "cafe"));
assert(!invest(0, "cafe"));
const baseTrip = tripCost([0, 1], 4, 0);
assert(invest(0, "depot") && invest(0, "charger"));
const electricTrip = tripCost([0, 1], 4, 0);
assert(electricTrip.cost < baseTrip.cost);
assert.equal(electricTrip.tolls, 60);
state.towns[0].q.push({ origin: 0, dest: 1, budget: 0, since: state.time });
create([0, 1], "Bridge test", 4, 0);
assert.equal(state.routes[0].sales, 6);
tick(electricTrip.minutes);
close(state.routes[0].cost, electricTrip.cost);
assert.equal(state.routes[0].tolls, 60);
tick(electricTrip.minutes);
assert.equal(state.routes[0].tolls, 120);
assert(road(0, 21).tolls >= 100);
const stored = structuredClone(state);
startRegion(regions[0], "resume", stored);
assert.deepEqual(state, stored);
resetGame();
assert.equal(capacity(0), 150);
assert.equal(state.capital, 0);
acceptFestival(false);
const first = festival();
state.nextEvent = Infinity; // Isolate the payout from a simultaneous town closure.
create([0, first.dest], "Festival", 1, 0);
const eventBus = state.buses[0];
state.time = first.run.start;
eventBus.load = Array.from({ length: 30 }, () => ({
  origin: 0,
  dest: first.dest,
  to: first.dest,
}));
eventBus.t = 0.999;
tick(1);
assert.equal(festival().status, "won");
close(
  state.cash,
  125000 + 8000 + state.routes[0].revenue - state.routes[0].cost,
);
tick(10);
assert.equal(state.bonuses, 8000);
nextFestival();
assert.equal(festival().place, "Puri");
state.time = first.run.end;
nextFestival();
assert.equal(festival().place, "Koraput");
acceptFestival(true);
state.time = state.challenge.end;
assert.equal(festival().status, "missed");
assert.equal(state.bonuses, 8000);
console.log(
  "Station upgrades, paid transfers, demand peaks, electric costs, tolls, persistence and festival rewards passed",
);

const {
  buyUsed,
  listings,
  sellBus,
  salePrice,
  condition,
  bookService,
  serviceQuote,
  failureRisk,
  electricRange,
  chargeIdle,
} = await import("./engine.js");
resetGame();
const listing = listings()[0];
assert(buyUsed(listing.key));
const used = state.buses[0];
assert(!buyUsed(listing.key));
assert.equal(used.km, listing.km);
assert(salePrice(used) < listing.price);
const originalCondition = condition(used),
  originalRisk = failureRisk(used);
const serviceBill = serviceQuote(used);
assert(bookService(used));
assert(!bookService(used) && !sellBus(used));
tick(serviceBill.minutes);
assert.equal(used.sinceService, 0);
assert.equal(used.km, listing.km);
assert(condition(used) > originalCondition && failureRisk(used) < originalRisk);
const proceeds = salePrice(used);
assert(sellBus(used) && !sellBus(used));
close(state.cash, 125000 - listing.price - serviceBill.price + proceeds);
resetGame();
create([0, 8], "Breakdown", 1, 0);
const worn = state.buses[0];
Object.assign(worn, {
  km: 40999.95,
  sinceService: 7000,
  load: [{ origin: 0, to: 8, dest: 8 }],
});
const random = Math.random;
try {
  Math.random = () => 0;
  tick(1);
} finally {
  Math.random = random;
}
assert.equal(worn.work.kind, "Roadside repair");
assert.equal(worn.repairs, 1);
assert(!detach(worn));
const breakdown = structuredClone(state);
startRegion(regions[0], "resume", breakdown);
const restored = state.buses[0];
tick(restored.work.crew.travel + 75);
close(restored.t, worn.t);
assert.equal(restored.load.length, 1);
assert(!restored.work);
assert(bookService(restored));
assert(restored.booked);
restored.t = 0.9999;
tick(1);
assert.equal(restored.load.length, 0);
assert.equal(restored.work.kind, "Workshop");
tick(90);
assert.equal(restored.sinceService, 0);
assert.equal(restored.r, 0);
resetGame();
create([0, 8], "Battery", 4, 0);
const ev = state.buses[0];
tick(5);
close(ev.km + ev.range, electricRange);
ev.range = 1;
tick(3);
close(ev.range, 0);
tick(1);
assert.equal(ev.work.kind, "Mobile charge");
assert.equal(state.routes[0].upkeep, 650);
tick(ev.work.crew.travel);
close(ev.range, 0);
tick(50);
close(ev.range, 180);
tick(50);
close(ev.range, 360);
assert(detach(ev));
ev.range = 100;
assert(chargeIdle(ev));
tick(ev.work.left);
close(ev.range, 360);
const legacyFleet = structuredClone(state);
for (const key of ["km", "sinceService", "range", "acquired", "repairs"])
  delete legacyFleet.buses[0][key];
delete legacyFleet.sold;
startRegion(regions[0], "resume", legacyFleet);
assert.equal(state.buses[0].km, 0);
assert.equal(state.buses[0].range, 360);
console.log(
  "Used market, depreciation, workshop, breakdown recovery, battery and old saves passed",
);

// Only the unpaid refund on the current ride can be lost at a later incident.
const { onboardFares, ageDays } = await import("./engine.js");
for (let m = 0; m < models.length; m++) {
  resetGame();
  state.towns[0].q.push(
    { origin: 0, dest: 8, since: 360, budget: 0 },
    { origin: 0, dest: 8, since: 360, budget: 0 },
  );
  create([0, 8], "Refund test", m, 0);
  const coach = state.buses[0],
    line = state.routes[0];
  const paid = line.revenue;
  assert.equal(coach.load.length, 2);
  assert(paid > 0);
  assert.equal(onboardFares(coach), paid);
  setPremium(line, 2);
  const forceBreakdown = () => {
    coach.km = 25024.9;
    coach.sinceService = 4500;
    try {
      Math.random = () => 0;
      tick(1);
    } finally {
      Math.random = random;
    }
  };
  forceBreakdown();
  assert.equal(line.revenue, paid);
  assert.equal(coach.load.length, 2);
  tick(coach.work.crew.travel + 0.01);
  const first = coach.incident.refund;
  assert(first > 0 && first < paid);
  close(line.revenue, paid - first);
  close(onboardFares(coach), paid - first);
  close(state.cash, 125000 + line.revenue - line.cost);
  close(coach.net, line.revenue - line.cost);
  tick(coach.work.left);
  assert.equal(line.refunds, first);
  forceBreakdown();
  tick(coach.work.crew.travel + 0.01);
  close(line.refunds, first + coach.incident.refund);
  close(line.penalties, Math.round(first * 20) / 100 + coach.incident.penalty);
  close(onboardFares(coach), paid - line.refunds);
  state.time += 1440;
  assert.equal(ageDays(coach), 1);
}
console.log(
  "All coaches settle partial refunds once on response and retain the remaining fares",
);

{
  const sim = await import("./engine.js");
  const setup = () => {
    startRegion(regions[0], "empty");
    state.towns[0].q = [];
    state.towns[8].q = [];
    create([0, 8], "Coast", 1, 0);
    return state.buses[0];
  };
  const force = (value) => {
    const saved = Math.random;
    try {
      Math.random = () => value;
      tick(1);
    } finally {
      Math.random = saved;
    }
  };

  const bus = setup();
  deploy(-1, 0, 0);
  const spare = state.buses[1];
  bus.sinceService = 10000;
  force(0.95);
  assert.equal(bus.work.kind, "Workshop");
  assert.equal(spare.relief, true);
  assert.equal(spare.r, 0);
  assert(bus.servicing > 0);
  assert.equal(bus.servicing, state.routes[0].servicing);
  Object.assign(spare, { at: 0, dir: 1 });
  spare.load.push({ origin: 0, dest: 8, to: 8 });
  bus.work.left = 1;
  force(0.95);
  assert.equal(spare.pending, -1);
  spare.t = 0.999;
  spare.delay = 0;
  force(0.95);
  assert.equal(spare.r, -1);
  assert(!spare.relief);
  assert.equal(bus.services, 1);

  const old = setup();
  old.sinceService = 10000;
  state.cash = 0;
  force(0.95);
  old.t = 0;
  assert(!old.work);
  state.cash = 10000;
  force(0.95);
  assert(old.work);
  deploy(-1, 0, 0);
  force(0.95);
  assert(state.buses[1].relief);

  const hit = setup();
  deploy(-1, 0, 0);
  hit.km = 24.99;
  force(0);
  assert.equal(hit.work.kind, "Accident repair");
  assert(state.routes[0].accidentCost > 1500);
  assert(state.buses[1].relief);

  const express = setup();
  express.load.push({ origin: 0, dest: 8, to: 8 });
  express.t = 0.999;
  state.nextEvent = state.time;
  const town = state.towns[8],
    visits = town.visits;
  force(0);
  assert(town.closed);
  assert.equal(town.visits, visits);
  assert.equal(express.load.length, 1);
  assert.equal(state.riders, 0);
  assert.equal(express.at, 0);
  assert(!express.disruptionCost);
  force(0.95);
  assert(!express.disruptionCost);
  town.closed.until = state.time + 1;
  express.t = 0.999;
  force(0.95);
  assert(!town.closed);
  assert(!express.stuck);
  assert.equal(state.riders, 1);
  assert.equal(state.routes[0].revenue, 0);

  const through = setup();
  state.routes[0].stops.push(1);
  connect();
  through.t = 0.999;
  state.towns[8].closed = { until: 500 };
  force(0.95);
  assert.equal(through.at, 1);
  assert(through.t > 0);
  assert(!through.disruptionCost);
  create([8, 0], "Reversed", 1, 0);
  assert.equal(state.buses[1].at, 1);
  assert.equal(state.buses[1].dir, -1);
  const storm = setup();
  storm.load.push({ paid: 120, origin: 0, to: 8, dest: 8 });
  storm.t = 0.3;
  state.routes[0].revenue = 200;
  state.nextEvent = state.time;
  const cash = state.cash;
  force(0.95);
  force(0.95);
  const line0 = state.routes[0],
    fee = line0.disruptionCost;
  close(fee, Math.round((300 + 15 * line0.weather.crew.km) * 100) / 100);
  assert(storm.retreat && storm.dir === -1);
  assert(!storm.stuck);
  close(state.cash, cash - line0.cost);
  storm.t = 0.999;
  force(0.95);
  assert.equal(storm.at, 0);
  assert.equal(storm.dir, 1);
  assert(storm.stuck);
  const eta = storm.stuck.arrival - state.time;
  assert(eta > 0);
  startRegion(regions[0], "resume", structuredClone(state));
  tick(eta + 0.001);
  const lost = Math.round(120 * sim.fareLossRate(eta) * 100) / 100;
  close(state.routes[0].weatherLoss, lost);
  close(state.routes[0].revenue, 200 - lost);
  close(sim.onboardFares(state.buses[0]), 120 - lost);
  force(0.95);
  close(state.routes[0].disruptionCost, fee);
  close(state.routes[0].weatherLoss, lost);
  state.routes[0].weather.until = state.time + 1;
  force(0.95);
  assert(state.buses[0].t > 0);

  const slow = setup();
  const risk = sim.accidentRisk(slow);
  state.nextEvent = state.time;
  force(0.55);
  const line = state.routes[0];
  assert.equal(line.weather.speed, 0.55);
  assert(sim.accidentRisk(slow) > risk);
  const distance = slow.t;
  line.weather.until = state.time + 1;
  force(0.95);
  assert(!line.weather);
  close(distance, (slow.t - distance) * 0.55);
  assert(sim.accidentRisk(slow) >= risk);
}
console.log(
  "Automatic service, relief, accidents, skipped stops and weather passed",
);

{
  const { serviceDue, serviceTimeLeft, crewProgress, cities } =
    await import("./engine.js");
  startRegion(regions[0], "empty");
  deploy(-1, 1, 0);
  const bus = state.buses[0];
  bus.sinceService = 9999;
  assert(!serviceDue(bus));
  bus.sinceService++;
  assert(serviceDue(bus));
  bus.sinceService = 10;

  state.time += 5 * 1440 - 1;
  assert(!serviceDue(bus));
  tick(1);
  assert.equal(bus.work.kind, "Workshop");
  assert(!bus.work.crew);
  tick(bus.work.left);
  assert.equal(bus.sinceService, 0);
  assert.equal(serviceTimeLeft(bus), 5 * 1440);
  assert(!serviceDue(bus));

  for (const [kind, unit] of [
    ["Mobile charge", "Charging van"],
    ["Roadside repair", "Repair van"],
    ["Accident repair", "Ambulance"],
  ]) {
    startRegion(regions[0], "empty");
    create([0, 8], "Rescue", kind === "Mobile charge" ? 4 : 1, 0);
    const b = state.buses[0];
    state.towns[8].assets = { depot: true };
    state.towns[9].assets = { charger: true };
    Object.assign(b, {
      at: 1,
      dir: -1,
      t: 0.05,
      work: { kind, left: 75, minutes: 75 },
    });
    tick(1);
    const c = b.work.crew;
    assert.equal(c.kind, unit);
    assert.equal(c.base, kind === "Mobile charge" ? 9 : 8);
    assert.equal(b.work.left, 75);
    tick(c.travel / 2 - 1);
    close(crewProgress(c), 0.5);
    startRegion(regions[0], "resume", structuredClone(state));
    const saved = state.buses[0];
    close(crewProgress(saved.work.crew), 0.5);
    tick(c.travel / 2 + 15);
    close(saved.work.left, 60);
    assert.equal(saved.t, 0.05);
    tick(60.001);
    assert(!saved.work);
    assert.equal(state.returning.length, 1);
    assert.equal(state.returning[0].base, c.base);
    tick(c.travel);
    assert.equal(state.returning.length, 0);
  }

  startRegion(regions[0], "empty");
  create([0, 10], "Storm", 1, 0);
  const weather = (state.routes[0].weather = {
    reason: "Thunderstorm",
    speed: 0,
    until: 460,
  });
  tick(1);
  const truck = weather.crew;
  assert.equal(truck.kind, "Fire truck");
  assert(state.routes[0].stops.includes(truck.base));
  assert(!truck.access);
  tick(truck.travel);
  assert.equal(crewProgress(truck), 1);
  assert(state.buses[0].stuck);
  tick(weather.until - state.time);
  assert.equal(state.returning[0].kind, "Fire truck");
  assert(!state.buses[0].stuck);
  tick(truck.travel + 0.01);
  assert.equal(state.returning.length, 0);
  state.towns[10].closed = {
    reason: "Station flooding",
    until: state.time + 90,
  };
  tick(1);
  assert.equal(state.towns[10].closed.crew.kind, "Fire truck");
  assert.notEqual(state.towns[10].closed.crew.base, 10);
}
console.log(
  "Service limits, nearest responding stations, saved calls, work and return trips passed",
);

{
  const { buyIdle, setBase } = await import("./engine.js");
  startRegion(regions[0], "empty");
  const balance = state.cash;
  assert(buyIdle(2, 1));
  const purchased = state.buses[0];
  assert.equal(state.cash, balance - models[2][3]);
  assert.equal(purchased.r, -1);
  assert.equal(purchased.s, 1);
  assert(invest(0, "terminal"));
  assert(invest(8, "terminal"));
  assert(!invest(8, "terminal"));
  assert.equal(state.buses.length, 1);
  assert.equal(purchased.base, undefined);
  deploy(-1, 1, 0);
  deploy(-1, 1, 0);
  const near = state.buses[2];
  assert(setBase(near, 8));
  assert(setBase(state.buses[1], 0));
  create([0, 8], "Rescue", 3, 0);
  const coach = state.buses[3];
  coach.t = 0.8;
  coach.load = Array.from({ length: 47 }, () => ({
    origin: 0,
    to: 8,
    dest: 8,
    paid: 0,
  }));
  coach.work = { kind: "Roadside repair", minutes: 75, left: 75 };
  tick(1);
  assert.equal(near.r, 0);
  assert.equal(near.call, coach.work.call);
  assert.equal(purchased.r, -1);
  assert.equal(state.buses[1].call, coach.work.call);
  assert.equal(state.buses[1].base, 0);
  const eta = near.rescue.left;
  startRegion(regions[0], "resume", structuredClone(state));
  assert.equal(state.buses.length, 4);
  tick(eta);
  const spare = state.buses[2],
    original = state.buses[3];
  assert.equal(original.load.length, 5);
  assert.equal(spare.load.length, 42);
  assert.equal(state.routes[0].revenue, 0);
  assert(!spare.rescue);
  // The second coach picks up exactly the remaining five, without a new fare.
  const extra = state.buses[1];
  spare.delay = 90;
  tick(extra.rescue.left);
  assert.equal(extra.load.length, 5);
  assert.equal(original.load.length, 0);
  assert.equal(state.buses[0].r, -1);
  assert.equal(state.routes[0].revenue, 0);
  spare.delay = 0;
  original.work.left = 1;
  original.work.crew.arrival = state.time;
  tick(1);
  assert.equal(spare.pending, -1);
  spare.t = extra.t = 0.999;
  tick(1);
  assert.equal(spare.r, -1);
  assert.equal(extra.r, -1);
  assert.equal(spare.base, 8);
  assert.equal(state.riders, 47);
  assert.equal(state.routes[0].revenue, 0);
  state.towns[8].closed = { reason: "Roadworks", until: 500 };
  original.work = { kind: "Roadside repair", left: 75, minutes: 75 };
  tick(1);
  assert.equal(extra.call, original.work.call);
  assert.equal(extra.base, 0);
  deleteRoute(0);
  assert.equal(state.buses.length, 3);
  assert(state.buses.every((b) => b.r === -1 && !b.rescue));
  const legacy = structuredClone(state);
  legacy.buses = legacy.buses.slice(0, 1);
  legacy.buses[0].base = legacy.buses[0].terminal = 0;
  startRegion(regions[0], "resume", legacy);
  assert.equal(state.buses.length, 1);
  assert.equal(state.buses[0].base, undefined);
  assert.equal(state.buses[0].terminal, undefined);
}
console.log(
  "Purchased spares, terminal rescue capacity, closed bases and old saves passed",
);

{
  const { buyIdle, setBase, rescueTeam, busPoint, responsePoint } =
    await import("./engine.js");
  startRegion(regions[0], "empty");
  invest(0, "terminal");
  invest(8, "terminal");
  buyIdle(1, 0);
  buyIdle(1, 0);
  buyIdle(0, 0);
  buyIdle(0, 0);
  const [hub, puri, first, second] = state.buses;
  assert(state.buses.every((b) => b.base == null));
  assert(setBase(hub, 0));
  assert(setBase(first, 8));
  assert(setBase(puri, 0));
  assert.equal(puri.terminal, undefined);
  assert.equal(puri.base, 0);
  assert(!setBase(first, 2));
  state.time = 1439;
  tick(1);
  assert.equal(first.base, 8);
  assert.equal(puri.base, 0);
  assert(setBase(puri, -1));
  assert.equal(puri.base, undefined);
  assert(setBase(puri, 8));
  startRegion(regions[0], "resume", structuredClone(state));
  assert.equal(state.buses.length, 4);
  assert(state.buses[2].pinned);
  assert.equal(state.buses[2].base, 8);
  state.nextEvent = Infinity;
  create([0, 1, 8], "Curve", 3, 0);
  deploy(0, 1, 0);
  const [a, b] = state.buses.slice(-2);
  for (const coach of [a, b]) {
    coach.at = 1;
    coach.t = 0.73;
    coach.load = Array.from({ length: coach === a ? 65 : 10 }, () => ({
      to: 8,
      dest: 8,
      origin: 0,
      paid: 0,
    }));
    coach.work = { kind: "Roadside repair", left: 75, minutes: 75 };
  }
  tick(1);
  const team = rescueTeam(a);
  assert.equal(team.length, 2);
  assert.equal(rescueTeam(b).length, 1);
  assert.notEqual(a.work.call, b.work.call);
  assert(!setBase(team[0], 0));
  assert(team.every((s) => s.base === 8));
  const crew = a.work.crew;
  assert.equal(crew.base, 0);
  assert(!crew.access);
  const bend = leg(regions[0], 0, 1).points[1];
  const d = Math.hypot(bend.x, bend.y);
  const location = responsePoint(crew, d / crew.km);
  close(location.x, bend.x);
  close(location.y, bend.y);
  close(responsePoint(crew, 1).x, busPoint(a).x);
  close(responsePoint(crew, 1).y, busPoint(a).y);
  tick(1);
  assert.equal(rescueTeam(a).length, 2);
  assert.equal(state.buses.filter((s) => s.r === -1).length, 1);
}
console.log(
  "Manual basing, manual moves, concurrent rescues and response tracks passed",
);

{
  const { festivalOptions, chooseFestival, festivalWave } =
    await import("./engine.js");
  const hosts = new Set();
  for (const r of regions) {
    startRegion(r, "empty");
    assert.equal(festivalOptions().length, 9);
    for (let i = 3; i < 9; i++) {
      assert(chooseFestival(i));
      const offer = festival();
      assert(offer.dest > 0 && cities[offer.dest].size <= 2);
      hosts.add(offer.place);
      assert(offer.story && offer.format.tip);
      acceptFestival(i % 2 === 0);
      assert.equal(
        state.challenge.goal,
        offer.format.goals[i % 2 === 0 ? 1 : 0],
      );
      assert(!chooseFestival(0));
      startRegion(r, "resume", structuredClone(state));
      assert.equal(festival().place, offer.place);
      state.time = state.challenge.end;
      nextFestival();
    }
    // An old three-event save at round 4 must retain the second host.
    chooseFestival(1);
    acceptFestival(false);
    const place = festival().place;
    delete state.challenge.kind;
    state.round = 4;
    startRegion(r, "resume", structuredClone(state));
    assert.equal(festival().place, place);
  }
  assert.equal(hosts.size, 36);
  assert(festivalWave("farm", 105)[0] > festivalWave("farm", 120)[0]);
  assert.equal(festivalWave("craft", 75)[0], 0);
  assert.equal(festivalWave("craft", 90)[0], 14);
  assert.equal(festivalWave("sport", 15)[0], festivalWave("sport", 180)[0]);
  assert(festivalWave("sport", 180)[0] > festivalWave("sport", 240)[0]);
}
console.log(
  "36 local festivals, crowd patterns, goals and saved events passed",
);

{
  const { festivalBus, buyIdle, canMove, serviceDue } =
    await import("./engine.js");
  startRegion(regions[0], "empty");
  state.nextEvent = Infinity;
  tick(179);
  assert(!state.challenge);
  tick(1);
  assert.equal(festival().status, "live");
  assert.equal(festival().place, "Puri");
  assert.equal(festival().run.goal, 30);
  state.time = festival().run.end - 1;
  tick(1);
  assert(!state.challenge);
  assert.equal(festival().place, "Koraput");
  assert.equal(state.nextFest - state.time, 360);
  buyIdle(1, 0);
  buyIdle(0, 1);
  const first = state.buses[0];
  assert(festivalBus(first));
  assert(!canMove(first));
  assert(festivalBus(first));
  assert(canMove(first));
  assert(festivalBus(first));
  startRegion(regions[0], "resume", structuredClone(state));
  state.nextEvent = Infinity;
  state.time = state.nextFest - 1;
  const [a, b] = state.buses;
  assert.equal(a.r, -1);
  tick(1);
  assert.equal(a.r, 0);
  assert.equal(state.routes[0].special, state.challenge.end);
  assert.deepEqual(state.routes[0].stops, [0, festival().dest]);
  assert(festivalBus(b));
  assert.equal(b.r, a.r);
  assert.equal(state.routes.length, 1);
  const line = state.routes[0];
  create([0, 1], "Permanent", 0, 0);
  const permanent = state.routes[1];
  state.challenge.won = true;
  tick(1);
  assert.equal(a.r, 0);
  a.load = [{ dest: festival().dest, to: festival().dest, origin: 0 }];
  b.load = [];
  state.time = state.challenge.end - 1;
  tick(1);
  assert.equal(b.r, -1);
  assert.equal(a.pending, -1);
  a.t = 0.99999;
  tick(1);
  assert.equal(a.r, -1);
  assert(!a.special);
  assert.equal(state.routes.length, 1);
  assert.equal(state.routes[0], permanent);
  assert.equal(state.buses[2].r, 0);
  close(state.festivalLedger.revenue, line.revenue);
  close(state.festivalLedger.cost, line.cost);
  assert.equal(state.buses.length, 3);
  assert.equal(festival().place, "Konark");
}
console.log(
  "Automatic calendar, reservations, live extras, final drop-offs and P&L passed",
);
{
  const { buyIdle, festivalBus } = await import("./engine.js");
  startRegion(regions[0], "empty");
  state.nextEvent = Infinity;
  buyIdle(1, 1); // Use Express for the overnight storm.
  const b = state.buses[0];
  festivalBus(b);
  state.time = state.nextFest - 1;
  tick(1);
  const r = state.routes[0];
  state.time = state.challenge.end - 2;
  r.weather = { speed: 0, reason: "Thunderstorm", until: state.time + 90 };
  b.t = 0;
  b.load = [{ dest: 8, to: 8, origin: 0, paid: 50 }];
  tick(1);
  tick(2);
  assert(b.stuck);
  assert.equal(b.pending, -1);
  assert.equal(b.r, 0);
  r.weather.until = state.time + 1;
  tick(1);
  b.t = 0.999;
  tick(2);
  assert.equal(b.r, -1);
  assert.equal(state.routes.length, 0);
}
console.log("Delayed festival return after a thunderstorm passed");

{
  const sim = await import("./engine.js");
  const step = (mins, roll = 0.99) => {
    const original = Math.random;
    try {
      Math.random = () => roll;
      tick(mins);
    } finally {
      Math.random = original;
    }
  };
  startRegion(regions[0], "empty");
  state.nextEvent = Infinity;
  create([0, 1, 2, 3], "Two sides", 1, 0);
  deploy(0, 1, 0, 3);
  deploy(0, 1, 0, 1);
  const line = state.routes[0];
  line.weather = { reason: "Thunderstorm", speed: 0, until: 590, block: 1 };
  const [left, right, beyond] = state.buses;
  left.load = [
    { to: 1, dest: 1, origin: 0, paid: 30 },
    { to: 3, dest: 3, origin: 0, paid: 100 },
  ];
  right.load = [{ to: 0, dest: 0, origin: 3, paid: 100 }];
  beyond.load = [{ to: 2, dest: 2, origin: 1, paid: 30 }];
  line.revenue = 260;
  left.t = right.t = beyond.t = 0.9999;
  step(1);
  assert.equal(left.at, 1);
  assert.equal(right.at, 2);
  assert(left.stuck && right.stuck);
  assert(!beyond.stuck && beyond.at === 2);
  assert.equal(state.riders, 2);
  const fee = line.weather.fee;
  close(fee, Math.round((300 + 15 * line.weather.crew.km) * 100) / 100);
  close(line.disruptionCost, fee);
  close(125000 - state.cash, line.cost);
  step(60);
  close(line.disruptionCost, fee);
  assert(line.weatherLoss > 0 && line.weatherLoss < 100);
  close(line.weatherLoss, left.stuck.loss + right.stuck.loss);
  close(125000 - state.cash, line.cost + line.weatherLoss);
  const copy = structuredClone(state);
  startRegion(regions[0], "resume", copy);
  step(1);
  close(state.routes[0].disruptionCost, fee);
  close(state.routes[0].weatherLoss, line.weatherLoss);
  state.routes[0].weather.until = state.time + 1;
  step(1);
  assert(state.buses[0].t > 0 && state.buses[1].t > 0);
  assert(!state.buses[0].stuck && !state.buses[1].stuck);

  close(sim.fareLossRate(60), 0.5);
  close(sim.fareLossRate(120), 0.75);
  startRegion(regions[0], "empty");
  state.nextEvent = Infinity;
  create([0, 8], "Rescue P&L", 3, 0);
  const r = state.routes[0],
    b = state.buses[0];
  assert(invest(8, "terminal"));
  deploy(-1, 1, 0);
  assert(sim.setBase(state.buses[1], 8));
  assert(invest(0, "depot"));
  assert(invest(0, "charger"));
  assert.equal(sim.protection(r), 20);
  b.t = 0.94;
  b.km = 25024.9;
  b.sinceService = 14000;
  b.sinceService = 9000; // Still below the automatic service interval.
  b.load = Array.from({ length: 45 }, () => ({
    to: 8,
    dest: 8,
    origin: 0,
    paid: 100,
  }));
  r.revenue = 4500;
  const startCash = state.cash;
  step(1, 0);
  const spare = state.buses[1];
  assert(spare.rescue);
  const wait = spare.rescue.travel,
    van = b.work.crew.travel;
  assert(wait < van);
  step(wait + 0.001);
  assert.equal(b.incident.helped, 42);
  assert.equal(b.load.length, 3);
  const refund = (t) => Math.round(8000 * sim.fareLossRate(t)) / 100;
  close(b.incident.refund, 42 * refund(wait));
  step(van - wait);
  close(b.incident.refund, 42 * refund(wait) + 3 * refund(van));
  const service = sim.serviceResults();
  assert.equal(service.spares.jobs, 1);
  assert.equal(service.maintenance.jobs, 1);
  assert(service.spares.fees > service.spares.costs);
  const margin = Object.values(service).reduce(
    (n, e) => n + e.fees - e.costs,
    0,
  );
  close(state.cash, startCash + r.revenue - 4500 - r.cost + margin);
  deploy(-1, 4, 0);
  const ev = state.buses.at(-1);
  ev.range = 100;
  const cash = state.cash;
  assert(chargeIdle(ev));
  assert.equal(sim.serviceResults().charging.fees, 520);
  close(cash - state.cash, 364);
  const book = sim.serviceResults();
  startRegion(regions[0], "resume", structuredClone(state));
  assert.deepEqual(sim.serviceResults(), book);
}
console.log(
  "Both sides of roadblocks, one dispatch fee, per-rider response waits and service P&L passed",
);

// All conventional models have a matching EV at the same passenger tariff.
{
  const { chargePerKm, bodyType, isElectric, forecast, dist } =
    await import("./engine.js");
  for (let m = 4; m < models.length; m++) {
    startRegion(regions[0], "empty");
    assert(isElectric(m));
    const base = m === 4 ? 1 : bodyType(m);
    close(models[m][4] + chargePerKm, models[base][4] / 2);
    if (m !== 4)
      assert.deepEqual(models[m].slice(1, 3), models[base].slice(1, 3));
    const km = dist(0, 8),
      ticket = ticketPrice(km, 0, m, 0);
    if (m !== 4) assert.equal(ticket, ticketPrice(km, 0, base, 0));
    const rider = { origin: 0, dest: 8, since: state.time, budget: 0 };
    state.towns[0].q.push(rider, { ...rider, prepaid: true, paid: 25 });
    create([0, 8], "Green service", m, 0);
    const line = state.routes[0],
      bus = state.buses[0];
    close(line.revenue, ticket * 1.15);
    close(line.evBonus, ticket * 0.15);
    close(onboardFares(bus), line.revenue + 25);
    close(bus.range, electricRange);
    const f = forecast(km, 0, [bus], 0, [0, 8]);
    close(
      f.profit,
      f.riders * ticket * 1.15 - tripCost([0, 8], m, 0).cost - km * chargePerKm,
    );
    tick(1);
    close(bus.range, electricRange - bus.km);
    assert(bus.km > 0);
  }
  startRegion(regions[0], "empty");
  create([0, 8], "Outage", 6, 0);
  deploy(-1, 5, 0);
  const idle = state.buses[1];
  idle.range = 90;
  assert(chargeIdle(idle));
  const left = idle.work.left;
  state.nextEvent = state.time;
  const saved = Math.random;
  try {
    Math.random = () => 0;
    tick(1);
  } finally {
    Math.random = saved;
  }
  assert(state.towns[0].outage && !state.towns[0].closed);
  assert.equal(idle.work.left, left);
  assert(state.buses[0].km > 0);
  startRegion(regions[0], "resume", structuredClone(state));
  const [bus, parked] = state.buses;
  bus.range = 0;
  tick(1);
  assert(bus.powerWait && !bus.work);
  assert(invest(8, "charger"));
  tick(1);
  assert.equal(bus.work.crew.base, 8);
  assert(!bus.powerWait);
  assert.equal(parked.range, 90);
  const bill = state.idleCost;
  tick(state.towns[0].outage.until - state.time);
  assert(!state.towns[0].outage);
  assert.equal(parked.work.left, left);
  tick(left);
  close(parked.range, electricRange);
  close(state.idleCost, bill);
  console.log(
    "EV costs, one-time bonuses, outage recovery and mobile charging passed",
  );
}

// Newly opened destinations stay open, and untapped regions do not decay.
{
  const {
    openCities,
    available,
    hostOpen,
    dist,
    chooseFestival,
    cities,
    sourceType,
  } = await import("./engine.js");
  for (const region of regions) {
    startRegion(region, "growth");
    const initial = openCities();
    assert.equal(initial.length, 6);
    assert.equal(initial[0].id, 0);
    assert.equal(new Set(initial.map((c) => c.type)).size, 3);
    assert(available(festival().dest));
    const hidden = cities.find((c) => !available(c.id)).id;
    const oldDev = state.towns[hidden].dev;
    assert.equal(create([0, hidden], "Locked", 1, 0), false);
    assert.equal(invest(hidden, "terminal"), false);
    assert.equal(
      chooseFestival(
        Array.from({ length: 9 }, (_, i) => i).find((i) => !hostOpen(i)),
      ),
      false,
    );
    tick(360);
    assert.equal(openCities().length, 6);
    assert.equal(state.towns[hidden].dev, oldDev);
    const grow = () => {
      state.towns[0].qualified = growthGoal(0);
      tick(360);
    };
    grow();
    const first = state.expansion.latest;
    assert.equal(first.parent, 0);
    assert.equal(openCities().length, 7);
    assert(
      cities.every(
        (c) => available(c.id) || dist(0, c.id) >= dist(0, first.id),
      ),
    );
    grow();
    assert.equal(openCities().length, 7);
    assert.equal(state.expansion.progress, 1);
    const copy = structuredClone(state);
    startRegion(region, "resume", copy);
    assert.equal(state.expansion.progress, 1);
    assert(available(first.id));
    for (
      let i = 0;
      i < 4 * cities.length && openCities().length < cities.length;
      i++
    ) {
      grow();
      assert(available(festival().dest));
    }
    assert.equal(openCities().length, cities.length);
    resetGame();
    assert.equal(openCities().length, 6);
    assert.equal(state.expansion.latest, null);
    // A real first route can reach the review target without edited demand.
    const dest = initial.find((c) => c.id && c.type === sourceType(0));
    const saved = Math.random;
    try {
      Math.random = () => 0.35;
      create([0, dest.id], "First", 1, 0);
      for (let i = 0; i < 720; i++) tick(1);
      assert(state.expansion.latest, region.id);
    } finally {
      Math.random = saved;
    }
  }
  startRegion(regions[0], "empty");
  const old = structuredClone(state);
  delete old.expansion;
  startRegion(regions[0], "resume", old);
  assert.equal(openCities().length, cities.length);
}
console.log(
  "Six regional starts, development unlocks, full expansion, reset and legacy saves passed",
);

// Network dispatch compares willing, paid queues instead of route list order.
{
  const { appointManager, launchCandidate, setGrowth, openCities, available } =
    await import("./engine.js");
  startRegion(regions[0], "empty");
  create([0, 1], "Short", 1, 0);
  create([0, 8], "Coast", 1, 0);
  const queue = (dest, n, budget = 0) => {
    for (let i = 0; i < n; i++)
      state.towns[0].q.push({ dest, origin: 0, budget, since: state.time });
  };
  queue(1, 50, 100);
  queue(8, 22);
  deploy(-1, 5, 0);
  const spare = state.buses.at(-1);
  const before = state.cash;
  reviewOperations();
  assert.equal(spare.r, -1);
  state.manager.reserve = true;
  appointManager(1, true);
  reviewOperations();
  assert.equal(spare.r, -1);
  state.manager.reserve = false;
  appointManager(1, false);
  reviewOperations();
  assert.equal(spare.r, -1);
  appointManager(1, true);
  reviewOperations();
  assert.equal(spare.r, 1);
  assert.equal(spare.load.length, 22);
  assert.equal(state.buses.length, 3);
  close(state.cash, before + state.routes[1].revenue);
  assert.equal(state.manager.log[0].route, "Coast");
  state.towns[0].q = [];
  spare.load.splice(1);
  reviewOperations();
  state.time += 45;
  reviewOperations();
  assert.equal(spare.r, 1);
  assert.equal(spare.pending, undefined);
  state.time += 45;
  state.buses[1].load = Array.from({ length: 2 }, () => ({
    to: 8,
    dest: 8,
    origin: 0,
  }));
  reviewOperations();
  assert.equal(spare.pending, -1);
  assert.equal(state.buses[1].pending, undefined);
  spare.t = 0.99;
  tick(60);
  assert.equal(spare.r, -1);
  assert.equal(launchCandidate([0, 8], 0), spare);
  spare.pinned = true;
  assert.equal(launchCandidate([0, 8], 0), undefined);
  appointManager(1, false);
  assert.equal(state.routes[1].manager.enabled, false);
  startRegion(regions[0], "growth");
  setGrowth(false);
  assert.equal(openCities().length, cities.length);
  create([0, 2], "Keep", 1, 0);
  assert(invest(3, "depot"));
  setGrowth(true);
  assert(available(2) && available(3) && !available(25));
  assert.deepEqual(state.routes[0].stops, [0, 2]);
  appointManager(0, true);
  reviewOperations();
  startRegion(regions[0], "resume", structuredClone(state));
  assert(state.routes[0].manager.enabled && state.expansion);
  assert(available(3) && !available(25));
  console.log(
    "Route manager dispatch, reserved capacity, manual exclusions, quiet returns and map settings passed",
  );
}

{
  const { appointManager, managedLaunch } = await import("./engine.js");
  startRegion(regions[0], "growth");
  const initial = state.cash;
  assert(managedLaunch([0, 8], "Beach", 0));
  assert.equal(state.routes.length, 1);
  assert.equal(state.buses.length, 0);
  close(state.cash, initial - permit([0, 8]));
  deploy(-1, 6, 0);
  const ev = state.buses[0];
  ev.range = 0;
  ev.lastRoute = 0;
  state.routes[0].revenue = 1000;
  reviewOperations();
  assert(!ev.work);
  const finance = await import("./engine.js");
  finance.fundEngineering(800);
  state.towns[0].outage = { until: state.time + 10 };
  reviewOperations();
  assert(!ev.work);
  delete state.towns[0].outage;
  reviewOperations();
  assert.equal(ev.work.kind, "Fast charge");
  reviewOperations();
  close(finance.treasury().total, initial - permit([0, 8]) - 720);
  tick(40);
  reviewOperations();
  assert.equal(ev.r, 0);
  assert.equal(state.buses.length, 1);
  deploy(-1, 1, 0);
  assert(managedLaunch([0, 1], "Twin cities", 0));
  assert.equal(state.buses[1].r, 1);
  assert.equal(state.manager.log[0].route, "Twin cities");
  console.log(
    "Managed launch, permit-only routes, idle EV charging and recovery passed",
  );
}

{
  const {
    companyBoard,
    approveProjects,
    fundEngineering,
    engineeringThreshold,
    engineering,
    managerReview,
    appointManager,
    invest,
  } = await import("./engine.js");
  startRegion(regions[0], "empty");
  create([0, 8], "Coast", 4, 1);
  create([0, 8, 9], "Connector", 4, 1);
  state.buses[0].accidents = 1;
  for (const [r, line] of state.routes.entries()) {
    appointManager(r, true);
    line.manager.traffic[8] = 90;
    line.revenue = 90000;
    Object.assign(line.manager, {
      source: "both",
      sell: true,
      budget: 99999,
      infra: true,
    });
  }
  const cash = state.cash;
  state.towns[0].q = Array.from({ length: 90 }, () => ({
    dest: 8,
    since: state.time - 75,
    budget: 0,
  }));
  for (let i = 0; i < 4; i++) {
    reviewOperations();
    state.time += 15;
  }
  assert.equal(state.buses.length, 2);
  assert.equal(state.cash, cash);
  assert(!state.towns[8].assets?.cafe);
  assert.equal(managerReview(0).quality, 0);
  assert.equal(companyBoard().facilities.length, 0);
  state.time += 720;
  state.towns[8].activity = [{ slot: 3, paid: 180, electric: 1000 }];
  const board = companyBoard();
  const cafe = board.facilities.find((p) => p.key === "cafe");
  assert.deepEqual(cafe.lines, [0, 1]);
  assert(board.projects.every((p) => p.unit));
  assert.equal(approveProjects(cafe.code), 0);
  const unit = board.projects.find((p) => p.unit);
  assert(unit);
  state.manager.floor = cash - 2000;
  assert.equal(fundEngineering(5000), 2000);
  assert.equal(state.cash, cash - 2000);
  state.manager.floor = 0;
  const cost = board.need;
  assert.equal(fundEngineering(cost - 2000), cost - 2000);
  assert.equal(state.cash, cash - cost);
  assert(state.towns[8].assets.cafe);
  assert(!state.towns[8].assets.charger);
  assert(board.held.some((p) => p.key === "charger"));
  assert.equal(state.manager.maintenance, board.buffer);
  assert(!state.towns[unit.id].units?.[unit.key]);
  assert(approveProjects(unit.code));
  const t = state.towns[unit.id];
  assert(t.units[unit.key]);
  assert.equal(approveProjects(unit.code), 0);
  const prior = engineering().skill;
  state.time += 7200;
  reviewOperations();
  assert.equal(t.units[unit.key].last, state.time);
  assert.equal(state.towns[8].inspected.cafe, state.time);
  assert(state.manager.maintenance < 0);
  fundEngineering(companyBoard().need);
  assert.equal(t.units[unit.key].last, state.time);
  assert.equal(state.manager.jobs, 1);
  state.manager.jobs += 12;
  assert(engineering().skill > prior);
  assert(engineeringThreshold(state.buses[0]) > 30);
  const save = structuredClone(state);
  startRegion(regions[0], "resume", save);
  assert.equal(state.routes[0].manager.source, undefined);
  assert(state.routes[0].manager.allowance > 0);
  assert(engineering().spent >= cost - board.pettyNeed - board.buffer + 1060);
  assert.equal(state.manager.jobs, 13);
  const old = structuredClone(state);
  delete old.routes[0].manager;
  old.manager = { enabled: true, reserve: true, log: [] };
  startRegion(regions[0], "resume", old);
  assert(state.routes[0].manager.enabled);
  assert(state.manager.reserve);
  console.log(
    "CEO approval gates, pooled requests, VP reviews, maintenance and save migration passed",
  );
}
{
  const { appointManager, fundEngineering, companyBoard } =
    await import("./engine.js");
  const approach = (s, n, stop = 6, wait = 0, managed = true) => {
    startRegion(regions[0], "empty");
    create([0, stop, 7], "Coast", 1, s);
    appointManager(0, managed);
    const b = state.buses[0];
    b.t = 0.999;
    state.towns[stop].q = Array.from({ length: n }, () => ({
      since: state.time - wait,
      origin: stop,
      dest: 7,
      budget: 0,
    }));
    return b;
  };
  let b = approach(1, 4);
  deploy(0, 1, 0);
  tick(1);
  assert.equal(b.load.length, 0);
  assert.equal(state.routes[0].manager.skips, 1);
  assert.equal(state.towns[6].q.length, 4);
  state.buses[1].t = 0.999;
  tick(1);
  assert.equal(state.buses[1].load.length, 4);
  for (const [service, n, stop, wait, boards] of [
    [0, 1, 6, 0, 1],
    [1, 5, 6, 0, 5],
    [1, 1, 1, 0, 1],
    [1, 1, 9, 0, 0],
    [2, 8, 6, 0, 0],
    [2, 1, 9, 0, 1],
    [2, 1, 6, 60, 1],
    [3, 1, 6, 0, 1],
  ]) {
    b = approach(service, n, stop, wait, false);
    tick(1);
    assert.equal(b.load.length, boards);
    assert.equal(state.towns[stop].q.length, n - boards);
    assert.equal(state.routes[0].revenue > 0, boards > 0);
  }
  b = approach(2, 0);
  b.load.push({ to: 6, dest: 6, origin: 0, paid: 12 });
  tick(1);
  assert.equal(b.load.length, 0);
  assert.equal(state.towns[6].served, 1);
  b = approach(2, 1);
  state.towns[6].transfer = true;
  tick(1);
  assert.equal(b.load.length, 1);
  b = approach(1, 1);
  state.routes[0].manager.skip = false;
  tick(1);
  assert.equal(b.load.length, 1);
  startRegion(regions[0], "empty");
  create([0, 1], "Coast", 1, 0);
  const line = state.routes[0];
  appointManager(0, true);

  line.manager.traffic[1] = 90;
  state.nextEvent = state.nextFest = 2600;
  state.time = 1800;
  state.towns[1].activity = [{ slot: 5, paid: 90 }];
  line.revenue = 11000;
  line.cost = 1000;
  reviewOperations();
  assert(!state.towns[1].assets?.cafe);
  fundEngineering(companyBoard().need);
  assert(state.towns[1].assets.cafe);
  state.towns[0].q = Array.from({ length: 40 }, () => ({
    dest: 1,
    origin: 0,
    budget: 0,
    since: state.time,
  }));
  state.buses[0].delay = 1;
  tick(1);
  assert.equal(state.buses[0].s, 2);
  console.log(
    "Mixed-service pickups, drop-offs, wait guarantee, facilities and service optimization passed",
  );
}
{
  const { setCall, callPlan, appointManager } = await import("./engine.js");
  startRegion(regions[0], "empty");
  create([0, 6, 7, 8], "Mixed", 1, 1);
  deploy(0, 1, 0);
  const [fast, local] = state.buses;
  const rider = (origin, dest) => ({
    origin,
    dest,
    since: state.time,
    budget: 0,
  });
  assert.equal(callPlan(fast).get(6), "");
  assert.equal(callPlan(local).get(6), "All stops");
  assert(!setCall(fast, 0, "skip"));
  assert(!setCall(fast, 8, "skip"));
  assert(!setCall(fast, 9, "stop"));
  assert(setCall(fast, 6, "stop"));
  assert(setCall(fast, 7, "skip"));
  assert.equal(callPlan(fast).get(7), "");
  assert.equal(callPlan(local).get(7), "All stops");
  state.towns[6].q.push(rider(6, 7), rider(6, 8));
  fast.t = 0.999;
  tick(1);
  assert.deepEqual(
    fast.load.map((p) => p.dest),
    [8],
  );
  assert.equal(state.towns[6].q[0].dest, 7);
  state.towns[7].q.push(rider(7, 8));
  fast.t = 0.999;
  tick(1);
  assert.equal(state.towns[7].visits, 0);
  assert.equal(state.towns[7].q.length, 1);
  assert.equal(callPlan(fast).get(6), "Always stop");
  appointManager(0, true);
  state.routes[0].manager.skip = false;
  assert.equal(callPlan(fast).get(7), "");
  startRegion(regions[0], "resume", structuredClone(state));
  const saved = state.buses[0];
  assert.equal(callPlan(saved).get(7), "");
  assert(setCall(saved, 7, "auto"));
  assert.equal(callPlan(saved).get(7), "All stops");
  assert(editRoute(0, [0, 7, 8]));
  assert(!saved.calls[6]);
  startRegion(regions[0], "empty");
  state.towns[0].q.push(rider(0, 6));
  create([0, 6, 7], "Local", 1, 0);
  const b = state.buses[0];
  assert(setCall(b, 6, "skip"));
  assert.equal(callPlan(b).get(6), "Drop-off");
  state.towns[6].q.push(rider(6, 7));
  b.t = 0.999;
  tick(1);
  assert.equal(state.towns[6].served, 1);
  assert.equal(b.load.length, 0);
  assert.equal(state.towns[6].q.length, 1);
  state.towns[6].transfer = true;
  assert.equal(callPlan(b).get(6), "Connection");
  assert(!setCall(b, 6, "skip"));
  assert(detach(b));
  assert(!b.calls);
  console.log(
    "Per-bus stop plans, booking protection, required calls, persistence and reassignment passed",
  );
}
{
  const {
    appointManager,
    setReserve,
    routeSpares,
    rescueTeam,
    setBase,
    launchCandidate,
  } = await import("./engine.js");
  startRegion(regions[0], "empty");
  invest(0, "terminal");
  invest(1, "terminal");
  assert.equal(state.buses.length, 0);
  create([0, 1, 2, 3], "North", 1, 0);
  create([0, 6, 7], "South", 1, 0);

  for (let i = 0; i < 4; i++) deploy(-1, 1, 0);
  const pinned = state.buses.at(-1);
  assert(setBase(pinned, 0));
  appointManager(0, true);
  appointManager(1, true);
  assert.equal(routeSpares(0).length, 0);
  assert(state.buses.slice(2, -1).every((b) => b.base == null));
  setReserve(-1, true);
  assert.equal(routeSpares(0).length, 2);
  assert.equal(routeSpares(1).length, 1);
  assert.equal(pinned.reserveRoute, undefined);
  assert.equal(launchCandidate([0, 1], 0), undefined);
  const team = routeSpares(0);
  assert.notEqual(team[0].base, team[1].base);
  assert(team.every((b) => state.routes[0].stops.includes(b.base)));
  const closed = team.find((b) => b.base !== 0).base;
  state.towns[closed].closed = { reason: "Roadworks", until: state.time + 60 };
  tick(1);
  assert(routeSpares(0).every((b) => b.base !== closed));
  delete state.towns[closed].closed;
  setReserve(0, false);
  assert.equal(routeSpares(0).length, 0);
  // Released coaches on the road complete their current leg before reassignment.
  assert.equal(routeSpares(1).length, 1);
  assert.equal(launchCandidate([0, 1], 0), undefined);
  deleteRoute(0);
  assert.equal(routeSpares(0).length, 2);
  assert.equal(routeSpares(1).length, 0);
  appointManager(0, false);
  assert(
    state.buses
      .filter((b) => b.r === -1 && !b.pinned)
      .every((b) => b.base == null && b.reserveRoute == null),
  );
  assert.equal(pinned.base, 0);
  startRegion(regions[0], "empty");
  create([0, 8], "Seaside", 3, 0);
  for (let n = 0; n < 3; n++) deploy(-1, 1, 0);
  setReserve(0, true);
  assert.equal(routeSpares(0).length, 0);
  appointManager(0, true);
  assert.deepEqual(new Set(routeSpares(0).map((b) => b.base)), new Set([0, 8]));
  const moving = routeSpares(0).find((b) => b.duty);
  assert.equal(moving.duty, "position");
  moving.t = 0.999;
  tick(1);
  assert.equal(moving.r, -1);
  const bus = state.buses[0];
  bus.t = 0.9;
  bus.load = Array.from({ length: 20 }, () => ({
    origin: 0,
    to: 8,
    dest: 8,
    paid: 10,
  }));
  bus.work = { kind: "Roadside repair", minutes: 75, left: 75 };
  tick(1);
  assert.equal(rescueTeam(bus).length, 1);
  assert.equal(rescueTeam(bus)[0].base, 8);
  reviewOperations();
  assert.equal(routeSpares(0).length, 2);
  assert.equal(routeSpares(0).filter((b) => b.r < 0).length, 1);
  startRegion(regions[0], "resume", structuredClone(state));
  assert.equal(routeSpares(0).length, 2);
  setReserve(0, false);
  assert.equal(routeSpares(0).length, 0);
  assert.equal(rescueTeam(state.buses[0])[0].base, 8);
  console.log(
    "Opt-in route spare limits, fair allocation, closed stops, fastest rescue, saves and release passed",
  );
}
{
  const {
    appointManager,
    setReserve,
    routeSpares,
    busPoint,
    position,
    emptyRun,
  } = await import("./engine.js");
  const original = Math.random;
  try {
    Math.random = () => 0.9;
    const start = (stops = [0, 8], model = 1) => {
      startRegion(regions[0], "empty");
      state.nextEvent = state.nextFest = Infinity;
      create(stops, "Commuter", 1, 0);
      deploy(-1, model, 0);
      deploy(-1, model, 0);
      setReserve(0, true);
      appointManager(0, true);
      return state.routes[0];
    };
    let line = start([0, 1, 2], 4);
    let moving = routeSpares(0).find((b) => b.duty);
    const startCash = state.cash;
    assert.equal(moving.duty, "position");
    assert.deepEqual(position(moving), [0, 1]);
    const originalPoint = busPoint(moving);
    tick(3);
    assert.notDeepEqual(busPoint(moving), originalPoint);
    assert(moving.km > 0 && moving.positionCost > 0);
    close(moving.range, 360 - moving.km);
    close(moving.sinceService, moving.km);
    close(moving.positionKm, moving.km);
    close(state.cash, startCash - line.cost);
    assert.equal(line.revenue, 0);
    const mid = busPoint(moving);
    startRegion(regions[0], "resume", structuredClone(state));
    line = state.routes[0];
    moving = routeSpares(0).find((b) => b.duty);
    assert.deepEqual(busPoint(moving), mid);
    const destination = moving.base;
    for (let i = 0; i < 200 && moving.duty; i++) tick(1);
    assert.equal(moving.parked, destination);
    assert.equal(moving.r, -1);
    const trip = line.stops.slice(0, line.stops.indexOf(destination) + 1);
    close(moving.positionKm, lengthOf(trip));
    const expected = tripCost(trip, 4, 0);
    close(
      moving.positionCost,
      expected.cost - (expected.minutes * crewHourly) / 60,
    );

    line = start();
    const bus = state.buses[0],
      spare = routeSpares(0).find((b) => b.base === 0);
    const riders = (n, dest = 8, origin = 0) =>
      Array.from({ length: n }, () => ({
        dest,
        origin,
        budget: 0,
        since: state.time,
      }));
    bus.load = riders(32).map((p) => ({ ...p, to: 8, paid: 0 }));
    state.towns[0].q = riders(8);
    tick(4);
    assert.equal(spare.r, -1);
    tick(1);
    assert.equal(spare.duty, "extra");
    assert.equal(spare.load.length, 8);
    assert.equal(state.towns[0].q.length, 0);
    assert.equal(line.extraRuns, 1);
    assert.equal(line.revenue, 8 * ticketPrice(lengthOf([0, 8]), 0, 1, 0));
    assert.equal(routeSpares(0).length, 2);
    spare.t = 0.999;
    tick(1);
    assert.equal(spare.load.length, 0);
    assert(emptyRun(spare));
    assert.equal(spare.dir, -1);
    assert.equal(spare.target, 0);
    const cash = state.cash;
    tick(1);
    assert(state.cash < cash);
    assert(spare.positionKm > 0);
    spare.t = 0.999;
    tick(1);
    assert.equal(spare.r, -1);
    assert.equal(spare.parked, 0);
    assert.equal(spare.duty, undefined);

    // A short approach cannot earn a fare until arrival.
    line = start([0, 1, 2], 2);
    routeSpares(0).find((b) => b.base === 1).t = 0.999;
    tick(1);
    const pickup = routeSpares(0).find((b) => b.r === -1);
    assert(pickup);
    const target = pickup.base === 0 ? 1 : 0;
    state.buses[0].load = riders(40, 2).map((p) => ({ ...p, to: 2, paid: 0 }));
    state.towns[target].q = riders(5, 2, target);
    for (const p of state.towns[target].q) p.since--;
    tick(5);
    assert.equal(pickup.duty, "pickup");
    assert.equal(line.revenue, 0);
    assert.equal(pickup.load.length, 0);
    const beforeClosure = structuredClone(state);
    pickup.t = 0.999;
    tick(1);
    assert.equal(pickup.duty, "extra");
    assert.equal(pickup.load.length, 5);
    assert(line.revenue > 0);
    startRegion(regions[0], "resume", beforeClosure);
    const returning = routeSpares(0).find((b) => b.duty === "pickup");
    const previous = busPoint(returning);
    state.towns[target].closed = {
      reason: "Roadworks",
      until: state.time + 60,
    };
    tick(0.001);
    assert.equal(returning.duty, "position");
    const reversed = busPoint(returning);
    assert(Math.hypot(previous.x - reversed.x, previous.y - reversed.y) < 0.01);
    assert.equal(state.routes[0].revenue, 0);
    console.log(
      "Positioning distance, costs, EV range, saved motion, peak pickup and return to base passed",
    );
  } finally {
    Math.random = original;
  }
}

{
  const { offDuty, headway } = await import("./engine.js");
  startRegion(regions[0], "empty");
  state.nextEvent = state.nextFest = Infinity;
  state.time = 1079;
  create([0, 1, 2], "Day line", 1, 0);
  const local = state.buses[0];
  local.t = 0.99999;
  local.load = [{ origin: 0, dest: 2, to: 2, paid: 70, since: 1078 }];
  assert(!offDuty(local));
  tick(1);
  assert(offDuty(local));
  assert.equal(local.at, 1);
  assert.equal(local.t, 0);
  assert.equal(local.load.length, 0);
  assert(state.towns[1].q.some((p) => p.prepaid && p.paid === 70));
  assert.equal(headway(0), 0);
  const before = [local.km, local.net, state.routes[0].cost];
  tick(5);
  assert.deepEqual([local.km, local.net, state.routes[0].cost], before);
  for (const service of [1, 2, 3]) create([0, 3], "Overnight", 1, service);
  tick(1);
  for (const b of state.buses.slice(1)) assert(b.km > 0);
  state.time = 1799;
  state.towns[1].q = state.towns[1].q.filter((p) => p.prepaid);
  local.load = []; // Isolate the transfer from fresh rush-hour fares.
  state.towns[1].q = Array.from({ length: models[local.m][1] }, () => ({
    ...state.towns[1].q[0],
  }));
  const revenue = state.routes[0].revenue;
  tick(1);
  assert(!offDuty(local));
  assert(local.t > 0 && local.load.some((p) => p.paid === 70));
  assert.equal(state.routes[0].revenue, revenue);
}
console.log(
  "Local closing, paid transfers, sunrise restart and overnight services passed",
);

{
  const sim = await import("./engine.js");
  startRegion(regions[0], "empty");
  state.nextEvent = state.nextFest = Infinity;
  create([0, 8], "Harbour", 1, 1);
  const bus = state.buses[0];
  assert.equal(sim.engineeringThreshold(bus), 30);
  bus.km = 100000;
  bus.sinceService = 7200;
  assert.equal(sim.condition(bus), 31);
  assert(!sim.due(bus));
  bus.sinceService = 7500;
  assert.equal(sim.condition(bus), 30);
  assert(sim.due(bus));
  assert.deepEqual(sim.fleetRequests(), []);
  sim.appointManager(0, true);
  sim.setReserve(0, true);
  const need = () => sim.fleetRequests()[0];
  tick(1);
  assert.equal(bus.work.kind, "Workshop");
  assert.equal(need().workshop, 1);
  assert.equal(need().spares, 1);
  assert.equal(need().total, 2);
  state.time = 1350;
  deploy(-1, 1, 0);
  const spare = state.buses[1];
  tick(1);
  assert.equal(spare.r, 0);
  assert(spare.relief);
  assert.equal(spare.s, 1);
  assert.equal(need().workshop, 0);
  assert.equal(need().total, 1);
  bus.work.left = 1;
  tick(1);
  assert.equal(spare.r, -1);
  assert.equal(spare.s, 0);
  spare.schedule = null;
  bus.schedule = { mode: "km", value: 5000 };
  startRegion(regions[0], "resume", structuredClone(state));
  assert(
    state.buses.every(
      (b) => b.schedule === undefined && sim.engineeringThreshold(b) >= 30,
    ),
  );
  startRegion(regions[0], "empty");
  create([0, 8], "Coast", 1, 0);
  create([0, 1], "North", 1, 1);
  sim.setReserve(-1, true);
  sim.appointManager(0, true);
  sim.appointManager(1, true);
  const total = () => sim.fleetRequests().reduce((n, x) => n + x.total, 0);
  assert.equal(total(), 4);
  deploy(-1, 1, 1);
  assert.equal(total(), 3);
  state.towns[0].q = Array.from({ length: 84 }, () => ({
    dest: 8,
    since: 360,
    budget: 0,
  }));
  assert.equal(need().regular, 2);
  assert.equal(total(), 5);
  sim.appointManager(1, false);
  assert.equal(total(), 3);
  sim.setReserve(0, false);
  assert.equal(total(), 1);
  deploy(-1, 1, 0);
  assert.equal(total(), 0);
  state.time = 1200;
  assert.equal(need().regular, 0);
}
console.log(
  "Default maintenance, temporary Express cover, VP policy migration and net fleet requests passed",
);

{
  const { appointManager, setReserve, buyRequests, requestQuote } =
    await import("./engine.js");
  startRegion(regions[0], "empty");
  create([0, 8], "Coast", 1, 1);
  create([0, 1], "Hill", 1, 1);
  setReserve(-1, true);
  appointManager(0, true);
  appointManager(1, true);
  state.manager.floor = 10000;
  state.cash = 73999;
  assert.equal(requestQuote(-1, 1).requested, 4);
  assert.equal(buyRequests(1, 1, 2), 1);
  assert.equal(state.cash, 41999);
  assert.equal(state.buses.at(-1).reserveRoute, 1);
  assert.equal(buyRequests(0, 1, 2), 0);
  state.cash++;
  assert.equal(buyRequests(1, 1, 2), 1);
  assert.equal(state.cash, 10000);
  assert.equal(requestQuote(1, 1).requested, 0);
  state.cash = 200000;
  assert.equal(buyRequests(1, 1, 2), 0);
  assert.equal(buyRequests(-1, 1, 2, 1), 1);
  assert.equal(buyRequests(-1, 1, 2), 1);
  assert.equal(buyRequests(-1, 1, 2), 0);
  assert.equal(state.cash, 136000);
  assert.equal(state.buses.length, 6);
  assert(state.buses.slice(2).every((b) => b.s === 2 && b.m === 1));
}
console.log(
  "Bulk requests, partial orders, cash floor and stale quotes passed",
);

{
  const {
    appointManager,
    setReserve,
    usedRequestQuote,
    buyUsedRequests,
    listings,
    condition,
  } = await import("./engine.js");
  startRegion(regions[0], "empty");
  create([0, 8], "Coast", 1, 1);
  setReserve(0, true);
  appointManager(0, true);
  assert.equal(usedRequestQuote(-1, 2, 100).count, 0);
  assert.equal(usedRequestQuote(-1, 2, 70, 0).count, 0);
  assert.equal(usedRequestQuote(0, 2, NaN).count, 0);
  const stock = listings().length;
  const best = usedRequestQuote(0, 2, 70, 22000);
  // The healthiest listing alone would leave too little cash for another.
  assert.deepEqual(
    best.offers.map((o) => o.health),
    [84, 78],
  );
  assert.equal(usedRequestQuote(0, 1, 70, 50000).offers[0].health, 88);
  assert.equal(usedRequestQuote(0, 2, 84).count, 2);
  state.cash = best.cost + 1000;
  state.manager.floor = 1001;
  assert.equal(buyUsedRequests(0, 1, 2, 70, 50000, best.selection), 0);
  assert.equal(state.sold.length, 0);
  state.manager.floor = 1000;
  assert.equal(buyUsedRequests(-1, 1, 2, 70, 50000, best.selection), 2);
  assert.equal(state.cash, 1000);
  assert.equal(listings().length, stock - 2);
  for (const [i, b] of state.buses.slice(1).entries()) {
    const o = best.offers[i];
    assert(b.used && b.s === 1 && b.reserveRoute === 0);
    assert.equal(b.km, o.km);
    assert.equal(b.repairs, o.repairs);
    assert.equal(condition(b), o.health);
  }
  assert.equal(buyUsedRequests(-1, 1, 2, 70, 50000, best.selection), 0);
}
console.log(
  "Used orders, condition ranking, stock, wear and cash limits passed",
);
{
  const { marketQuote, buyMarket, listings, condition } =
    await import("./engine.js");
  startRegion(regions[0], "empty");
  const stock = listings(),
    qty = [2, 1];
  assert(stock.filter((o) => o.m === 0).length >= 2);
  assert.equal(new Set(stock.map((o) => o.key)).size, stock.length);
  const q = marketQuote(qty, 0, 60000);
  assert.equal(q.count, 3);
  assert.equal(marketQuote(qty, 0, 10000).count, 1);
  assert.equal(marketQuote(qty, 100).count, 0);
  const before = state.cash;
  assert.equal(buyMarket(qty, 0, 60000, q.selection), 3);
  assert.equal(state.cash, before - q.cost);
  assert.equal(buyMarket(qty, 0, 60000, q.selection), 0);
  assert.equal(state.buses.filter((b) => b.m === 0).length, 2);
  assert(state.buses.every((b) => b.r === -1 && b.used));
  startRegion(regions[0], "resume", structuredClone(state));
  assert.equal(listings().length, stock.length - 3);
  state.time = 1440;
  assert(listings().every((o) => !stock.some((x) => x.key === o.key)));
  console.log(
    "Daily used counts, partial mixed checkout and unique inventory passed",
  );
}
{
  const { startRun, appointManager } = await import("./engine.js");
  startRegion(regions[0], "empty");
  create([0, 1, 2, 3], "Local", 1, 1);
  deploy(-1, 1, 0);
  let b = state.buses[1];
  assert(!startRun(b, 0, 1, 2, 1));
  assert(!startRun(b, 0, 0, 2, -1));
  state.towns[0].q = [1, 2, 3].map((dest) => ({ dest, since: 360, budget: 0 }));
  assert(startRun(b, 0, 0, 2, 2));
  assert(!b.load.some((p) => p.dest === 3));
  const arrive = () => {
    b.t = 0.99999;
    b.delay = 0;
    tick(0.1);
  };
  const visits = state.towns[1].visits;
  for (let round = 2; round; round--) {
    for (const stop of [1, 2, 1]) {
      arrive();
      assert.equal(b.at, stop);
      assert.equal(b.run.remaining, round);
      if (stop === 2) {
        startRegion(regions[0], "resume", structuredClone(state));
        b = state.buses[1];
        assert.deepEqual(b.run.calls, [1]);
      }
    }
    arrive();
  }
  assert.equal(state.towns[1].visits - visits, 4);
  assert.equal(b.r, -1);
  assert(!b.run);
  assert(startRun(b, 0, 3, 1, 0));
  for (const stop of [2, 1, 2, 3]) {
    arrive();
    assert.equal(b.at, stop);
  }
  assert.equal(b.run.remaining, null);
  startRegion(regions[0], "empty");
  create([0, 1, 2, 3], "Peak", 1, 0);
  deploy(-1, 1, 1);
  appointManager(0, true);
  state.towns[0].q = Array.from({ length: 70 }, () => ({
    dest: 1,
    since: 360,
    budget: 0,
  }));
  reviewOperations();
  const peak = state.buses[1];
  assert.equal(peak.run.high, 1);
  assert.equal(peak.run.remaining, 2);
  assert.equal(peak.load.length, 42);
  console.log("Round trips, return calls, resume and manager dispatch passed");
}
{
  const sim = await import("./engine.js");
  startRegion(regions[0], "empty");
  create([0, 1], "VP test", 1, 1);
  sim.appointManager(0, true);
  const line = state.routes[0],
    m = line.manager,
    b = state.buses[0];
  assert(sim.pettyTarget(line) > 0);
  b.t = 0.99999;
  b.delay = 0;
  state.towns[1].q = Array.from({ length: 8 }, () => ({
    dest: 0,
    since: 360,
    budget: 0,
  }));
  const before = line.revenue;
  tick(0.1);
  assert(line.revenue > before);
  assert.equal(m.allowance, 0);
  sim.fundEngineering(200);
  assert.equal(m.allowance, 200);
  const money = state.cash;
  const quote = sim.serviceQuote(b);
  assert(sim.bookService(b));
  close(m.usedBudget, quote.price);
  close(money, state.cash);
  close(sim.treasury().wallets, 200 - quote.price);
  assert(sim.debtStatus().some((d) => d.label === line.name));
  sim.fundEngineering(quote.price - 200);
  assert.equal(sim.debtStatus().length, 0);
  const lowRisk = sim.pettyTarget(line);
  b.repairs = 2;
  assert(sim.pettyTarget(line) > lowRisk);
  startRegion(regions[0], "empty");
  const initial = state.cash;
  assert(sim.requestFacility(1, "terminal"));
  assert(sim.requestFacility(1, "terminal"));
  assert.equal(sim.companyBoard().need, 12000);
  assert.equal(sim.fundEngineering(11000), 11000);
  assert.equal(state.cash, initial - 11000);
  startRegion(regions[0], "resume", structuredClone(state));
  assert.equal(sim.companyBoard().need, 1000);
  sim.fundEngineering(1000);
  assert(state.towns[1].assets.terminal);
  assert.equal(state.cash, initial - 12000);
  deploy(-1, 1, 1);
  const spare = state.buses[0];
  assert(sim.setBase(spare, 1));
  spare.sinceService = 10000;
  tick(0.1);
  assert(spare.work && state.manager.maintenance < 0);
  assert.equal(sim.companyBoard().need, sim.serviceQuote(spare).price);
  const fee = sim.companyBoard().need;
  sim.fundEngineering(fee);
  assert.equal(spare.work.kind, "Workshop");
  assert.equal(state.cash, initial - 12000 - fee);
  assert.equal(sim.companyBoard().need, 0);
  console.log(
    "Fare allocation, expense cover, saved VP requests and spare service passed",
  );
}
{
  const sim = await import("./engine.js");
  startRegion(regions[0], "empty");
  state.nextEvent = state.nextFest = Infinity;
  state.cash = 500000;
  state.manager.floor = 100000;
  state.time = 1439;
  tick(1);
  assert.equal(state.manager.maintenance, 60000);
  assert.equal(state.cash, 440000);
  assert.equal(state.manager.report.transfer, 60000);
  assert.equal(sim.treasury().total, 500000);
  assert(!sim.setFunding(51, 100));
  sim.setFunding(30, 62000);
  const save = structuredClone(state);
  startRegion(regions[0], "resume", save);
  tick(1);
  assert.equal(sim.treasury().vp, 60000);
  state.time = 2879;
  tick(1);
  assert.equal(state.manager.report.transfer, 2000);
  assert.equal(state.manager.report.change, 0);
  assert.equal(sim.reclaimVP(70000), 62000);
  assert.equal(state.cash, 500000);
  sim.setFunding(0, 100000);
  state.time = 4319;
  tick(1);
  assert.equal(state.manager.report.transfer, 0);
  sim.fundEngineering(14000);
  state.manager.floor = state.cash;
  assert(sim.requestFacility(1, "charger"));
  assert(state.towns[1].assets.charger);
  assert.equal(state.cash, 486000);
  assert.equal(sim.treasury().vp, 0);
  startRegion(regions[0], "empty");
  create([0, 8], "Peak fares", 1, 1);
  sim.appointManager(0, true);
  const line = state.routes[0];
  const demand = () =>
    Array.from({ length: 50 }, () => ({
      dest: 8,
      since: state.time,
      budget: 0,
    }));
  state.time += 60;
  state.towns[0].q = demand();
  reviewOperations();
  assert.equal(line.premium, 0.1);
  reviewOperations();
  assert.equal(line.premium, 0.1);
  state.time += 60;
  reviewOperations();
  assert.equal(line.premium, 0);
  line.manager.dynamic = false;
  state.time += 60;
  state.towns[0].q = demand();
  reviewOperations();
  assert.equal(line.premium, 0);
  state.towns[0].q = [];
  const before = state.cash;
  sim.fundEngineering(600);
  assert.equal(sim.treasury().wallets, 600);
  sim.appointManager(0, false);
  assert.equal(sim.treasury().vp, 600);
  assert.equal(sim.treasury().total, before);
  sim.appointManager(0, true);
  sim.fundEngineering(100);
  assert.equal(sim.treasury().wallets, 700);
  sim.deleteRoute(0);
  assert.equal(sim.treasury().vp, 700);
  const legacy = structuredClone(state);
  delete legacy.manager.rate;
  startRegion(regions[0], "resume", legacy);
  close(sim.treasury().total, legacy.cash);
  const migrated = structuredClone(state);
  startRegion(regions[0], "resume", migrated);
  close(sim.treasury().total, legacy.cash);
  console.log(
    "Midnight funding, treasury, operations autonomy, migration and dynamic pricing passed",
  );
}
{
  const sim = await import("./engine.js");
  startRegion(regions[0], "empty");
  create([0, 8], "Commercial", 1, 1);
  sim.appointManager(0, true);
  sim.setReserve(0, true);
  state.buses[0].accidents = 1;
  assert(sim.companyBoard().projects.some((p) => p.key === "Ambulance"));
  sim.postponeOrders(0, true);
  assert.equal(sim.companyBoard().projects.length, 0);
  assert.equal(sim.requestQuote(-1, 1).requested, 0);
  state.time = 1440;
  assert(sim.requestQuote(-1, 1).requested > 0);
  assert(sim.companyBoard().projects.some((p) => p.key === "Ambulance"));
  console.log("Route procurement decisions expire at midnight");
}
{
  const sim = await import("./engine.js");
  for (const role of ["CEO", "VP E&M", "Town bus"]) {
    startRegion(regions[0], "empty");
    sim.setFunding(0, 0);
    if (role === "CEO") state.cash = -1;
    if (role === "VP E&M") state.manager.maintenance = -20;
    if (role === "Town bus") {
      create([0, 1], role, 1, 1);
      sim.appointManager(0, true);
      state.routes[0].manager.usedBudget = 100;
    }
    const deadline = state.time + 7200;
    assert.equal(sim.debtStatus()[0].label, role);
    state.time = deadline - 1;
    startRegion(regions[0], "resume", structuredClone(state));
    tick(0.9);
    assert(!state.bankrupt);
    tick(0.2);
    assert.equal(state.bankrupt.label, role);
    assert.equal(state.time, deadline);
    const ended = structuredClone(state);
    tick(10);
    assert.deepEqual(state, ended);
    startRegion(regions[0], "resume", ended);
    tick(20);
    assert.equal(state.time, deadline);
  }
  startRegion(regions[0], "empty");
  assert(!state.bankrupt);
  state.cash = -100;
  sim.debtStatus();
  state.time += 5000;
  state.cash = 0;
  assert.equal(sim.debtStatus().length, 0);
  state.cash = -100;
  assert.equal(sim.debtStatus()[0].left, 7200);
  state.cash = 50000;
  create([0, 1], "North", 1, 1);
  create([0, 2], "West", 1, 1);
  const id = state.routes[1].manager.portrait;
  sim.appointManager(0, true);
  state.routes[0].manager.usedBudget = 500;
  sim.debtStatus();
  state.time += 60;
  sim.deleteRoute(0);
  assert.equal(sim.debtStatus()[0].left, 7140);
  assert.equal(state.routes[0].manager.portrait, id);
  assert.equal(state.manager.maintenance, -500);
  console.log(
    "All three overdrafts, debt handover, recovery, bankruptcy and resume passed",
  );
}
{
  const sim = await import("./engine.js");
  const fresh = () => {
    startRegion(regions[0], "empty");
    state.nextFest = state.nextEvent = Infinity;
    sim.setFunding(0, 0);
  };
  fresh();
  assert.equal(sim.loanQuote(1, 7), null);
  deploy(-1, 1, 1);
  const initial = sim.bankStatus();
  assert(initial.available > 0);
  state.idleCost = 1000;
  assert(sim.bankStatus().available < initial.available);
  state.idleCost = 0;
  const cash = state.cash;
  assert(!sim.loanQuote(initial.limit + 1, 14));
  assert(!sim.loanQuote(500, 1));
  const offer = sim.loanQuote(5000, 7);
  assert(sim.borrow(offer));
  assert.equal(state.cash, cash + 5000);
  assert.equal(sim.bankStatus().profit, 0);
  assert.equal(sim.bankStatus().available, initial.available - 5000);
  assert(sim.borrow(sim.loanQuote(1000, 30)));
  assert(sim.settleLoan(2));
  assert(!sim.settleLoan(2));
  for (let day = 1; day <= 7; day++) {
    state.time = 1440 * day - 1;
    tick(1);
    if (day === 1) {
      close(state.bank.last.amount, offer.emi);
      close(state.bank.last.interest, 22.5);
      assert.equal(state.bank.loans[0].left, 6);
      const copy = structuredClone(state);
      startRegion(regions[0], "resume", copy);
    }
  }
  assert.equal(state.bank.loans.length, 0);
  close(state.bank.interest, offer.interest);
  close(state.cash, cash - offer.interest - state.idleCost);
  close(sim.bankStatus().profit, -offer.interest - state.idleCost);
  fresh();
  create([0, 8], "Rescue", 1, 1);
  sim.appointManager(0, true);
  state.cash = -1000;
  state.manager.maintenance = -450;
  state.routes[0].manager.usedBudget = 200;
  assert.equal(sim.bankStatus().rescue, 1650);
  assert(sim.borrow(sim.loanQuote(1650, 14), true));
  assert.equal(sim.debtStatus().length, 0);
  close(sim.treasury().total, 0);
  state.routes[0].revenue = 5000;
  assert(sim.bankStatus().limit > initial.limit);
  state.time = 1439;
  tick(1);
  assert(state.cash < 0 && sim.debtStatus().some((x) => x.label === "CEO"));
  fresh();
  create([0, 8], "Town", 1, 1);
  sim.appointManager(0, true);
  const line = state.routes[0],
    coach = state.buses[0];
  const queue = (n, age, budget = 0) =>
    Array.from({ length: n }, () => ({
      since: state.time - age,
      dest: 8,
      budget,
    }));
  state.towns[0].q = queue(8, 65);
  reviewOperations();
  assert.equal(sim.requestQuote(0, 1).requested, 0);
  state.time += 30;
  reviewOperations();
  assert.equal(sim.requestQuote(0, 1).requested, 1);
  deploy(-1, 1, 0);
  coach.m = 2;
  coach.s = 2;
  coach.at = 1;
  coach.dir = -1;
  coach.t = 0.99;
  state.towns[0].q = queue(24, 10, 95);
  reviewOperations();
  assert.equal(state.buses[1].r, 0);
  assert.equal(state.buses[1].s, 2);
  assert.equal(state.buses[1].load.length, 24);
  console.log(
    "Bank credit, instalments, payoff, rescue loans and managed queues passed",
  );
}
{
  const sim = await import("./engine.js");
  startRegion(regions[0], "empty");
  create([0, 8], "ROI", 4, 1);
  sim.appointManager(0, true);
  state.time = 1800;
  state.towns[0].activity = [{ slot: 5, paid: 100 }];
  state.towns[8].activity = [{ slot: 5, paid: 220, electric: 1000 }];
  const view = sim.companyBoard,
    proposal = () => view().facilities.find((p) => !p.upkeep && !p.manual);
  assert.equal(proposal().id, 8);
  state.bank.history = [-50];
  assert.equal(view().maxDays, 14);
  assert(view().held.some((p) => p.id === 0 && p.hold.includes("14")));
  state.bank.history = [];
  const { need, buffer } = view();
  sim.fundEngineering(need - 1);
  assert(!state.towns[8].assets?.cafe);
  assert.equal(view().need, 1);
  sim.fundEngineering(1);
  assert(state.towns[8].assets.cafe);
  assert.equal(state.manager.maintenance, buffer);
  assert(!proposal());
  assert(!state.towns[0].assets?.cafe);
  const copy = structuredClone(state);
  startRegion(regions[0], "resume", copy);
  assert(!proposal());
  state.time += 360;
  assert.equal(proposal().id, 0);
  state.cash = -1;
  assert(!proposal());
  state.cash = 50000;
  state.time += 4320;
  assert(!proposal());
  console.log(
    "Investment ranking, reserves, cooldown and traffic expiry passed",
  );
}
{
  const sim = await import("./engine.js");
  function setup(service = 1, premium = 0, dest = 8) {
    startRegion(regions[0], "empty");
    create([0, dest], "Demand", 1, service, undefined, premium);
    sim.appointManager(0, true);
    state.time = 420;
    return state.buses[0];
  }
  const riders = (n, budget = 0, dest = 8) =>
    Array.from({ length: n }, () => ({ dest, budget, since: state.time }));
  // A higher total fare for 41 riders must not displace the 42nd.
  setup();
  state.towns[0].q = [...riders(41), ...riders(1, 93)];
  sim.reviewOperations();
  assert.equal(state.routes[0].premium, 0);
  setup();
  state.towns[0].q = riders(25);
  state.towns[8].q = riders(25, 0, 0);
  sim.reviewOperations();
  assert.equal(state.routes[0].premium, 0);
  const light = setup();
  light.lastFill = 0.25;
  state.towns[0].q = riders(60);
  sim.reviewOperations();
  assert.equal(state.routes[0].premium, 0);
  setup(1, 0.1);
  state.towns[0].q = [...riders(41), ...riders(1, 93)];
  sim.reviewOperations();
  assert.equal(state.routes[0].premium, 0);
  const dining = setup(3, 0.2, 1);
  dining.delay = 1;
  dining.serviceChanged = state.time;
  state.towns[0].q = [...riders(35, 0, 1), ...riders(7, 95, 1)];
  tick(1);
  assert.equal(dining.load.length, 42);
  assert.notEqual(dining.s, 3);
  assert.match(state.routes[0].manager.serviceForecast, /100%/);
  function arrival(n) {
    const b = setup();
    state.time = 427;
    b.t = 0.999;
    state.towns[8].q = riders(n, 0, 0);
    tick(1);
    return b;
  }
  const partial = arrival(5);
  assert.equal(partial.load.length, 5);
  assert.equal(partial.fillUntil, 435);
  const revenue = state.routes[0].revenue;
  tick(1);
  assert.equal(partial.t, 0);
  assert.equal(state.routes[0].revenue, revenue);
  state.towns[8].q = riders(25, 0, 0);
  tick(1);
  assert(!partial.fillUntil && partial.t > 0);
  assert.equal(partial.load.length, 30);
  const empty = arrival(0);
  assert(empty.fillUntil);
  startRegion(regions[0], "resume", structuredClone(state));
  tick(7);
  assert(!state.buses[0].fillUntil);
  tick(1);
  assert(state.buses[0].t > 0);
  const urgent = arrival(2);
  state.towns[8].q = [{ ...riders(1, 0, 0)[0], transit: true }];
  tick(1);
  assert(!urgent.fillUntil && urgent.t > 0);
  assert.equal(arrival(30).fillUntil, undefined);
  console.log(
    "Fare elasticity, directional demand, Dining, holds and early release passed",
  );
}
{
  const sim = await import("./engine.js");
  function paired() {
    startRegion(regions[0], "empty");
    create([0, 1, 2], "Owner", 1, 1);
    create([3, 1, 8], "Partner", 1, 1);
    sim.appointManager(0, true);
    sim.appointManager(1, true);
    deploy(-1, 0, 1);
    return state.buses[2];
  }
  const party = (n, dest) =>
    Array.from({ length: n }, () => ({ dest, since: state.time, budget: 0 }));
  let bus = paired();
  const [own, host] = state.routes;
  own.spacing = host.spacing = false;
  state.towns[0].q = party(24, 8);
  state.towns[8].q = party(24, 0);
  const cash = state.cash;
  assert(!sim.startPartnerRun(bus, 0, 1, 1, 1, 2, 2));
  assert(!sim.startPartnerRun(bus, 0, 1, 0, 1, 2, 0));
  assert(sim.startPartnerRun(bus, 0, 1, 0, 1, 2, 2));
  const fare = 24 * ticketPrice(sim.lengthOf([0, 1, 8]), 0, 0, 1);
  assert.equal(bus.load.length, 24);
  assert.equal(bus.r, 0);
  assert.equal(own.revenue, fare);
  assert.equal(host.revenue, 0);
  assert.equal(state.cash, cash + fare);
  function arrive() {
    bus.t = 0.99999;
    tick(0.1);
  }
  arrive();
  assert.equal(bus.r, 1);
  assert.equal(bus.load.length, 24);
  assert.deepEqual(sim.position(bus), [1, 8]);
  assert.equal(own.revenue, fare);
  assert.equal(host.revenue, 0);
  arrive();
  assert.equal(bus.load.length, 24);
  assert.equal(own.revenue, 1.5 * fare);
  assert.equal(host.revenue, fare / 2);
  assert.equal(host.partnerShare, fare / 2);
  assert.equal(own.returnShare, fare / 2);
  startRegion(regions[0], "resume", structuredClone(state));
  bus = state.buses[2];
  arrive();
  assert.equal(bus.r, 0);
  assert.deepEqual(sim.position(bus), [1, 0]);
  state.towns[0].q = party(24, 8);
  arrive();
  assert.equal(bus.run.remaining, 1);
  assert.equal(state.routes[0].revenue, 2.5 * fare);
  state.towns[8].q = party(24, 0);
  for (let i = 0; i < 4; i++) arrive();
  assert.equal(bus.r, -1);
  assert.equal(state.routes[0].revenue, 3 * fare);
  assert.equal(state.routes[1].revenue, fare);
  assert.equal(state.riders, 96);
  bus = paired();
  state.towns[0].q = party(40, 8);
  state.towns[8].q = party(24, 0);
  sim.reviewOperations();
  assert.equal(bus.r, -1);
  const request = sim.pendingTrips()[0];
  assert.equal(request.trips, 2);
  assert.equal(sim.startPartnerRun(bus, 0, 1, 0, 1, 2, 2, true), false);
  sim.reviewOperations();
  assert.equal(sim.pendingTrips().length, 1);
  startRegion(regions[0], "resume", structuredClone(state));
  bus = state.buses[2];
  assert.equal(sim.decideTrip(request.id, true), true);
  assert.notEqual(sim.decideTrip(request.id, true), true);
  assert.equal(bus.run?.proposer, 0);
  assert.equal(bus.run.partner, 1);
  assert.equal(bus.run.total, 2);
  for (const l of state.routes) l.spacing = false;
  const record = state.linkBooks[0];
  arrive();
  arrive();
  arrive();
  arrive();
  assert.equal(record.done, 1);
  assert.equal(record.status, "Continuing");
  assert(record.last > 0 && record.running > 0);
  assert.equal(record.seatKm[1], record.passengerKm[1]);
  assert(record.passengerKm[0] > 0 && record.passengerKm[0] < record.seatKm[0]);
  assert.equal(record.shared, record.fares[1] / 2);
  assert.equal(
    sim.tripNet(record),
    Math.round(
      (record.fares[0] + record.fares[1] - record.shared - record.running) *
        100,
    ) / 100,
  );
  // No demand left on the next round. Running empty must end the batch.
  bus = paired();
  state.towns[0].q = party(65, 8);
  state.towns[8].q = party(24, 0);
  sim.reviewOperations();
  assert.equal(sim.decideTrip(sim.pendingTrips()[0].id, true), true);
  assert.equal(bus.run.total, 3);
  for (const l of state.routes) l.spacing = false;
  state.towns[0].q = [];
  for (let i = 0; i < 4; i++) arrive();
  assert.equal(bus.run.remaining, 2);
  for (let i = 0; i < 4; i++) {
    delete bus.fillUntil;
    arrive();
  }
  assert.equal(bus.r, -1);
  assert.equal(state.linkBooks[0].done, 2);
  assert.equal(state.linkBooks[0].status, "Stopped early");
  assert(state.linkBooks[0].last < 0);
  assert(state.routes[0].linkAfter > state.time);
  bus = paired();
  state.towns[0].q = party(40, 8);
  state.towns[8].q = party(24, 0);
  sim.reviewOperations();
  assert.equal(sim.decideTrip(sim.pendingTrips()[0].id, false), true);
  sim.reviewOperations();
  assert.equal(sim.pendingTrips().length, 0);
  assert.equal(bus.r, -1);
  bus = paired();
  assert(!state.towns[1].transfer);
  state.towns[0].q = party(23, 1);
  state.towns[1].q = [...party(23, 8), ...party(23, 0)];
  state.towns[8].q = party(23, 1);
  sim.reviewOperations();
  assert.equal(sim.decideTrip(sim.pendingTrips()[0].id, true), true);
  assert.deepEqual(bus.run.path, [0, 1, 8]);
  arrive();
  assert.equal(bus.load.length, 23);
  assert.equal(state.routes[1].revenue, 0);
  arrive();
  arrive();
  assert(state.routes[1].partnerShare > 0);
  assert.equal(state.routes[1].partnerShare, state.routes[0].returnShare);
  arrive();
  assert.equal(bus.r, -1);
  console.log(
    "Inter-route dispatch, through tickets, both shares, save and automatic round counts passed",
  );
}
