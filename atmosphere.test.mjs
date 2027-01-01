import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { state, startRegion, create, deploy } from "./engine.js";
import { regions } from "./regions.js";
import { daylight } from "./lighting.js";
for (const [hour, name] of [
  [0, "night"],
  [8, "day"],
  [13, "day"],
  [18, "evening"],
  [22, "night"],
  [24, "night"],
])
  assert.equal(daylight(hour * 60).theme, name);
const browser = await chromium.launch({
  executablePath: "/usr/bin/chromium",
  args: ["--no-sandbox"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  p.setDefaultTimeout(5500);
  const errors = [];
  p.on("pageerror", (e) => {
    errors.push(e.message);
    console.log(e.message);
  });
  await p.addInitScript(() => {
    window.cues = 0;
    const original = AudioContext.prototype.createOscillator;
    AudioContext.prototype.createOscillator = function () {
      window.cues++;
      window.audioState = this.state;
      return original.call(this);
    };
  });
  const click = (s) => p.click(s),
    shot = async (n) => {
      await p.waitForTimeout(580);
      await p.screenshot({ path: "/tmp/env-" + n + ".png" });
    };
  await p.goto(process.argv[2] ?? "http://localhost:3000/dist/");
  startRegion(regions[0], "empty");
  create([0, 1, 2, 3], "North", 1, 1);
  create([0, 8, 9], "Coast", 4, 0);
  create([0, 6, 7], "South", 2, 0);
  deploy(1, 0, 0, 1);
  state.buses[0].t = 0.62;
  state.buses[1].t = 0.52;
  state.buses[2].t = 0.51;
  state.buses[3].t = 0.52;
  state.time = 22 * 60;
  state.nextEvent = state.nextFest = 1700;
  await p.evaluate(
    ([k, s]) => localStorage.setItem(k, JSON.stringify(s)),
    [regions[0].key, state],
  );
  await p.reload();
  await click("[data-do=resume]");
  await click("[data-id=east]");
  await click('[data-speed="0"]');
  await shot("night");
  assert.equal(await p.getAttribute("body", "data-theme"), "night");
  await click("#settings");
  await shot("panel");
  const choose = (mode) => click('[data-theme-choice="' + mode + '"]');
  await choose("day");
  await p.waitForFunction(() => window.cues > 0);
  assert.equal(await p.evaluate(() => window.audioState), "running");
  await click("#mute");
  assert.equal(await p.inputValue("#volume"), "0");
  const cues = await p.evaluate(() => window.cues);
  await choose("evening");
  assert.equal(await p.evaluate(() => window.cues), cues);
  await click("#mute");
  await click("#ambience");
  await click(".envTop button");
  await shot("evening");
  await click("#settings");
  await choose("night");
  await click(".envTop button");
  await click('[data-cmd="toggle"]');
  await shot("network");
  await click('[data-cmd="Fleet"]');
  await shot("fleet");
  await p.setViewportSize({ width: 1320, height: 800 });
  await shot("desktop");
  for (const width of [320, 360, 375, 390, 412, 768, 1024, 1200]) {
    await p.setViewportSize({ width, height: 800 });
    const result = await p.evaluate(() => {
      const rect = (s) => document.querySelector(s).getBoundingClientRect();
      return [
        innerWidth,
        rect("#help").right,
        rect("#help").bottom,
        rect("header").bottom,
        rect("#metrics").bottom,
      ];
    });
    console.log(result);
    assert(
      result[1] <= width + 1 &&
        result[2] <= result[3] + 1 &&
        result[4] <= result[3] + 1,
    );
  }
  await p.reload();
  assert.equal(await p.getAttribute("body", "data-theme"), "night");
  assert.equal(await p.isChecked("#ambience"), true);
  assert.deepEqual(errors, []);
  console.log(
    "Game clock, lighting, sound, mute, saved settings and header fit passed",
  );
} finally {
  await browser.close();
}
