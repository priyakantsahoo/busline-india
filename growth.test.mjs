import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const url = process.argv[2] ?? "http://localhost:3000/dist/";
  const page = await browser.newPage({
    viewport: { width: 1360, height: 840 },
  });
  page.setDefaultTimeout(4500);
  const errors = [];
  page.on("pageerror", (err) => errors.push(err.message));
  const click = (s) => page.click(s);
  const cmd = (c) => click('[data-cmd="' + c + '"]');
  const shot = (name) =>
    page.screenshot({ path: "/tmp/grow-" + name + ".png" });
  await page.goto(url);
  for (const region of [
    "east",
    "north",
    "south",
    "west",
    "central",
    "northeast",
  ]) {
    if (region === "north")
      await page.setViewportSize({ width: 390, height: 844 });
    for (const s of [
      "[data-do=new]",
      "[data-id=" + region + "]",
      "[data-do=empty]",
    ])
      await click(s);
    await page.waitForTimeout(850);
    await shot(region);
    await cmd("toggle");
    assert.match(await page.innerText("#expansion"), /6 of /);

    await cmd("Economy");
    assert.equal(await page.locator('aside [data-cmd^="city "]').count(), 6);
    await click("#goHome");
  }
  // Bring an active game to the minute before a successful review.
  const { state, startRegion, create, growthGoal } =
    await import("./engine.js");
  const { regions } = await import("./regions.js");
  startRegion(regions[0], "growth");
  create([0, 1], "Twin cities", 1, 0);
  state.time = 719;
  state.nextEvent = 960;
  state.nextFest = 1080;
  state.towns[1].qualified = growthGoal(1);
  await page.evaluate(
    ([key, data]) => localStorage.setItem(key, JSON.stringify(data)),
    [regions[0].key, state],
  );
  for (let pass = 0; pass < 2; pass++) {
    await page.reload();
    await click("[data-do=resume]");
    await click("[data-id=east]");
    await page.waitForTimeout(950);
    if (!pass) await shot("unlock");
    await cmd("toggle");
    await page.getByText(/Newest stop/).waitFor();
    assert.match(await page.innerText("#expansion"), /7 of 66/);
    await shot("progress");
    await page.getByText(/Newest stop/).click();
    assert.match(await page.innerText("aside"), /Growth target/);
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
