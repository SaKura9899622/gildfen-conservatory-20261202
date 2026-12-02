// Local logic test: plant, water, rest, harvest, sell, and finish a season.
import { TOOL } from "./game/src/config.js";
import {
  beginSeason,
  canHarvest,
  createSeason,
  harvestPlot,
  plant,
  restDay,
  sellOne,
  waterPlot,
} from "./game/src/sim.js";
import { stageShot } from "./game/src/shots.js";

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

let state = createSeason(3);
assert(state.screen === "title", "starts on title");
assert(state.plots.length === 12, "twelve plots");
assert(state.day === 1, "day 1");

state = beginSeason(state);
assert(state.screen === "play", "season begins");

state.selectedSeed = "cinderchard";
assert(plant(state, 0), "plant plot 0");
assert(state.plots[0].stage === 1, "seed stage");
assert(state.seeds.cinderchard === 4, "seed spent");

// Water and rest until ripe (chard is 3 days).
for (let i = 0; i < 8 && state.plots[0].stage < 5 && !state.ended; i += 1) {
  state.cistern = 10;
  waterPlot(state, 0);
  restDay(state);
}
assert(!state.ended || state.plots[0].stage >= 5, "season should not end before a short crop can ripen in a test loop");
// If ended somehow, fail clearly
if (state.ended) throw new Error("season ended too soon");
assert(state.plots[0].stage >= 5, `cinderchard should be ripe, stage=${state.plots[0].stage} day=${state.day}`);
assert(canHarvest(state, 0), "ripe is harvestable");
assert(harvestPlot(state, 0), "harvest");
assert(state.harvest.cinderchard >= 1, "basket gained chard");
const coins = state.coins;
assert(sellOne(state, "cinderchard"), "sell");
assert(state.coins > coins, "gilt increased");

// Shot stages expose required on-screen features.
for (const name of ["title", "play", "harvest", "end"]) {
  const shot = stageShot(name);
  assert(shot.state.plots.length === 12, `${name} has beds`);
  const stages = new Set(shot.state.plots.filter((p) => p.crop).map((p) => p.stage));
  if (name === "play" || name === "harvest") {
    assert(stages.size >= 3, `${name} shows several growth stages: ${[...stages]}`);
    assert(shot.state.tool === (name === "play" ? TOOL.water : TOOL.harvest), `${name} tool`);
    const seeds = Object.values(shot.state.seeds).reduce((a, b) => a + b, 0);
    const harvest = Object.values(shot.state.harvest).reduce((a, b) => a + b, 0);
    assert(seeds > 0 && harvest > 0, `${name} has seed and harvest inventory`);
    assert(shot.state.day >= 1, `${name} calendar day`);
  }
  if (name === "end") assert(shot.state.screen === "end" && shot.state.grade, "end has a grade");
}

// Drive a full season with a greedy gardener and confirm it ends with a grade.
state = beginSeason(createSeason(11));
let steps = 0;
while (!state.ended && steps < 80) {
  steps += 1;
  // plant empties, water everything, harvest ripes, then rest
  for (let i = 0; i < 12; i += 1) {
    if (!state.plots[i].crop) {
      for (const id of ["cinderchard", "thimbleberry", "lumenpea", "duskbloom", "silkroot", "honeyfig"]) {
        if (state.seeds[id] > 0) {
          state.selectedSeed = id;
          if (plant(state, i)) break;
        }
      }
    }
    state.cistern = 10;
    waterPlot(state, i);
    if (canHarvest(state, i)) harvestPlot(state, i);
  }
  restDay(state);
}
assert(state.ended, "season ends");
assert(state.screen === "end", "end screen");
assert(typeof state.grade === "string", "grade assigned");
assert(state.day === 28, `closed on day 28, got ${state.day}`);
console.log(JSON.stringify({
  ok: true,
  grade: state.grade,
  coins: state.coins,
  ordersFilled: state.ordersFilled,
  harvestedCount: state.harvestedCount,
  plantedCount: state.plantedCount,
  steps,
}));
