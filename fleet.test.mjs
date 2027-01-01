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
  await page.goto(process.argv[2] ?? "http://localhost:3000/dist/");
  for (const s of ["[data-do=new]", "[data-id=east]", "[data-do=empty]"])
    await tap(s);
  await page.waitForTimeout(850);
  await cmd("toggle");
  await cmd("Fleet");
  await cmd("market");
  assert.deepEqual(
    await page
      .locator(".listing .coach")
      .evaluateAll((icons) => icons.map((icon) => Number(icon.dataset.model))),
    [0, 1, 2, 3, 4, 5, 6, 7, 8],
  );
  await shot("used");
  await tap(".listing:has([data-model='4']) summary");
  await cmd("used 4");
  await page.waitForSelector('aside > .coach[data-model="4"]');
  await shot("ev");
  assert.match(await page.innerText("#inspection"), /360 km range/);
  await cmd("maintain");
  await tap('[data-speed="5"]');
  await page.waitForSelector("[data-cmd=sell]", { timeout: 18000 });
  await cmd("sell");
  await tap("#accept");
  await page.waitForFunction(
    () => document.querySelector("#total").innerText === "0 buses",
  );
  await cmd("market");
  assert.equal(await page.locator('[data-cmd="used 4"]').count(), 0);
  await cmd("back");
  await cmd("buy -1");
  assert.equal(await page.inputValue("#assignment"), "-1");
  const profiles = new Set();
  for (const m of [0, 1, 3, 4, 5, 6, 7, 8, 2]) {
    await page.selectOption("#model", String(m));
    const preview = page.locator("aside > .coach");
    assert.equal(await preview.getAttribute("data-model"), String(m));
    profiles.add(await preview.innerHTML());
  }
  assert.equal(profiles.size, 9);
  await page.selectOption("#service", "1");
  await shot("sparebuy");
  await cmd("confirm");
  assert.match(await page.innerText("aside"), /Idle · 1/);
  assert.match(await page.innerText("aside"), /AC Cruiser/);
  await page.waitForSelector('.row .coach[data-model="2"]');
  await shot("idlefleet");
  await cmd("market");
  await tap('[data-speed="0"]');
  await cmd("plus 0");
  await cmd("plus 0");
  await cmd("plus 1");
  assert.match(await page.innerText("#basketStatus"), /3 of 3/);
  await page.fill("#marketBudget", "10000");
  assert.match(await page.innerText("#basketStatus"), /1 of 3/);
  await page.fill("#marketBudget", "60000");
  await shot("mixed-cart");
  await cmd("checkout");
  assert.match(await page.innerText("aside"), /Idle · 4/);
  await cmd("market");
  assert.equal(
    await page.innerText(".listing:has([data-model='0']) strong"),
    "1 available",
  );
  assert.deepEqual(errors, []);
  console.log("Mobile used purchase, EV details, service and sale passed");
} finally {
  await browser.close();
}
