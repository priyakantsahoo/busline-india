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
  const cdp = await page.context().newCDPSession(page);
  const touch = (type, ...points) =>
    cdp.send("Input.dispatchTouchEvent", {
      type: "touch" + type,
      touchPoints: points.map(([x, y], id) => ({ x, y, id })),
    });
  const tap = (sel) => page.tap(sel);
  const cmd = (c) => tap('[data-cmd="' + c + '"]');
  const shot = (name) => page.screenshot({ path: "/tmp/" + name + ".png" });
  await page.goto(process.argv[2] ?? "http://localhost:3000/dist/");
  for (const s of [
    "[data-do=new]",
    "[data-id=east]",
    "[data-do=empty]",
  ])
    await tap(s);
  await page.waitForTimeout(850);
  await shot("portrait");
  await tap("#quick");
  await page.waitForTimeout(450);
  await shot("sketch");
  await touch("Start", [145, 448], [245, 448]);
  await touch("Move", [95, 448], [295, 448]);
  await touch("End");
  await touch("Start", [195, 448]);
  await touch("Move", [155, 418]);
  await touch("End");
  await page.waitForTimeout(200);
  assert.match(await page.innerText("aside"), /1 stop/);
  await page.touchscreen.tap(187, 322);
  await page.waitForTimeout(180);
  await shot("added");
  assert.match(await page.innerText("aside"), /2 stops/);
  await cmd("toggle");
  assert.match(await page.innerText("aside"), /Cuttack/);
  await cmd("toggle");
  await cmd("undo");
  assert.match(await page.innerText("aside"), /1 stop/);
  await page.touchscreen.tap(187, 322);
  await cmd("setup");
  await shot("setup");
  await cmd("confirm");
  await page.waitForTimeout(650);
  await shot("route");
  assert.match(await page.innerText(".journey"), /Kathajodi · Bridge/);
  await cmd("toggle");
  await touch("Start", [115, 820]);
  for (let i = 1; i <= 6; i++) {
    await page.waitForTimeout(35);
    await touch("Move", [115, 820 - i * 18]);
  }
  await page.waitForTimeout(130);
  await touch("End");
  await page.waitForSelector("aside:not(.compact)");
  await page.waitForTimeout(450);
  await cmd("back");
  await page.waitForTimeout(300);
  await shot("network");
  await cmd("Fleet");
  await shot("fleet");
  await cmd("bus 0");
  await page.waitForSelector(".journeyTrack");
  await cmd("toggle");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.waitForTimeout(600);
  await shot("land");
  await cmd("toggle");
  await shot("landopen");
  assert.deepEqual(errors, []);
  console.log(
    "Touch zoom, pan, stop selection, launch, sheet, fleet and rotation passed",
  );
} finally {
  await browser.close();
}
