import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { state, startRegion, create, deploy } from "./engine.js";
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
  page.setDefaultTimeout(5000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  const cmd = (c) => page.tap('[data-cmd="' + c + '"]');
  await page.goto(process.argv[2] ?? "http://localhost:3000/dist/");
  startRegion(regions[0], "empty");
  create([0, 6, 7, 8], "Coast", 1, 1);
  deploy(0, 0, 0);
  const key = regions[0].key;
  await page.evaluate(
    ([k, data]) => localStorage.setItem(k, JSON.stringify(data)),
    [key, state],
  );
  await page.reload();
  await page.tap("[data-do=resume]");
  await page.tap("[data-id=east]");
  await page.tap('[data-speed="0"]');
  await page.waitForTimeout(600);
  await cmd("toggle");
  await cmd("Fleet");
  await cmd("bus 0");
  await cmd("calls");
  const skipped = (i) =>
    page.locator('[data-station="' + i + '"].skipped').count();
  assert.equal(await skipped(6), 1);
  assert.equal(await skipped(7), 0);
  await cmd("callStop 6");
  await cmd("callSkip 7");
  assert.equal(await skipped(6), 0);
  assert.equal(await skipped(7), 1);
  await page.waitForTimeout(800);
  await page.screenshot({ path: "/tmp/stopplan.png" });
  const save = await page.evaluate(
    (k) => JSON.parse(localStorage.getItem(k)),
    key,
  );
  assert.deepEqual(save.buses[0].calls, { 6: "stop", 7: "skip" });
  assert(!save.buses[1].calls);
  await cmd("resetCalls");
  assert.equal(await skipped(6), 1);
  await cmd("back");
  await cmd("back");
  await cmd("bus 1");
  await cmd("calls");
  assert.equal(await skipped(6), 0);
  await cmd("callSkip 6");
  assert.equal(await skipped(6), 1);
  await cmd("callAuto 6");
  assert.equal(await skipped(6), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Mobile bus selection, separate overrides, save, auto and reset passed",
  );
} finally {
  await browser.close();
}
