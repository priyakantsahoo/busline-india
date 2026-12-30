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
  const { state, startRegion, buyIdle } = await import("./engine.js");
  const { regions } = await import("./regions.js");
  startRegion(regions[0], "empty");
  buyIdle(1, 0);
  buyIdle(0, 0);
  state.nextFest = state.time + 30;
  const load = async (s) => {
    await page.goto(process.argv[2] ?? "http://localhost:3000/dist/");
    await page.evaluate(
      (data) =>
        localStorage.setItem("busline.atlas.east", JSON.stringify(data)),
      s,
    );
    await page.reload();
    await tap("[data-do=resume]");
    await tap("[data-id=east]");
  };
  await load(state);
  await tap('[data-speed="0"]');
  await tap("#festival");
  await cmd("special 0");
  assert.match(await page.innerText("aside"), /Cancel reservation/);
  await shot("specialReserve");
  await tap('[data-speed="5"]');
  await page.waitForSelector("#festival[data-status=live]", {
    state: "attached",
    timeout: 10000,
  });
  await tap('[data-speed="0"]');
  await cmd("special 1");
  assert.match(await page.innerText("aside"), /Festival specials · 2/);
  await shot("specialActive");
  await tap("#goHome");
  const data = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("busline.atlas.east")),
  );
  assert.equal(data.routes.length, 1);
  data.time = data.challenge.end - 0.01;
  data.nextEvent = data.challenge.end + 300;
  for (const b of data.buses) {
    b.t = 0.9999;
    b.delay = 0;
  }
  await load(data);
  await page.waitForTimeout(1600);
  await tap("#festival");
  await shot("nextTown");
  assert.match(await page.innerText("aside"), /Koraput/);
  await tap("#goHome");
  const after = await page.evaluate(() =>
    JSON.parse(localStorage.getItem("busline.atlas.east")),
  );
  assert.equal(after.routes.length, 0);
  assert(after.buses.every((b) => b.r === -1 && !b.special));
  assert.deepEqual(errors, []);
  console.log(
    "Festival reservation, live deployment, automatic return and next host passed",
  );
} finally {
  await browser.close();
}
