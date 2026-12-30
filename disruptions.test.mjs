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
  create([0, 8], "Coast", 1, 0);
  deploy(-1, 0, 0);
  state.buses[1].sinceService = 2300;
  state.routes[0].weather = { reason: "Thunderstorm", speed: 0, until: 550 };
  state.buses[0].load = [{ paid: 120, dest: 8, to: 8, origin: 0 }];
  state.routes[0].revenue = 120;
  await page.goto(process.argv[2] ?? "http://localhost:3000/dist/");
  await page.evaluate(
    ([key, s]) => localStorage.setItem(key, JSON.stringify(s)),
    [regions[0].key, state],
  );
  await page.reload();
  await tap("[data-do=resume]");
  await tap("[data-do=load]");
  await page.waitForTimeout(900);
  await tap("#alerts");
  await page.waitForSelector('#alertList [data-cmd="bus 0"]');
  assert.match(await page.innerText("#alertList"), /₹60 fares lost/);
  await shot("storm");
  await cmd("bus 0");
  await tap(".schedule summary");
  await page.selectOption("#autoMode", "km");
  await page.fill("#autoLimit", "1200");
  await cmd("saveSchedule");
  assert.match(await page.innerText(".schedule summary"), /1,?200/);
  await cmd("back");
  await cmd("P&L");
  const ledger = await page.innerText("[data-account=all]");
  assert.match(ledger, /Weather losses deducted from fares · ₹60/);
  assert.match(ledger, /Disruption fixes\s*₹1,000/);
  assert.deepEqual(errors, []);
  console.log("Storm alert, loss and mobile scheduling passed");
} finally {
  await browser.close();
}
