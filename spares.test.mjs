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
  assert.equal(state.buses.length, 0);
  buyIdle(2, 1);
  buyIdle(0, 0);
  buyIdle(1, 0);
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
      if (args[0] === "MOVE") window.moveLabel = true;
      if (args[0] === window.expected) window.pills++;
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
  await tap("[data-id=east]");
  await page.waitForTimeout(1000);
  await tap('[data-speed="0"]');
  await page.waitForTimeout(2200);

  await cmd("toggle");
  await cmd("Fleet");
  await cmd("bus 0");
  assert.equal(await page.inputValue("#spareBase"), "-1");
  await page.selectOption("#spareBase", "8");
  assert.equal(await page.inputValue("#spareBase"), "8");
  await shot("basechoice");
  await cmd("back");
  assert.match(await page.innerText("aside"), /Puri .fixed./);
  await cmd("manager");
  await cmd("team");
  await cmd("routeManager 0");
  await cmd("appoint");
  await cmd("routeReserve");
  const saved = () =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)), regions[0].key);
  const copy = await saved();
  assert.equal(copy.buses.filter((b) => b.reserveRoute === 0).length, 2);
  assert.equal(copy.buses[0].base, 8);
  assert.equal(copy.buses[0].reserveRoute, undefined);
  assert.match(await page.innerText("aside"), /Repositioning/);
  await page.waitForFunction(() => window.moveLabel);
  const moving = copy.buses.findIndex((b) => b.duty === "position");
  assert(moving >= 0);
  await cmd("bus " + moving);
  await tap('[data-speed="1"]');
  await page.waitForFunction(() =>
    document.querySelector("#live")?.textContent.includes("Empty travel"),
  );
  await page.waitForTimeout(950);
  await tap('[data-speed="0"]');
  await shot("moving");
  assert.match(await page.innerText("aside"), /Repositioning/);
  await cmd("routeManager 0");
  await shot("positioned");
  await cmd("routeReserve");
  assert((await saved()).buses.slice(1).every((b) => b.base == null));
  await cmd("back");
  await cmd("back");
  await cmd("toggle");
  await tap("#fit");
  await page.waitForTimeout(1200);
  const left = (await saved()).towns[0].q.length;
  assert(left > 0);
  await page.evaluate((n) => {
    window.expected = String(n);
    window.pills = 0;
  }, left);
  await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => window.pills), 0);
  await shot("overview");
  for (let i = 0; i < 7; i++) await tap("#plus");
  await page.waitForFunction(() => window.pills > 0);
  await shot("details");
  assert.deepEqual(errors, []);
  console.log(
    "Animated spare placement, running cost, release, terminal selector and map detail threshold passed",
  );
} finally {
  await browser.close();
}
