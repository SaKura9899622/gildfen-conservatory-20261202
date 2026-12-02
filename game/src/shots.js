// Deterministic screenshot stages. Each scene is a real season state
// drawn by the same renderer a player sees — never a composite.

import { CROPS, LAYOUT, TOOL } from "./config.js";
import { createSeason, emptyPlot } from "./sim.js";

function plot(crop, stage, water, wilt = false) {
  const p = emptyPlot();
  p.crop = crop;
  p.stage = stage;
  p.water = water;
  p.wilt = wilt;
  p.plantedDay = Math.max(1, 11 - CROPS[crop].days + Math.floor((stage - 1) * (CROPS[crop].days / 4)));
  return p;
}

function playState() {
  const state = createSeason(7);
  state.screen = "play";
  state.day = 11;
  state.weather = "clear";
  state.coins = 36;
  state.cistern = 6;
  state.tool = TOOL.water;
  state.selectedSeed = "duskbloom";
  state.seeds = { lumenpea: 3, cinderchard: 4, honeyfig: 2, silkroot: 2, duskbloom: 3, thimbleberry: 4 };
  state.harvest = { lumenpea: 2, cinderchard: 3, honeyfig: 0, silkroot: 1, duskbloom: 2, thimbleberry: 4 };
  state.ordersFilled = 2;
  state.plantedCount = 14;
  state.harvestedCount = 9;
  state.wateredCount = 22;
  state.message = "A long pour. The soil darkens.";
  state.orders = [
    { id: "shot-a", crop: "honeyfig", need: 2, due: 14, paid: 22, filled: false },
    { id: "shot-b", crop: "lumenpea", need: 3, due: 16, paid: 19, filled: false },
  ];
  // Mixed stages across the twelve beds, including seed through ripe.
  const staged = [
    plot("cinderchard", 5, 2),
    plot("cinderchard", 3, 1),
    plot("lumenpea", 4, 3),
    plot("lumenpea", 2, 1),
    plot("honeyfig", 3, 2),
    plot("honeyfig", 1, 2),
    plot("silkroot", 5, 2),
    plot("silkroot", 2, 0, true),
    plot("duskbloom", 5, 3),
    plot("duskbloom", 4, 2),
    plot("thimbleberry", 3, 1),
    emptyPlot(),
  ];
  staged[11].water = 1;
  state.plots = staged;
  return state;
}

export function stageShot(name) {
  if (name === "play") {
    const state = playState();
    const target = LAYOUT[8]; // ripe duskbloom, mid-pour
    return {
      state,
      gardener: {
        x: target.x + target.w / 2 + 36,
        y: target.y + target.h + 44,
        facing: -1,
        action: "water",
        actionT: 0.4,
      },
      hover: 8,
      time: 0.22,
      particles: waterBurst(target.x + target.w / 2, target.y + 20),
    };
  }
  if (name === "harvest") {
    const state = playState();
    state.tool = TOOL.harvest;
    state.weather = "mist";
    state.day = 18;
    state.message = "Cut ripe Duskbloom into the basket.";
    state.harvest.duskbloom = 3;
    const target = LAYOUT[8];
    return {
      state,
      gardener: {
        x: target.x + target.w / 2 + 36,
        y: target.y + target.h + 44,
        facing: -1,
        action: "harvest",
        actionT: 0.3,
      },
      hover: 8,
      time: 0.4,
      particles: sparkBurst(target.x + target.w / 2, target.y + 10),
    };
  }
  if (name === "end") {
    const state = playState();
    state.screen = "end";
    state.ended = true;
    state.day = 28;
    state.weather = "clear";
    state.coins = 128;
    state.ordersFilled = 6;
    state.harvestedCount = 27;
    state.plantedCount = 31;
    state.wateredCount = 54;
    state.grade = "Sunlit";
    state.message = "Copperfall closes. Grade: Sunlit.";
    state.tool = TOOL.water;
    return {
      state,
      gardener: { x: 520, y: 430, facing: 1, action: "idle", actionT: 0 },
      hover: -1,
      time: 0.15,
      particles: [],
    };
  }
  // title
  const state = playState();
  state.screen = "title";
  state.day = 1;
  state.weather = "clear";
  state.tool = TOOL.water;
  state.message = "";
  return {
    state,
    gardener: { x: 560, y: 500, facing: 1, action: "idle", actionT: 0 },
    hover: -1,
    time: 0.18,
    particles: [],
  };
}

function waterBurst(x, y) {
  const list = [];
  for (let i = 0; i < 14; i += 1) {
    list.push({
      kind: "water",
      x: x + (i - 7) * 2.4,
      y: y + 8 + (i % 4) * 5,
      life: 0.7 - i * 0.02,
    });
  }
  return list;
}

function sparkBurst(x, y) {
  const list = [];
  for (let i = 0; i < 12; i += 1) {
    const a = (Math.PI * 2 * i) / 12;
    list.push({
      kind: "spark",
      x: x + Math.cos(a) * 12,
      y: y + Math.sin(a) * 8,
      life: 0.8,
    });
  }
  return list;
}

export function shotNameFromQuery() {
  const params = new URLSearchParams(window.location.search);
  return params.get("shot");
}
