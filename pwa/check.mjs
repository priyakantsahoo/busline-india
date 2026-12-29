import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const context = await chromium.launchPersistentContext("", {
  viewport: { width: 1360, height: 840 },
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" || m.type() === "warning")
      console.log(m.text().slice(0, 150));
  });
  const cdp = await context.newCDPSession(page);
  const url = process.argv[2] ?? "http://localhost:3000/dist/";
  page.setDefaultTimeout(9000);
  await page.goto(url);
  await page.waitForFunction(() => !!navigator.serviceWorker?.controller);
  await page.waitForSelector("#install-app");
  const manifest = await cdp.send("Page.getAppManifest");
  assert.deepEqual(manifest.errors, []);
  assert.equal(JSON.parse(manifest.data).display, "standalone");
  const result = await cdp.send("Page.getInstallabilityErrors");
  console.log("Installability", result);
  assert.deepEqual(result.installabilityErrors, []);
  await context.setOffline(true);
  await page.reload();
  const click = (selector) => page.click(selector);
  await click("[data-do=new]");
  await click("[data-do=east]");
  await click("[data-id=odisha]");
  await click("[data-do=empty]");
  await page.waitForTimeout(650);
  await click('[data-speed="0"]');
  await click("#quick");
  await page.mouse.click(821, 623);
  await click("[data-cmd=setup]");
  await click("[data-cmd=confirm]");
  await click('[data-cmd="bus 0"]');
  await click("#goHome");
  await page.reload();
  await click("[data-do=resume]");
  await click("[data-id=odisha]");
  await page.waitForSelector("#quick");
  assert.match(await page.innerText("#total"), /^1 bus/);
  assert.deepEqual(errors, []);
  console.log("Offline route creation, save and resume passed");
} finally {
  await context.close();
}
