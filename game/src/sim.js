// Pure Copperfall season rules: no DOM, safe to exercise from Node.

import { BEDS, CROP_IDS, CROPS, GOAL, PLOT_COUNT, START, SEASON, TOOL, WEATHER, WEATHER_ORDER } from "./config.js";

export function emptyPlot() {
  return {
    crop: null,
    stage: 0,
    water: 0,
    thirsty: 0,
    wilt: false,
    dead: false,
    plantedDay: 0,
  };
}

export function mulberry(seed) {
  let t = seed >>> 0;
  return function next() {
    t += 0x6d2b79f5;
    let r = Math.imul(t ^ (t >>> 15), 1 | t);
    r ^= r + Math.imul(r ^ (r >>> 7), 61 | r);
    return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
  };
}

export function startingSeeds() {
  return { ...START.seeds };
}

export function emptyHarvest() {
  const harvest = {};
  for (const id of CROP_IDS) harvest[id] = 0;
  return harvest;
}

export function rollWeather(rand, day) {
  if (day <= 2) return "clear";
  const roll = rand();
  if (roll < 0.38) return "clear";
  if (roll < 0.62) return "drizzle";
  if (roll < 0.82) return "heat";
  return "mist";
}

export function makeOrder(rand, day) {
  const id = CROP_IDS[Math.floor(rand() * CROP_IDS.length)];
  const crop = CROPS[id];
  const need = 2 + Math.floor(rand() * 3);
  const due = Math.min(SEASON.days, day + 4 + Math.floor(rand() * 4));
  return {
    id: `ord-${day}-${id}-${need}`,
    crop: id,
    need,
    due,
    paid: crop.value * need + 4,
    filled: false,
  };
}

export function createSeason(seed = 1) {
  const rand = mulberry(seed);
  const plots = [];
  for (let i = 0; i < PLOT_COUNT; i += 1) plots.push(emptyPlot());
  const orders = [makeOrder(rand, 1), makeOrder(rand, 1)];
  // Keep the two opening orders on different crops when we can.
  if (orders[0].crop === orders[1].crop) {
    const next = CROP_IDS.find((id) => id !== orders[0].crop);
    orders[1].crop = next;
    orders[1].paid = CROPS[next].value * orders[1].need + 4;
    orders[1].id = `ord-1-${next}-${orders[1].need}`;
  }
  return {
    seed,
    screen: "title",
    day: 1,
    weather: "clear",
    coins: START.coins,
    cistern: START.cistern,
    tool: TOOL.water,
    selectedSeed: "cinderchard",
    plots,
    seeds: startingSeeds(),
    harvest: emptyHarvest(),
    orders,
    ordersFilled: 0,
    sold: 0,
    harvestedCount: 0,
    wateredCount: 0,
    plantedCount: 0,
    message: "Fill the Hearthmarket ledger before Copperfall ends.",
    log: ["The glasshouse wakes to a clear first morning."],
    ended: false,
    grade: null,
    muted: false,
  };
}

export function weatherOf(state) {
  return WEATHER[state.weather] ?? WEATHER.clear;
}

export function cropOf(id) {
  return CROPS[id] ?? null;
}

export function canPlant(state, index) {
  const plot = state.plots[index];
  if (!plot || state.ended) return false;
  if (plot.crop && !plot.dead) return false;
  const id = state.selectedSeed;
  return Boolean(CROPS[id] && state.seeds[id] > 0);
}

export function plant(state, index) {
  if (!canPlant(state, index)) return false;
  const id = state.selectedSeed;
  const plot = state.plots[index];
  state.seeds[id] -= 1;
  plot.crop = id;
  plot.stage = 1;
  plot.water = Math.max(plot.water, 1);
  plot.thirsty = 0;
  plot.wilt = false;
  plot.dead = false;
  plot.plantedDay = state.day;
  state.plantedCount += 1;
  state.message = `Sowed ${CROPS[id].name} in bed ${plotBedName(index)}.`;
  pushLog(state, state.message);
  return true;
}

export function canWater(state, index) {
  const plot = state.plots[index];
  if (!plot || state.ended) return false;
  if (state.cistern <= 0) return false;
  return plot.water < 3;
}

export function waterPlot(state, index) {
  if (!canWater(state, index)) {
    if (state.cistern <= 0) state.message = "The cistern is empty. Rest a day, or wait for drizzle.";
    return false;
  }
  const plot = state.plots[index];
  state.cistern -= 1;
  plot.water = Math.min(3, plot.water + 2);
  plot.thirsty = 0;
  if (plot.wilt && !plot.dead) plot.wilt = false;
  state.wateredCount += 1;
  state.message = "A long pour. The soil darkens.";
  return true;
}

export function canHarvest(state, index) {
  const plot = state.plots[index];
  return Boolean(plot && plot.crop && plot.stage >= 5 && !plot.dead && !state.ended);
}

export function harvestPlot(state, index) {
  if (!canHarvest(state, index)) return false;
  const plot = state.plots[index];
  const id = plot.crop;
  const yieldCount = plot.wilt ? 1 : 1;
  state.harvest[id] += yieldCount;
  state.harvestedCount += yieldCount;
  const name = CROPS[id].name;
  state.message = plot.wilt ? `Cut a wilted ${name}. It will sell for less.` : `Cut ripe ${name} into the basket.`;
  pushLog(state, state.message);
  plot.crop = null;
  plot.stage = 0;
  plot.wilt = false;
  plot.dead = false;
  plot.plantedDay = 0;
  tryFillOrders(state);
  return true;
}

export function useToolOnPlot(state, index) {
  if (state.screen !== "play" || state.ended) return { ok: false, action: "none" };
  if (state.tool === TOOL.seed) return { ok: plant(state, index), action: "plant" };
  if (state.tool === TOOL.water) return { ok: waterPlot(state, index), action: "water" };
  if (state.tool === TOOL.harvest) return { ok: harvestPlot(state, index), action: "harvest" };
  if (state.tool === TOOL.rest) return { ok: restDay(state), action: "rest" };
  return { ok: false, action: "none" };
}

export function sellOne(state, id) {
  if (state.ended || !CROPS[id] || state.harvest[id] <= 0) return false;
  const wiltPenalty = 0; // wilt already reduced yield at harvest
  const value = CROPS[id].value - wiltPenalty;
  state.harvest[id] -= 1;
  state.coins += value;
  state.sold += 1;
  state.message = `Sold ${CROPS[id].name} for ${value} gilt.`;
  return true;
}

export function buySeed(state, id) {
  if (state.ended || !CROPS[id]) return false;
  const cost = CROPS[id].seedCost;
  if (state.coins < cost) {
    state.message = "Not enough gilt for that packet.";
    return false;
  }
  state.coins -= cost;
  state.seeds[id] += 1;
  state.message = `Bought a packet of ${CROPS[id].name}.`;
  return true;
}

export function tryFillOrders(state) {
  for (const order of state.orders) {
    if (order.filled) continue;
    if (state.harvest[order.crop] >= order.need) {
      state.harvest[order.crop] -= order.need;
      state.coins += order.paid;
      order.filled = true;
      state.ordersFilled += 1;
      state.message = `Hearthmarket order filled: ${order.need} ${CROPS[order.crop].name}. +${order.paid} gilt.`;
      pushLog(state, state.message);
    }
  }
}

export function restDay(state) {
  if (state.ended || state.screen !== "play") return false;
  const rand = mulberry(state.seed + state.day * 9973);
  const weather = weatherOf(state);

  if (weather.rain > 0) {
    state.cistern = Math.min(START.cisternMax, state.cistern + 4);
    for (const plot of state.plots) plot.water = Math.min(3, plot.water + weather.rain);
  } else {
    state.cistern = Math.min(START.cisternMax, state.cistern + (state.weather === "mist" ? 1 : 0));
  }

  for (const plot of state.plots) {
    if (!plot.crop || plot.dead) {
      plot.water = Math.max(0, plot.water - weather.dry);
      continue;
    }
    plot.water = Math.max(0, plot.water - weather.dry);
    if (weather.rain > 0) plot.water = Math.min(3, plot.water + weather.rain);
    if (plot.water <= 0) {
      plot.thirsty += 1;
      if (plot.thirsty >= 2) plot.wilt = true;
      if (plot.thirsty >= 4) {
        plot.dead = true;
        plot.stage = 0;
        plot.crop = null;
        plot.wilt = false;
      }
    } else {
      plot.thirsty = 0;
      if (plot.wilt && plot.water >= 2) plot.wilt = false;
      if (plot.stage >= 1 && plot.stage < 5) {
        // Grow a stage when watered; slower crops need their day count.
        const age = state.day - plot.plantedDay + 1;
        const needed = CROPS[plot.crop].days;
        const expected = Math.min(5, 1 + Math.floor((age / needed) * 4));
        if (expected > plot.stage) plot.stage = expected;
        else if (plot.water >= 2 && plot.stage < 5 && rand() < 0.35) plot.stage += 1;
      }
    }
  }

  // Expire missed orders, add new ones.
  for (const order of state.orders) {
    if (!order.filled && state.day >= order.due) {
      order.lapsed = true;
    }
  }
  state.orders = state.orders.filter((order) => !order.filled && !order.lapsed);
  while (state.orders.length < 2 && state.day < SEASON.days) {
    state.orders.push(makeOrder(rand, state.day + 1));
  }

  if (state.day >= SEASON.days) {
    endSeason(state);
    return true;
  }

  state.day += 1;
  state.weather = rollWeather(rand, state.day);
  state.message = `Day ${state.day} of ${SEASON.name}. ${weatherOf(state).label}.`;
  pushLog(state, state.message);
  tryFillOrders(state);
  return true;
}

export function endSeason(state) {
  state.ended = true;
  state.screen = "end";
  // Auto-sell leftovers for the ledger.
  let leftover = 0;
  for (const id of CROP_IDS) {
    leftover += state.harvest[id] * CROPS[id].value;
    state.coins += state.harvest[id] * CROPS[id].value;
    state.harvest[id] = 0;
  }
  const coins = state.coins;
  const orders = state.ordersFilled;
  let grade = "Tin";
  if (orders >= GOAL.orders && coins >= GOAL.sunlitCoins) grade = "Sunlit";
  else if (orders >= GOAL.orders || coins >= GOAL.giltCoins) grade = "Gilt";
  else if (coins >= 40 || orders >= 3) grade = "Copper";
  else if (coins >= 20 || orders >= 1) grade = "Brass";
  state.grade = grade;
  state.message = leftover
    ? `Copperfall closes. Leftover harvest sold for ${leftover} gilt. Grade: ${grade}.`
    : `Copperfall closes. Grade: ${grade}.`;
  pushLog(state, state.message);
}

export function beginSeason(state) {
  if (state.screen === "title" || state.screen === "end") {
    // keep seed, but starting a new run from end resets with a new seed derived from the old
  }
  const next = createSeason(state.screen === "end" ? state.seed + 17 : state.seed);
  next.screen = "play";
  next.message = "Pick a seed, sow a bed, and keep the can close.";
  return next;
}

export function togglePause(state) {
  if (state.ended) return state;
  if (state.screen === "play") {
    state.screen = "pause";
    return state;
  }
  if (state.screen === "pause") {
    state.screen = "play";
    return state;
  }
  return state;
}

export function plotBedName(index) {
  const bed = Math.floor(index / 4) + 1;
  const col = (index % 4) + 1;
  return `${bed}${["A", "B", "C", "D"][col - 1]}`;
}

export function pushLog(state, line) {
  state.log.push(line);
  if (state.log.length > 12) state.log.shift();
}

export function inventoryCounts(state) {
  const seeds = CROP_IDS.map((id) => ({ id, count: state.seeds[id], crop: CROPS[id] }));
  const harvest = CROP_IDS.map((id) => ({ id, count: state.harvest[id], crop: CROPS[id] }));
  return { seeds, harvest };
}

export function seasonScore(state) {
  return {
    coins: state.coins,
    ordersFilled: state.ordersFilled,
    harvestedCount: state.harvestedCount,
    plantedCount: state.plantedCount,
    grade: state.grade,
  };
}

export { BEDS, PLOT_COUNT, WEATHER_ORDER };
