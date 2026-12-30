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
  const { state, create, startRegion, deploy } = await import("./engine.js");
  const { regions } = await import("./regions.js");
  startRegion(regions[0], "empty");

  const { tick } = await import("./engine.js");
  for (const [stop, kind] of [
    [4, "Roadside repair"],
    [2, "Accident repair"],
    [7, "Mobile charge"],
    [10, "storm"],
  ]) {
    create([0, stop], kind, kind === "Mobile charge" ? 4 : 1, 0);
    const bus = state.buses.at(-1);
    bus.t = 0.65;
    if (kind === "storm")
      state.routes.at(-1).weather = {
        reason: "Thunderstorm",
        speed: 0,
        until: 550,
      };
    else bus.work = { kind, left: 100, minutes: 100 };
  }
  tick(62);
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
  await shot("crews");
  await tap("#alerts");
  for (const name of [
    "Ambulance",
    "Charging van",
    "Repair van",
    "Fire truck",
    "Road blocked",
  ])
    assert((await page.innerText("#alertList")).includes(name), name);
  await cmd("bus 0");
  await page.waitForTimeout(800);
  await shot("inspectcrew");
  assert.deepEqual(errors, []);
  console.log("Emergency crews on mobile passed");
} finally {
  await browser.close();
}
