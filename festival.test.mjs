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
  await cmd("Economy");
  await cmd("city 1");
  await cmd("transfer");
  await cmd("invest 2");
  await page.waitForTimeout(250);
  assert.match(await page.innerText("aside"), /VP pending/);
  await cmd("back");
  await cmd("Routes");
  await cmd("manager");
  await cmd("grant -1");
  await page.waitForFunction(() =>
    document.querySelector("#cash").textContent.includes("1,09,500"),
  );
  assert.match(await page.innerText("#cash"), /1,09,500/);
  await shot("invest");
  await cmd("toggle");
  page.setDefaultTimeout(8000);
  await tap("#festival");
  assert.equal(await page.locator("#eventChoice option").count(), 3);
  await page.selectOption("#eventChoice", "4");
  assert.match(await page.innerText("aside"), /Brass Casting Workshop/);
  assert.match(await page.innerText("aside"), /90 minutes/);
  await shot("craftfair");
  assert.equal(await page.locator('#eventChoice option[value="3"]').count(), 0);
  await page.selectOption("#eventChoice", "0");
  await shot("fest");
  await cmd("challenge 0");
  await cmd("planEvent");
  await page.waitForTimeout(1100);
  await shot("festPlan");
  await page.touchscreen.tap(195, 557);
  await cmd("setup");
  await cmd("confirm");
  await tap('[data-speed="5"]');
  await page.waitForSelector("#festival[data-status=live]", { timeout: 20000 });
  await tap("#festival");
  await shot("festLive");
  await tap("#goHome");
  await page.reload();
  await tap("[data-do=resume]");
  await tap("[data-id=east]");
  await page.waitForSelector("#festival[data-status=live]");
  assert.deepEqual(errors, []);
  console.log(
    "Festival challenge, mobile planning, launch, surge and resume passed",
  );
} finally {
  await browser.close();
}
