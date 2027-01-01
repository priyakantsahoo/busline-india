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
  create([0, 8], "Coastal", 4, 1);
  appointManager(0, true);
  state.time = 1800;
  state.nextEvent = state.nextFest = 2600;
  state.towns[8].activity = [{ slot: 5, paid: 180, electric: 1000 }];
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
  await cmd("manager");
  await cmd("engineering");
  assert.match(await page.innerText("aside"), /11d payback/);
  assert.match(await page.innerText("aside"), /On hold/);
  await page
    .getByText("Pending work", { exact: false })
    .first()
    .evaluate((el) => el.scrollIntoView());
  await page.screenshot({ path: "/tmp/returns.png" });
  await cmd("inbox");
  await cmd("grant -1");
  const saved = await page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key)),
    regions[0].key,
  );
  assert(saved.towns[8].assets.cafe);
  assert(!saved.towns[8].assets.charger);
  assert.deepEqual(errors, []);
  console.log("Mobile Engineering review and selective funding passed");
} finally {
  await browser.close();
}
