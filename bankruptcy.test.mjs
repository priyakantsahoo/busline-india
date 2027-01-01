import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { state, create, startRegion, appointManager } from "./engine.js";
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
  appointManager(0, true);
  appointManager(1, true);
  state.manager.maintenance = -500;
  state.manager.rate = 0;
  await page.goto(process.argv[2] ?? "http://localhost:3000/dist/");
  await page.evaluate(
    ([key, data]) => localStorage.setItem(key, JSON.stringify(data)),
    [regions[0].key, state],
  );
  await page.reload();
  await tap("[data-do=resume]");
  await tap("[data-id=east]");
  await tap('[data-speed="0"]');
  await page.waitForSelector("#debtAlert:visible");
  await tap("#debtAlert");
  await page.waitForSelector("[data-cmd=team]");
  await cmd("team");
  assert.equal(await page.locator(".officer svg").count(), 4);
  await page.waitForTimeout(400);
  await page.screenshot({ path: "/tmp/teamfaces.png" });
  await cmd("inbox");
  await page.fill("#allocation", "500");
  await cmd("grant -1");
  await page.waitForSelector("#debtAlert", { state: "hidden" });
  await tap("#goHome");
  startRegion(regions[0], "empty");
  state.time = 7800;
  state.manager.maintenance = -1500;
  state.manager.vpSince = 604;
  state.manager.rate = 0;
  state.nextEvent = state.nextFest = 9500;
  await page.evaluate(
    ([key, data]) => localStorage.setItem(key, JSON.stringify(data)),
    [regions[0].key, state],
  );
  for (let i = 0; i < 2; i++) {
    await tap("[data-do=resume]");
    await tap("[data-id=east]");
    await page.waitForSelector("#endScreen[open]");
    assert.match(await page.innerText("#endReason"), /VP E&M/);
    await page.screenshot({ path: "/tmp/bankrupt.png" });
    await page.keyboard.press("Escape");
    assert(await page.locator("#endScreen").isVisible());
    await tap("#endScreen button");
    const saved = await page.evaluate(
      (k) => JSON.parse(localStorage.getItem(k)),
      regions[0].key,
    );
    assert.equal(saved.time, 7804);
  }
  assert.deepEqual(errors, []);
  console.log("Team, cash recovery, game over and locked resume passed");
} finally {
  await browser.close();
}
