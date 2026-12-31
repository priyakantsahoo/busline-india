import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { state, startRegion, create, growthGoal, deploy } from "./engine.js";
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
  page.setDefaultTimeout(5500);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const tap = (s) => page.tap(s);
  const cmd = (c) => tap('[data-cmd="' + c + '"]');
  const shot = (name) =>
    page.screenshot({ path: "/tmp/manager-" + name + ".png" });
  await page.goto(process.argv[2] ?? "http://localhost:3000/dist/");
  await tap("[data-do=new]");
  await tap("[data-id=east]");
  await page.selectOption("#mapMode", "empty");
  await shot("mode");
  await tap("[data-do=empty]");
  await tap("#goHome");
  const saved = () =>
    page.evaluate(
      (key) => JSON.parse(localStorage.getItem(key)),
      regions[0].key,
    );
  assert.equal((await saved()).expansion, null);
  startRegion(regions[0], "growth");
  create([0, 1], "Twin cities", 1, 0);
  deploy(-1, 5, 0);
  state.time = 719;
  state.nextEvent = 960;
  state.nextFest = 1080;
  state.towns[1].qualified = growthGoal(1);
  await page.evaluate(
    ([key, data]) => localStorage.setItem(key, JSON.stringify(data)),
    [regions[0].key, state],
  );
  await page.reload();
  await tap("[data-do=resume]");
  await tap("[data-id=east]");
  await tap("#toast button");
  await tap('[data-speed="0"]');
  await page.waitForTimeout(500);
  await shot("city");
  await cmd("extensions");
  await cmd("extend 0");
  assert.equal(await page.locator(".stop").count(), 3);
  await shot("extend");
  await cmd("apply");
  assert.equal((await saved()).routes[0].stops.length, 3);
  await cmd("back");
  await cmd("manager");
  await cmd("trading");
  assert.equal(await page.inputValue("#buySource"), "off");
  await page.selectOption("#buySource", "both");
  await page.fill("#tradeBudget", "-1");
  assert(await page.isDisabled("[data-cmd=saveTrading]"));
  await page.fill("#tradeBudget", "65000");
  await page.fill("#cashFloor", "35000");
  await page.check("#sellOld");
  await shot("trading");
  await cmd("saveTrading");
  const limits = (await saved()).manager;
  assert.equal(limits.budget, 65000);
  assert.equal(limits.floor, 35000);
  assert(limits.sell && limits.source === "both");
  await cmd("play");
  await cmd("reserve");
  await cmd("autoCharge");
  await shot("on");
  await cmd("all");
  assert.equal((await saved()).expansion, null);
  await cmd("grow");
  const copy = await saved();
  assert(
    copy.expansion &&
      copy.manager.enabled &&
      copy.manager.reserve &&
      copy.manager.autoCharge,
  );
  assert(copy.routes[0].stops.every((i) => !copy.towns[i].locked));
  await cmd("back");
  await cmd("route 0");
  await cmd("auto");
  assert((await saved()).routes[0].manual);
  // A player-drawn line can launch using only an existing spare and permit.
  await tap("#goHome");
  startRegion(regions[0], "growth");
  deploy(-1, 6, 0);
  state.manager.enabled = true;
  await page.evaluate(
    ([key, data]) => localStorage.setItem(key, JSON.stringify(data)),
    [regions[0].key, state],
  );
  await page.reload();
  await tap("[data-do=resume]");
  await tap("[data-id=east]");
  await tap('[data-speed="0"]');
  await page.waitForTimeout(900);
  await tap("#quick");
  await page.waitForTimeout(450);
  await page.touchscreen.tap(211, 400);
  await cmd("setup");
  await page.waitForFunction(() =>
    document
      .querySelector("#launchPick")
      ?.textContent.includes("Electric Standard Coach"),
  );
  await shot("launch");
  await cmd("autoLaunch");
  const launched = await saved();
  assert.equal(launched.buses.length, 1);
  assert.equal(launched.buses[0].r, 0);
  assert.equal(launched.routes.length, 1);
  assert(launched.cash > 120000);
  assert.deepEqual(errors, []);
  console.log(
    "Mobile stop selection, extension, manager settings and route override passed",
  );
} finally {
  await browser.close();
}
