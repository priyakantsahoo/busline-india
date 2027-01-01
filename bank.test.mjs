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
  create([0, 8], "Coastal", 1, 1);
  create([0, 1, 2, 3], "Local", 1, 0);
  appointManager(0, true);
  appointManager(1, true);
  state.manager.maintenance = -500;
  state.manager.rate = 0;
  await page.goto(process.argv[2] ?? "http://localhost:3000/dist/");
  await page.evaluate(
    ([key, data]) => localStorage.setItem(key, JSON.stringify(data)),
    [regions[0].key, state],
  );
  await page.reload();
  await tap("[data-do=resume]");
  await tap("[data-id=east]");
  await tap('[data-speed="0"]');
  await page.waitForSelector("#debtAlert:visible");
  await tap("#debtAlert");
  const saved = () =>
    page.evaluate((k) => JSON.parse(localStorage.getItem(k)), regions[0].key);
  await cmd("bank");
  assert.equal(await page.inputValue("#loanMode"), "rescue");
  assert.equal(await page.inputValue("#principal"), "500");
  await page.selectOption("#loanTerm", "7");
  await page.screenshot({ path: "/tmp/bank-screen.png" });
  await cmd("borrow");
  const after = await saved();
  assert.equal(after.manager.maintenance, 0);
  assert.equal(after.bank.loans.length, 1);
  assert.equal(after.bank.loans[0].term, 7);
  await page.waitForSelector("#debtAlert", { state: "hidden" });
  await page.fill("#principal", "2000");
  await page.selectOption("#loanTerm", "30");
  await cmd("borrow");
  assert.equal((await saved()).cash, after.cash + 2000);
  await cmd("payLoan 2");
  assert.equal((await saved()).bank.loans.length, 1);
  await cmd("back");
  await cmd("back");
  await cmd("P&L");
  assert.match(
    await page.innerText("#cashBreakdown"),
    /Loans outstanding ₹500/,
  );
  await cmd("bank");
  await cmd("payLoan 1");
  assert.equal((await saved()).bank.loans.length, 0);
  assert.deepEqual(errors, []);
  console.log("Mobile rescue, expansion loan, repayment and P&L passed");
} finally {
  await browser.close();
}
