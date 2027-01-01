// Short, locally synthesised cues. All timing here is wall-clock time so
// accelerated simulations don't accelerate playback or stack duplicate sounds.
const defaults = {
  theme: "auto",
  volume: 35,
  vehicles: true,
  alerts: true,
  ambience: false,
};
const key = "busline.preferences.v1";
export const preferences = { ...defaults };
try {
  Object.assign(preferences, JSON.parse(localStorage.getItem(key)));
} catch {}
export function saveSettings() {
  try {
    localStorage.setItem(key, JSON.stringify(preferences));
  } catch {}
  if (master) master.gain.setTargetAtTime(level(), ctx.currentTime, 0.013);
}
let ctx,
  master,
  noise,
  active = false;
const cooldown = new Map();
const level = () => (preferences.volume / 100) * 0.45;
function sync() {
  if (!ctx) return;
  if (!active || document.hidden || !preferences.volume)
    ctx.suspend().catch(() => {});
  else ctx.resume().catch(() => {});
}
export function audioActive(value) {
  active = value;
  cooldown.clear();
  if (value) unlock();
  else sync();
}
document.addEventListener("visibilitychange", sync);
function unlock() {
  if (!active || !preferences.volume) return;
  if (!ctx) {
    const Context = window.AudioContext || window.webkitAudioContext;
    if (!Context) return;
    try {
      ctx = new Context();
      master = ctx.createGain();
      master.gain.value = level();
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -12;
      master.connect(limiter).connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const data = noise.getChannelData(0);
      // A private noise source keeps sound generation independent of game rolls.
      const seed = crypto.getRandomValues(new Uint8Array(4096));
      for (let i = 0; i < data.length; i++)
        data[i] = seed[i % seed.length] / 128 - 1;
    } catch {
      ctx = null;
      return;
    }
  }
  if (ctx.state !== "running") sync();
}
for (const event of ["pointerdown", "keydown", "click"])
  document.addEventListener(event, unlock, true);
function voice(type, from, to, duration, volume, offset = 0, attack = 0.005) {
  const t = ctx.currentTime + offset,
    end = t + duration;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, t);
  env.gain.exponentialRampToValueAtTime(volume, t + attack);
  env.gain.exponentialRampToValueAtTime(0.0001, end);
  env.connect(master);
  let source, freq;
  if (type === "air") {
    source = ctx.createBufferSource();
    source.buffer = noise;
    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    filter.Q.value = 1.1;
    source.connect(filter).connect(env);
    freq = filter.frequency;
  } else {
    source = ctx.createOscillator();
    source.type = type;
    source.connect(env);
    freq = source.frequency;
  }
  freq.setValueAtTime(from, t);
  freq.exponentialRampToValueAtTime(to, end);
  source.start(t);
  source.stop(end + 0.01);
}
export function sound(event) {
  if (!ctx || !active || document.hidden || !preferences.volume) return;
  const group = ["arrival", "start", "ticket", "electric"].includes(event)
    ? "vehicles"
    : event === "birds" || event === "insects"
      ? "ambience"
      : "alerts";
  if (!preferences[group]) return;
  const now = performance.now(),
    bucket = group === "alerts" ? event : group;
  if (now < (cooldown.get(bucket) ?? 0)) return;
  cooldown.set(
    bucket,
    now +
      (group === "vehicles"
        ? 1050
        : group === "ambience"
          ? 12500
          : event === "node"
            ? 70
            : 750),
  );
  switch (event) {
    case "node":
      voice("sine", 870, 560, 0.105, 0.25);
      break;
    case "ticket":
      voice("air", 1400, 600, 0.13, 0.32);
      voice("sine", 1320, 1316, 0.29, 0.16, 0.05);
      voice("sine", 2130, 2122, 0.18, 0.05, 0.05);
      break;
    case "arrival":
      voice("air", 4000, 550, 0.5, 0.34, 0, 0.055);
      voice("triangle", 176, 76, 0.32, 0.1);
      break;
    case "electric":
      voice("sine", 290, 820, 0.62, 0.085, 0, 0.19);
      voice("air", 550, 1300, 0.75, 0.15, 0, 0.19);
      break;
    case "start":
      voice("triangle", 66, 165, 0.77, 0.3, 0, 0.14);
      voice("air", 330, 860, 0.82, 0.43, 0, 0.15);
      break;
    case "warning":
      for (const start of [0, 0.2])
        voice("triangle", 490, 315, 0.17, 0.23, start);
      break;
    case "reward":
      voice("sine", 930, 928, 0.64, 0.23);
      voice("sine", 1398, 1394, 0.58, 0.14, 0.1);
      voice("air", 5000, 2800, 0.18, 0.11);
      break;
    case "birds":
      voice("sine", 1950, 3460, 0.15, 0.045, 0, 0.05);
      voice("sine", 3140, 1760, 0.21, 0.045, 0.19, 0.04);
      break;
    case "insects":
      for (let i = 0; i < 5; i++)
        voice("sine", 3670, 3810, 0.065, 0.024, i * 0.095, 0.018);
      break;
  }
}
let seen = new WeakMap();
export function networkSounds(activity, theme) {
  if (!ctx || !active || document.hidden || !preferences.volume) return;
  let cue;
  for (const e of activity.values()) {
    if (seen.get(e) === e.on) continue;
    seen.set(e, e.on);
    if (e.fares) cue = "ticket";
    else if (e.off && !cue) cue = "arrival";
  }
  if (cue) sound(cue);
  sound(theme === "day" ? "birds" : "insects");
}
export function updateVolume() {
  saveSettings();
  if (preferences.volume) unlock();
  sync();
}
