import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import {
  state,
  create,
  startRegion,
  appointManager,
  deploy,
  reviewOperations,
} from "./engine.js";
import { regions } from "./regions.js";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(7000);
  const tap = (s) => page.tap(s);
  const cmd = (c) => tap('[data-cmd="' + c + '"]');
  startRegion(regions[0], "empty");
  create([0, 8], "Coastal", 1, 1);
  create([0, 1, 2, 3], "Local", 1, 0);
  deploy(-1, 1, 0);
  deploy(-1, 1, 0);
  await page.goto(process.argv[2] ?? "http://localhost:3000/dist/");
  await page.evaluate(
    ([key, data]) => localStorage.setItem(key, JSON.stringify(data)),
    [regions[0].key, state],
  );
  await page.reload();
  await tap("[data-do=resume]");
  await tap("[data-id=east]");
  await tap('[data-speed="0"]');
  await cmd("toggle");
  await cmd("manager");
  await cmd("team");
  await cmd("planRun -1");
  await page.selectOption("#runRoute", "1");
  await page.selectOption("#runFrom", "1");
  assert.deepEqual(
    await page
      .locator("#runTo option")
      .evaluateAll((opts) => opts.map((o) => o.value)),
    ["0", "3"],
  );
  await page.selectOption("#runFrom", "0");
  await page.selectOption("#runTo", "2");
  await page.fill("#runRounds", "2");
  await tap('[data-pick="2"]');
  await tap('[data-pick="3"]');
  await page.screenshot({ path: "/tmp/trips.png" });
  await cmd("dispatchRun");
  const data = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)),
    regions[0].key,
  );
  for (const b of data.buses.slice(2)) {
    assert.equal(b.r, 1);
    assert.equal(b.run.remaining, 2);
    assert.equal(b.run.high, 2);
  }
  await cmd("routeManager 1");
  assert.match(await page.innerText("aside"), /2 of 2 rounds left/);
  await tap("#goHome");
  startRegion(regions[0], "empty");
  create([0, 1, 2], "Coastal", 1, 1);
  create([3, 1, 8], "Inland", 1, 1);
  appointManager(0, true);
  appointManager(1, true);
  deploy(-1, 0, 1);
  await page.evaluate(
    ([key, data]) => localStorage.setItem(key, JSON.stringify(data)),
    [regions[0].key, state],
  );
  await page.reload();
  await tap("[data-do=resume]");
  await tap("[data-id=east]");
  await tap('[data-speed="0"]');
  await cmd("toggle");
  await cmd("manager");
  await cmd("team");
  await cmd("routeManager 0");
  await cmd("partnerRun 0");
  await page.selectOption("#partnerTrack", "0");
  await page.selectOption("#runTo", "2");
  await page.fill("#runRounds", "3");
  assert.match(await page.innerText("aside"), /50% of return fares/);
  await page.screenshot({ path: "/tmp/partnerplan.png" });
  await tap('[data-pick="2"]');
  await cmd("dispatchRun");
  const trip = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)).buses[2].run,
    regions[0].key,
  );
  assert.deepEqual(trip.path, [0, 1, 8]);
  assert.equal(trip.remaining, 3);
  await cmd("routeManager 0");
  assert.match(await page.innerText("aside"), /3 of 3 rounds left/);
  await tap("#goHome");
  const riders = (n, dest) =>
    Array.from({ length: n }, () => ({ dest, since: state.time, budget: 0 }));
  state.towns[0].q = riders(40, 8);
  state.towns[8].q = riders(24, 0);
  reviewOperations();
  assert.equal(state.buses[2].r, -1);
  await page.evaluate(
    ([key, data]) => localStorage.setItem(key, JSON.stringify(data)),
    [regions[0].key, state],
  );
  await page.reload();
  await tap("[data-do=resume]");
  await tap("[data-id=east]");
  await tap('[data-speed="0"]');
  await cmd("toggle");
  await cmd("manager");
  assert.match(await page.innerText("aside"), /Inter-route requests/);
  await page
    .getByText("Inter-route requests", { exact: false })
    .first()
    .evaluate((el) =>
      el.scrollIntoView({ behavior: "instant", block: "start" }),
    );
  await page.screenshot({ path: "/tmp/approval.png" });
  await cmd("approveTrip 1");
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)),
    regions[0].key,
  );
  assert.equal(saved.buses[2].run.managed, true);
  assert.equal(saved.linkOrders.length, 0);
  await cmd("back");
  await cmd("P&L");
  assert.match(await page.innerText("aside"), /Inter-route trips/);
  await cmd("route 0");
  await page.waitForTimeout(500);
  assert(
    await page.locator("aside").evaluate((panel) => {
      const bounds = panel.getBoundingClientRect(),
        report = panel.querySelector("[data-inter]").getBoundingClientRect();
      return report.top >= bounds.top && report.bottom <= bounds.bottom;
    }),
  );
  await page.screenshot({ path: "/tmp/tripprofit.png" });
  for (const label of [
    "Onward occupancy",
    "Return occupancy",
    "Running cost",
    "Shared with partner",
    "Route net profit",
  ])
    assert((await page.innerText("aside")).includes(label));
  assert.deepEqual(errors, []);
  console.log("Mobile CEO dispatch passed");
} finally {
  await browser.close();
}
