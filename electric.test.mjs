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
  const shot = (name) => page.screenshot({ path: "/tmp/" + name + ".png" });
  const { state, create, startRegion, models } = await import("./engine.js");
  const { regions } = await import("./regions.js");
  startRegion(regions[0], "empty");
  state.cash = 1500000;
  state.towns[0].outage = { until: state.time + 75 };
  for (const [m, station] of [8, 6, 4, 2, 10, 20, 13, 9, 11].entries()) {
    create([0, station], models[m][0], m, 0);
    const b = state.buses.at(-1);
    b.t = m === 6 ? 0.45 : 0.62;
    b.load = Array.from(
      { length: Math.floor(models[m][1] * (m === 3 ? 0.96 : 0.55)) },
      () => ({ origin: 0, to: station, dest: station, paid: 50 }),
    );
  }
  await page.goto(process.argv[2] ?? "http://localhost:3000/dist/");
  await page.evaluate(
    ([key, s]) => localStorage.setItem(key, JSON.stringify(s)),
    [regions[0].key, state],
  );
  await page.reload();
  await tap("[data-do=resume]");
  await tap("[data-do=load]");
  await page.waitForTimeout(900);
  await shot("evroutes");
  await tap("#alerts");
  await page.getByText("Bhubaneswar · Power outage").waitFor();
  await shot("evoutage");
  await page.getByText("Bhubaneswar · Power outage").tap();
  await page
    .locator("aside #alertList")
    .getByText(/Charging paused/)
    .waitFor();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
