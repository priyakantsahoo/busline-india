import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import {
  state,
  create,
  startRegion,
  appointManager,
  setReserve,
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
  create([0, 8], "Coastal Express", 1, 1);
  setReserve(0, true);
  appointManager(0, true);
  state.towns[0].q = Array.from({ length: 55 }, () => ({
    dest: 8,
    since: 360,
    budget: 0,
  }));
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
  await cmd("Fleet");
  await page.waitForTimeout(650);
  await page.screenshot({ path: "/tmp/requests-fleet.png" });
  const info = await page.innerText("#busRequests");
  console.log(info);
  assert.match(info, /Buy 3 buses/);
  assert.match(info, /2 spares/);
  await cmd("order 0");
  await cmd("routeManager 0");
  await page.waitForSelector('[data-cmd="routeReserve"]');
  await cmd("back");
  await cmd("Fleet");
  await cmd("bus 0");
  await tap(".schedule summary");
  assert.equal(await page.inputValue("#autoMode"), "health");
  assert.equal(await page.inputValue("#autoLimit"), "30");
  await cmd("back");
  await cmd("order -1");
  assert.equal(await page.inputValue("#batchSize"), "3");
  await page.selectOption("#model", "2");
  await page.selectOption("#service", "2");
  assert.match(await page.innerText("#orderQuote"), /2 of 3 requested/);
  await page.selectOption("#batchSize", "1");
  assert.match(await page.innerText("#orderQuote"), /1 of 3 requested/);
  await page.selectOption("#batchSize", "3");
  await cmd("toggle");
  await cmd("toggle");
  await page.locator('[data-cmd="placeOrder"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: "/tmp/bulk-quote.png" });
  await cmd("placeOrder");
  const save = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)),
    regions[0].key,
  );
  assert.equal(save.buses.length, 3);
  assert(save.buses.slice(1).every((b) => b.m === 2 && b.s === 2));
  assert.match(await page.innerText("#busRequests"), /Buy 1 bus/);
  await cmd("order 0");
  await page.selectOption("#model", "3");
  assert(await page.isDisabled('[data-cmd="placeOrder"]'));
  await page.selectOption("#model", "0");
  await cmd("placeOrder");
  assert.match(await page.innerText("#busRequests"), /Bus requests · 0/);
  await page.reload(); // Leave play before replacing the saved fixture.
  await page.evaluate(
    ([key, data]) => localStorage.setItem(key, JSON.stringify(data)),
    [regions[0].key, state],
  );
  await page.reload();
  await tap("[data-do=resume]");
  await tap("[data-id=east]");
  await tap('[data-speed="0"]');
  await cmd("toggle");
  await cmd("Fleet");
  await cmd("order 0");
  await cmd("usedOrder");
  await page.fill("#usedHealth", "95");
  assert(await page.isDisabled('[data-cmd="placeOrder"]'));
  await page.fill("#usedHealth", "75");
  await page.fill("#usedBudget", "30000");
  assert.match(await page.innerText("#orderQuote"), /2 of 3 requested/);
  await page.locator('[data-cmd="placeOrder"]').scrollIntoViewIfNeeded();
  await page.screenshot({ path: "/tmp/second-hand.png" });
  await cmd("placeOrder");
  const used = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)),
    regions[0].key,
  );
  assert.deepEqual(used.sold, [-21, 0]);
  assert(used.buses.slice(1).every((b) => b.used));
  assert.deepEqual(errors, []);
  console.log(
    "Fleet requests, service defaults, new and second-hand batch orders passed",
  );
} finally {
  await browser.close();
}
