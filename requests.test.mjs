import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import {
  state,
  create,
  startRegion,
  setAutoPlay,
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
  setAutoPlay(0, true);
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
  await tap("#busRequests [data-cmd]");
  await page.waitForSelector('[data-cmd="routeReserve"]');
  await cmd("back");
  await cmd("Fleet");
  await cmd("bus 0");
  await tap(".schedule summary");
  assert.equal(await page.inputValue("#autoMode"), "health");
  assert.equal(await page.inputValue("#autoLimit"), "30");
  assert.deepEqual(errors, []);
  console.log(
    "Fleet requests, manager navigation and default service threshold passed",
  );
} finally {
  await browser.close();
}
