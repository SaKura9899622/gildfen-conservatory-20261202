// Gildfen Conservatory: layout, crops, season, and palette.
// Original names, plants and setting — a copper-framed glasshouse
// kept through the 28 days of Copperfall.

export const VIEW = { width: 1280, height: 720 };

export const SEASON = {
  name: "Copperfall",
  days: 28,
  weeks: 4,
};

export const TOOL = {
  seed: "seed",
  water: "water",
  harvest: "harvest",
  rest: "rest",
};

export const WEATHER = {
  clear: { id: "clear", label: "Bright glass", dry: 1, rain: 0 },
  drizzle: { id: "drizzle", label: "Pane drizzle", dry: 0, rain: 1 },
  heat: { id: "heat", label: "Forge heat", dry: 2, rain: 0 },
  mist: { id: "mist", label: "River mist", dry: 0, rain: 0 },
};

export const WEATHER_ORDER = ["clear", "drizzle", "heat", "mist"];

/** Six original crops. stages: 1 seed, 2 sprout, 3 leaf, 4 bud, 5 ripe. */
export const CROPS = {
  lumenpea: {
    id: "lumenpea",
    name: "Lumenpea",
    days: 4,
    seedCost: 2,
    value: 5,
    hue: 48,
    shape: "vine",
    blurb: "Climbing pods that glow like little lamps.",
  },
  cinderchard: {
    id: "cinderchard",
    name: "Cinderchard",
    days: 3,
    seedCost: 1,
    value: 3,
    hue: 8,
    shape: "leaf",
    blurb: "Crimson-veined leaves that like warm soil.",
  },
  honeyfig: {
    id: "honeyfig",
    name: "Honeyfig",
    days: 6,
    seedCost: 4,
    value: 9,
    hue: 28,
    shape: "tree",
    blurb: "A stubby fig with amber flesh.",
  },
  silkroot: {
    id: "silkroot",
    name: "Silkroot",
    days: 5,
    seedCost: 3,
    value: 7,
    hue: 320,
    shape: "root",
    blurb: "Pale roots spun as fine as thread.",
  },
  duskbloom: {
    id: "duskbloom",
    name: "Duskbloom",
    days: 4,
    seedCost: 2,
    value: 6,
    hue: 280,
    shape: "flower",
    blurb: "Evening flowers sold to the scent stalls.",
  },
  thimbleberry: {
    id: "thimbleberry",
    name: "Thimbleberry",
    days: 3,
    seedCost: 1,
    value: 4,
    hue: 340,
    shape: "bush",
    blurb: "Tiny tart berries that fill a thimble.",
  },
};

export const CROP_IDS = Object.keys(CROPS);

export const BEDS = 3;
export const PLOTS_PER_BED = 4;
export const PLOT_COUNT = BEDS * PLOTS_PER_BED;

/** Plot positions on the 1280x720 stage, inside the glasshouse floor. */
export function plotLayout() {
  const plots = [];
  const bedWidth = 420;
  const bedHeight = 78;
  const originX = 200;
  const originY = 188;
  const gapY = 22;
  for (let bed = 0; bed < BEDS; bed += 1) {
    const y = originY + bed * (bedHeight + gapY);
    for (let col = 0; col < PLOTS_PER_BED; col += 1) {
      const x = originX + 18 + col * (bedWidth / PLOTS_PER_BED);
      plots.push({
        index: bed * PLOTS_PER_BED + col,
        bed,
        col,
        x,
        y,
        w: 88,
        h: 62,
      });
    }
  }
  return plots;
}

/** Bottom and side chrome, kept clear of the three beds so every plot stays visible. */
export const HUD = {
  toolsY: 512,
  toolH: 42,
  toolW: 110,
  toolX: 28,
  toolGap: 12,
  seeds: { x: 28, y: 562, w: 430, h: 148 },
  basket: { x: 470, y: 562, w: 410, h: 148 },
  calendar: { x: 900, y: 96, w: 340, h: 268 },
  orders: { x: 900, y: 376, w: 340, h: 118 },
};

export const LAYOUT = plotLayout();

export const START = {
  coins: 12,
  seeds: {
    lumenpea: 4,
    cinderchard: 5,
    honeyfig: 2,
    silkroot: 3,
    duskbloom: 3,
    thimbleberry: 5,
  },
  cistern: 8,
  cisternMax: 10,
};

export const GOAL = {
  orders: 5,
  giltCoins: 80,
  sunlitCoins: 120,
};

export const PALETTE = {
  ink: "#2a1d14",
  paper: "#f3e6c8",
  copper: "#b56a32",
  copperLite: "#e0a05a",
  copperDark: "#6e3a16",
  soilDry: "#6a4528",
  soilWet: "#3a2414",
  wood: "#8a552e",
  glass: "rgba(170, 214, 214, 0.22)",
  gold: "#e8c45a",
};
