import { chromium } from "playwright-core";
import assert from "node:assert/strict";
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
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  const tap = (sel) => page.tap(sel);
  const cmd = (c) => tap('[data-cmd="' + c + '"]');
  const shot = (name) => page.screenshot({ path: "/tmp/" + name + ".png" });
  const { state, create, startRegion, invest, buyIdle } =
    await import("./engine.js");
  const { regions } = await import("./regions.js");
  startRegion(regions[0], "empty");

  invest(0, "terminal");
  invest(8, "terminal");
  buyIdle(2, 1);
  create([0, 1, 2], "North", 1, 0);
  state.towns[0].q = Array.from({ length: 77 }, () => ({
    dest: 1,
    since: 360,
    budget: 0,
    origin: 0,
  }));
  await page.addInitScript(() => {
    const saved = CanvasRenderingContext2D.prototype.fillText;
    window.pills = 0;
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      if (args[0] === "77") window.pills++;
      return saved.apply(this, args);
    };
  });

  await page.goto(process.argv[2] ?? "http://localhost:3000/dist/");
  await page.evaluate(
    ([key, s]) => localStorage.setItem(key, JSON.stringify(s)),
    [regions[0].key, state],
  );
  await page.reload();
  await tap("[data-do=resume]");
  await tap("[data-do=load]");
  await page.waitForTimeout(1000);
  await tap('[data-speed="0"]');
  await page.waitForTimeout(2200);

  await cmd("toggle");
  await cmd("Fleet");
  await cmd("bus 2");
  assert.equal(await page.inputValue("#spareBase"), "-1");
  await page.selectOption("#spareBase", "8");
  assert.equal(await page.inputValue("#spareBase"), "8");
  await shot("basechoice");
  await cmd("back");
  assert.match(await page.innerText("aside"), /Puri .fixed./);
  await cmd("toggle");
  await tap("#fit");
  await page.waitForTimeout(1200);
  await page.evaluate(() => (window.pills = 0));
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => window.pills), 0);
  await shot("overview");
  for (let i = 0; i < 7; i++) await tap("#plus");
  await page.waitForFunction(() => window.pills > 0);
  await shot("details");
  assert.deepEqual(errors, []);
  console.log("Spare terminal selector and map detail threshold passed");
} finally {
  await browser.close();
}
