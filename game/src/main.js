// Boot, loop, and input for Gildfen Conservatory.

import { TOOL } from "./config.js";
import { bindInput, moveFromKeys, toolFromKey } from "./input.js";
import { createAudio } from "./audio.js";
import {
  beginSeason,
  canHarvest,
  canPlant,
  createSeason,
  restDay,
  sellOne,
  togglePause,
  useToolOnPlot,
} from "./sim.js";
import {
  drawFrame,
  fitCanvas,
  hitHarvest,
  hitPlot,
  hitSeed,
  hitTool,
  plotCenter,
  resizeCanvas,
} from "./render.js";
import { shotNameFromQuery, stageShot } from "./shots.js";

const canvas = document.getElementById("game");
const status = document.getElementById("status");
const audio = createAudio();
const shot = shotNameFromQuery();

let state = createSeason(1);
let gardener = { x: 520, y: 500, facing: 1, action: "idle", actionT: 0 };
let particles = [];
let hover = -1;
let clock = 0;
let ready = false;
let last = 0;

const ctx = resizeCanvas(canvas);
fitCanvas(canvas);
window.addEventListener("resize", () => fitCanvas(canvas));

if (shot) {
  const staged = stageShot(shot);
  state = staged.state;
  gardener = staged.gardener;
  particles = staged.particles;
  hover = staged.hover;
  clock = staged.time;
  announce();
  drawFrame(ctx, { state, gardener, particles, hover, time: clock });
  markReady(shot);
} else {
  const input = bindInput(canvas, {
    move(x, y) {
      hover = state.screen === "play" ? hitPlot(x, y) : -1;
    },
    down(x, y) {
      audio.resume();
      audio.startAmbient();
      handleClick(x, y);
    },
    key(code, key) {
      audio.resume();
      return handleKey(code, key);
    },
  });
  last = performance.now();
  const tick = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    clock += dt;
    stepMove(dt, input.keys);
    stepParticles(dt);
    maybePollen(dt);
    if (gardener.actionT > 0) {
      gardener.actionT -= dt;
      if (gardener.actionT <= 0) gardener.action = "idle";
    }
    drawFrame(ctx, { state, gardener, particles, hover, time: clock });
    if (!ready) markReady("live");
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function markReady(label) {
  ready = true;
  document.documentElement.dataset.shotReady = "1";
  if (shot) document.title = `Gildfen Conservatory · ${label}`;
}

function handleClick(x, y) {
  if (state.screen === "title") {
    startRun();
    return;
  }
  if (state.screen === "end") {
    state = beginSeason(state);
    resetGardener();
    announce();
    return;
  }
  if (state.screen === "pause") {
    togglePause(state);
    announce();
    return;
  }
  const tool = hitTool(x, y);
  if (tool) {
    if (tool === TOOL.rest) {
      doRest();
      return;
    }
    state.tool = tool;
    audio.click();
    announce();
    return;
  }
  const seed = hitSeed(x, y);
  if (seed) {
    state.selectedSeed = seed;
    state.tool = TOOL.seed;
    audio.click();
    state.message = `${seedLabel(seed)} selected.`;
    announce();
    return;
  }
  const crop = hitHarvest(x, y);
  if (crop) {
    if (sellOne(state, crop)) audio.click();
    announce();
    return;
  }
  const index = hitPlot(x, y);
  if (index >= 0) actOnPlot(index, true);
}

function handleKey(code, key) {
  if (code === "KeyM") {
    state.muted = !state.muted;
    audio.setMuted(state.muted);
    state.message = state.muted ? "The conservatory is quiet." : "The conservatory hums again.";
    announce();
    return true;
  }
  if (code === "Escape") {
    if (state.screen === "play" || state.screen === "pause") {
      togglePause(state);
      announce();
    }
    return true;
  }
  if (code === "Enter") {
    if (state.screen === "title") startRun();
    else if (state.screen === "end") {
      state = beginSeason(state);
      resetGardener();
      announce();
    } else if (state.screen === "pause") {
      togglePause(state);
      announce();
    }
    return true;
  }
  if (code === "KeyR" && state.screen !== "title") {
    state = beginSeason({ ...state, screen: "end", seed: state.seed });
    resetGardener();
    announce();
    return true;
  }
  if (state.screen !== "play") return false;
  const tool = toolFromKey(code);
  if (tool) {
    if (tool === TOOL.rest) {
      doRest();
      return true;
    }
    state.tool = tool;
    audio.click();
    announce();
    return true;
  }
  if (code === "Space") {
    const index = nearestPlot(gardener.x, gardener.y - 20);
    if (index >= 0) actOnPlot(index, false);
    return true;
  }
  if (key === "[" || key === "]") {
    const ids = Object.keys(state.seeds);
    const i = ids.indexOf(state.selectedSeed);
    const next = ids[(i + (key === "]" ? 1 : ids.length - 1)) % ids.length];
    state.selectedSeed = next;
    state.tool = TOOL.seed;
    announce();
    return true;
  }
  return false;
}

function startRun() {
  state = beginSeason(state);
  resetGardener();
  audio.click();
  audio.startAmbient();
  announce();
}

function doRest() {
  const ok = restDay(state);
  if (ok) {
    audio.rest();
    if (state.ended) audio.win();
    announce();
  }
}

function actOnPlot(index, walk) {
  if (walk) walkToPlot(index);
  const result = useToolOnPlot(state, index);
  if (!result.ok) {
    if (state.tool === TOOL.seed && !canPlant(state, index)) {
      state.message = state.seeds[state.selectedSeed] <= 0 ? "That packet is empty." : "That bed is already sown.";
    } else if (state.tool === TOOL.harvest && !canHarvest(state, index)) {
      state.message = "Nothing ripe in that bed.";
    }
    announce();
    return;
  }
  gardener.action = result.action;
  gardener.actionT = result.action === "water" ? 0.55 : 0.35;
  if (result.action === "water") {
    audio.water();
    burst(index, "water");
  } else if (result.action === "plant") audio.plant();
  else if (result.action === "harvest") {
    audio.harvest();
    burst(index, "spark");
  }
  announce();
}

function walkToPlot(index) {
  const c = plotCenter(index);
  gardener.facing = c.x < gardener.x ? -1 : 1;
  gardener.x = c.x + 32;
  gardener.y = c.y + 52;
}

function nearestPlot(x, y) {
  let best = -1;
  let bestD = 78;
  for (const layout of (globalThis.__layout || [])) {}
  // LAYOUT is imported through plotCenter; use hit of nearby tiles via plotCenter loop in render.
  // Recompute from known twelve centres via successive hit boxes is enough:
  for (let index = 0; index < 12; index += 1) {
    const c = plotCenter(index);
    const d = Math.hypot(c.x - x, c.y - y);
    if (d < bestD) {
      bestD = d;
      best = index;
    }
  }
  return best;
}

function stepMove(dt, keys) {
  if (state.screen !== "play") return;
  const v = moveFromKeys(keys);
  if (v.x === 0 && v.y === 0) return;
  const speed = 180;
  gardener.x = clamp(gardener.x + v.x * speed * dt, 180, 820);
  gardener.y = clamp(gardener.y + v.y * speed * dt, 300, 560);
  if (v.x !== 0) gardener.facing = v.x < 0 ? -1 : 1;
}

function burst(index, kind) {
  const c = plotCenter(index);
  for (let i = 0; i < 10; i += 1) {
    const a = (Math.PI * 2 * i) / 10;
    particles.push({
      kind,
      x: c.x + (kind === "water" ? (Math.random() - 0.5) * 20 : 0),
      y: c.y - (kind === "water" ? 8 : 16),
      vx: kind === "water" ? (Math.random() - 0.5) * 20 : Math.cos(a) * 40,
      vy: kind === "water" ? 30 + Math.random() * 20 : Math.sin(a) * 30 - 20,
      life: 0.75,
    });
  }
}

function maybePollen(dt) {
  if (state.screen === "title") return;
  if (Math.random() < dt * 2) {
    particles.push({
      kind: "pollen",
      x: 200 + Math.random() * 600,
      y: 220 + Math.random() * 200,
      vx: 6 + Math.random() * 10,
      vy: -8 + Math.random() * 4,
      life: 1.4,
    });
  }
}

function stepParticles(dt) {
  for (const p of particles) {
    p.x += (p.vx ?? 0) * dt;
    p.y += (p.vy ?? 0) * dt;
    p.life -= dt * 1.2;
  }
  particles = particles.filter((p) => p.life > 0);
}

function resetGardener() {
  gardener = { x: 520, y: 500, facing: 1, action: "idle", actionT: 0 };
}

function seedLabel(id) {
  const names = {
    lumenpea: "Lumenpea",
    cinderchard: "Cinderchard",
    honeyfig: "Honeyfig",
    silkroot: "Silkroot",
    duskbloom: "Duskbloom",
    thimbleberry: "Thimbleberry",
  };
  return names[id] ?? id;
}

function announce() {
  if (!status) return;
  status.textContent = `${state.screen}. Day ${state.day}. ${state.weather}. ${state.coins} gilt. ${state.message}`;
}

function clamp(v, a, b) {
  return Math.max(a, Math.min(b, v));
}
