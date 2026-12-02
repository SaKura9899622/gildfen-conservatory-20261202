// Canvas renderer for Gildfen Conservatory. Every frame is drawn from the
// live season state so screenshots are real game frames, not composites.

import { CROP_IDS, CROPS, HUD, LAYOUT, PALETTE, SEASON, TOOL, VIEW, WEATHER } from "./config.js";

export const SCREEN = {
  title: "title",
  play: "play",
  pause: "pause",
  end: "end",
};

export function resizeCanvas(canvas, view = VIEW) {
  const dpr = Math.max(1, Math.min(2, window.devicePixelRatio || 1));
  canvas.width = view.width * dpr;
  canvas.height = view.height * dpr;
  const ctx = canvas.getContext("2d");
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  return ctx;
}

export function fitCanvas(canvas) {
  const w = window.innerWidth;
  const h = window.innerHeight;
  const scale = Math.min(w / VIEW.width, h / VIEW.height);
  canvas.style.width = `${Math.round(VIEW.width * scale)}px`;
  canvas.style.height = `${Math.round(VIEW.height * scale)}px`;
  canvas.style.left = `${Math.round((w - VIEW.width * scale) / 2)}px`;
  canvas.style.top = `${Math.round((h - VIEW.height * scale) / 2)}px`;
}

export function drawFrame(ctx, snapshot) {
  const { state, gardener, particles, hover, time } = snapshot;
  ctx.clearRect(0, 0, VIEW.width, VIEW.height);
  drawSky(ctx, state, time);
  drawHills(ctx, state);
  drawGlasshouse(ctx, state, time);
  drawBeds(ctx, state, hover);
  drawCrops(ctx, state, time);
  drawCistern(ctx, state);
  drawGardener(ctx, state, gardener, time);
  for (const p of particles) drawParticle(ctx, p);
  drawCalendar(ctx, state);
  drawOrders(ctx, state);
  drawInventories(ctx, state);
  drawTools(ctx, state);
  drawTopBar(ctx, state);
  drawMessage(ctx, state);
  if (state.screen === "title") drawTitle(ctx, state, time);
  if (state.screen === "pause") drawPause(ctx, state);
  if (state.screen === "end") drawEnd(ctx, state, time);
}

function drawSky(ctx, state, time) {
  const hour = (time % 1);
  const weather = state.weather;
  const top = weather === "heat" ? "#f0a45a" : weather === "drizzle" ? "#6d7f90" : weather === "mist" ? "#9aa7a4" : "#6fa0c4";
  const mid = weather === "heat" ? "#f3c98a" : weather === "drizzle" ? "#8a9aaa" : weather === "mist" ? "#c5d0c8" : "#f0c989";
  const bot = weather === "heat" ? "#e8894a" : "#d9b07a";
  const g = ctx.createLinearGradient(0, 0, 0, 420);
  g.addColorStop(0, top);
  g.addColorStop(0.55, mid);
  g.addColorStop(1, bot);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  // soft sun
  if (weather !== "drizzle") {
    ctx.save();
    ctx.globalAlpha = weather === "heat" ? 0.9 : 0.55;
    const sx = weather === "heat" ? 980 : 1040;
    const sy = weather === "heat" ? 90 : 70;
    const rad = ctx.createRadialGradient(sx, sy, 10, sx, sy, 160);
    rad.addColorStop(0, "#fff4c8");
    rad.addColorStop(0.3, "rgba(255, 210, 120, 0.7)");
    rad.addColorStop(1, "rgba(255, 180, 80, 0)");
    ctx.fillStyle = rad;
    ctx.beginPath();
    ctx.arc(sx, sy, 160, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  if (weather === "drizzle") drawRain(ctx, time);
  if (weather === "mist") {
    ctx.fillStyle = "rgba(220, 230, 226, 0.18)";
    ctx.fillRect(0, 280, VIEW.width, 280);
  }
}

function drawRain(ctx, time) {
  ctx.save();
  ctx.strokeStyle = "rgba(220, 230, 240, 0.35)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  for (let i = 0; i < 80; i += 1) {
    const x = ((i * 97 + time * 420) % (VIEW.width + 40)) - 20;
    const y = ((i * 53 + time * 680) % (VIEW.height + 40)) - 20;
    ctx.moveTo(x, y);
    ctx.lineTo(x + 4, y + 14);
  }
  ctx.stroke();
  ctx.restore();
}

function drawHills(ctx, state) {
  ctx.fillStyle = "#3d5a3a";
  ctx.beginPath();
  ctx.moveTo(0, 360);
  ctx.quadraticCurveTo(200, 300, 420, 340);
  ctx.quadraticCurveTo(700, 280, 1280, 350);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.fill();
  ctx.fillStyle = "#2f4a30";
  ctx.beginPath();
  ctx.moveTo(0, 400);
  ctx.quadraticCurveTo(300, 350, 640, 400);
  ctx.quadraticCurveTo(980, 330, 1280, 390);
  ctx.lineTo(1280, 720);
  ctx.lineTo(0, 720);
  ctx.fill();
}

function drawGlasshouse(ctx, state, time) {
  const x = 86;
  const y = 92;
  const w = 780;
  const h = 410;
  // floor
  const floor = ctx.createLinearGradient(0, 360, 0, 590);
  floor.addColorStop(0, "#5a3a22");
  floor.addColorStop(1, "#3a2416");
  ctx.fillStyle = floor;
  ctx.fillRect(x + 10, 360, w - 20, 210);
  // back wall glass
  ctx.fillStyle = "rgba(150, 198, 200, 0.28)";
  ctx.fillRect(x + 16, y + 16, w - 32, 250);
  // copper posts and arches
  ctx.strokeStyle = PALETTE.copper;
  ctx.lineWidth = 8;
  ctx.lineJoin = "round";
  ctx.beginPath();
  ctx.moveTo(x, y + 80);
  ctx.quadraticCurveTo(x + w / 2, y - 70, x + w, y + 80);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.copperLite;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(x + 8, y + 84);
  ctx.quadraticCurveTo(x + w / 2, y - 54, x + w - 8, y + 84);
  ctx.stroke();
  // vertical posts
  ctx.strokeStyle = PALETTE.copperDark;
  ctx.lineWidth = 7;
  const posts = [x, x + w * 0.25, x + w * 0.5, x + w * 0.75, x + w];
  for (const px of posts) {
    ctx.beginPath();
    ctx.moveTo(px, y + 80);
    ctx.lineTo(px, y + h);
    ctx.stroke();
  }
  // pane divisions
  ctx.strokeStyle = "rgba(120, 70, 30, 0.55)";
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i += 1) {
    const py = y + 90 + i * 58;
    ctx.beginPath();
    ctx.moveTo(x, py);
    ctx.lineTo(x + w, py);
    ctx.stroke();
  }
  // glass gleam
  ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
  ctx.beginPath();
  ctx.moveTo(x + 40, y + 90);
  ctx.lineTo(x + 200, y + 90);
  ctx.lineTo(x + 120, y + 300);
  ctx.lineTo(x + 20, y + 300);
  ctx.closePath();
  ctx.fill();
  // sill
  ctx.fillStyle = PALETTE.copper;
  ctx.fillRect(x - 8, y + h - 8, w + 16, 16);
  ctx.fillStyle = PALETTE.copperDark;
  ctx.fillRect(x - 8, y + h + 8, w + 16, 10);
  // hanging lantern
  const lx = x + w - 70;
  const ly = y + 110;
  ctx.strokeStyle = PALETTE.copperDark;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(lx, y + 70);
  ctx.lineTo(lx, ly);
  ctx.stroke();
  ctx.fillStyle = "#f6d889";
  ctx.beginPath();
  ctx.ellipse(lx, ly + 16, 12, 14, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = PALETTE.copper;
  ctx.stroke();
  const glow = ctx.createRadialGradient(lx, ly + 16, 2, lx, ly + 16, 50);
  glow.addColorStop(0, "rgba(255, 210, 100, 0.35)");
  glow.addColorStop(1, "rgba(255, 210, 100, 0)");
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(lx, ly + 16, 50, 0, Math.PI * 2);
  ctx.fill();
}

function drawBeds(ctx, state, hover) {
  // group plots into three beds
  for (let bed = 0; bed < 3; bed += 1) {
    const first = LAYOUT[bed * 4];
    const last = LAYOUT[bed * 4 + 3];
    const x = first.x - 16;
    const y = first.y - 10;
    const w = last.x + last.w - first.x + 32;
    const h = first.h + 24;
    roundRect(ctx, x, y, w, h, 10, "#6a4022", PALETTE.copperDark);
    ctx.fillStyle = "#5a3418";
    ctx.fillRect(x + 6, y + 6, w - 12, 8);
    for (let col = 0; col < 4; col += 1) {
      const layout = LAYOUT[bed * 4 + col];
      const plot = state.plots[layout.index];
      const wet = plot.water / 3;
      const soil = lerpColor(PALETTE.soilDry, PALETTE.soilWet, wet);
      roundRect(ctx, layout.x, layout.y, layout.w, layout.h, 8, soil, "rgba(0,0,0,0.25)");
      if (plot.water > 0) {
        ctx.fillStyle = `rgba(40, 80, 90, ${0.08 + wet * 0.12})`;
        ctx.fillRect(layout.x + 4, layout.y + 4, layout.w - 8, layout.h - 8);
      }
      if (hover === layout.index && state.screen === "play") {
        ctx.strokeStyle = PALETTE.gold;
        ctx.lineWidth = 2;
        ctx.strokeRect(layout.x - 2, layout.y - 2, layout.w + 4, layout.h + 4);
      }
      // bed label
      ctx.fillStyle = "rgba(243, 230, 200, 0.7)";
      ctx.font = "10px serif";
      ctx.textAlign = "left";
      ctx.fillText(`${bed + 1}${["A", "B", "C", "D"][col]}`, layout.x + 4, layout.y + layout.h - 4);
    }
  }
}

function drawCrops(ctx, state, time) {
  for (const layout of LAYOUT) {
    const plot = state.plots[layout.index];
    if (!plot.crop || plot.stage <= 0) continue;
    const cx = layout.x + layout.w / 2;
    const cy = layout.y + layout.h * 0.72;
    drawCrop(ctx, plot.crop, plot.stage, cx, cy, plot.wilt, time, layout.index);
  }
}

function drawCrop(ctx, id, stage, x, y, wilt, time, index) {
  const crop = CROPS[id];
  const sway = Math.sin(time * 2.2 + index) * (wilt ? 0.4 : 1.4);
  ctx.save();
  ctx.translate(x + sway, y);
  if (wilt) ctx.rotate(0.18);
  const color = `hsl(${crop.hue}, 62%, ${wilt ? 36 : 46}%)`;
  const dark = `hsl(${crop.hue}, 58%, 28%)`;
  const ripe = `hsl(${crop.hue}, 70%, 58%)`;
  if (stage === 1) {
    ctx.fillStyle = "#d9c089";
    ctx.beginPath();
    ctx.ellipse(0, 4, 5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = dark;
    ctx.beginPath();
    ctx.arc(0, 2, 2.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // stem
    ctx.strokeStyle = wilt ? "#6a6a30" : "#2f5a28";
    ctx.lineWidth = stage >= 4 ? 3 : 2;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.quadraticCurveTo(sway * 2, -stage * 6, 0, -8 - stage * 7);
    ctx.stroke();
    if (crop.shape === "vine" || crop.shape === "leaf" || crop.shape === "bush") {
      const leaves = stage;
      for (let i = 0; i < leaves; i += 1) {
        const ly = -6 - i * 7;
        ctx.fillStyle = i === leaves - 1 && stage >= 5 ? ripe : color;
        leaf(ctx, (i % 2 === 0 ? -1 : 1) * (8 + stage), ly, 8 + stage * 1.5, 5, i % 2 === 0 ? -0.6 : 0.6);
      }
    }
    if (crop.shape === "tree") {
      ctx.fillStyle = dark;
      ctx.fillRect(-2, -8 - stage * 6, 4, 16 + stage * 6);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(0, -10 - stage * 7, 6 + stage * 3, 0, Math.PI * 2);
      ctx.fill();
      if (stage >= 4) {
        ctx.fillStyle = ripe;
        ctx.beginPath();
        ctx.arc(-6, -8 - stage * 5, 3, 0, Math.PI * 2);
        ctx.arc(7, -12 - stage * 4, 3.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (crop.shape === "root") {
      ctx.fillStyle = color;
      for (let i = 0; i < Math.min(stage, 4); i += 1) {
        ctx.beginPath();
        ctx.ellipse((i - 1.5) * 6, 6, 3, 7 + stage, 0.4 * (i - 1.5), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#3a6a34";
      leaf(ctx, -8, -6, 9, 5, -0.5);
      leaf(ctx, 8, -6, 9, 5, 0.5);
    }
    if (crop.shape === "flower" && stage >= 3) {
      const petals = 5 + stage;
      const r = 4 + stage * 2;
      ctx.fillStyle = ripe;
      for (let i = 0; i < petals; i += 1) {
        const a = (Math.PI * 2 * i) / petals + time;
        ctx.beginPath();
        ctx.ellipse(Math.cos(a) * r * 0.4, -16 - stage * 4 + Math.sin(a) * r * 0.4, 4, 7, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = "#f6e08a";
      ctx.beginPath();
      ctx.arc(0, -16 - stage * 4, 3, 0, Math.PI * 2);
      ctx.fill();
    }
    if (crop.shape === "vine" && stage >= 4) {
      ctx.fillStyle = "#f6e08a";
      for (let i = 0; i < (stage >= 5 ? 3 : 1); i += 1) {
        ctx.beginPath();
        ctx.ellipse(-8 + i * 7, -10 - i * 6, 3.5, 5, 0.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "rgba(255, 240, 160, 0.6)";
        ctx.beginPath();
        ctx.arc(-8 + i * 7, -10 - i * 6, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#f6e08a";
      }
    }
    if (crop.shape === "bush" && stage >= 4) {
      ctx.fillStyle = ripe;
      ctx.beginPath();
      ctx.arc(-6, -8, 3, 0, Math.PI * 2);
      ctx.arc(5, -12, 3, 0, Math.PI * 2);
      if (stage >= 5) ctx.arc(0, -16, 3.2, 0, Math.PI * 2);
      ctx.fill();
    }
    if (crop.shape === "leaf" && stage >= 4) {
      ctx.strokeStyle = ripe;
      ctx.lineWidth = 1.2;
      leaf(ctx, 0, -16 - stage, 12, 8, 0);
    }
  }
  ctx.restore();
}

function leaf(ctx, x, y, w, h, rot) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rot);
  ctx.beginPath();
  ctx.ellipse(0, 0, w, h, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawGardener(ctx, state, gardener, time) {
  const g = gardener;
  const x = g.x;
  const y = g.y;
  const flip = g.facing < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  // shadow
  ctx.fillStyle = "rgba(0,0,0,0.25)";
  ctx.beginPath();
  ctx.ellipse(0, 8, 16, 6, 0, 0, Math.PI * 2);
  ctx.fill();
  // boots
  ctx.fillStyle = "#3a2418";
  ctx.fillRect(-10, -2, 8, 10);
  ctx.fillRect(2, -2, 8, 10);
  // legs
  ctx.fillStyle = "#4a3428";
  ctx.fillRect(-8, -22, 7, 22);
  ctx.fillRect(1, -22, 7, 22);
  // apron / body
  ctx.fillStyle = "#7a3a28";
  roundRect(ctx, -13, -48, 26, 28, 6, "#7a3a28", "#4a2014");
  ctx.fillStyle = "#e8d2a8";
  ctx.fillRect(-10, -44, 20, 16);
  // head
  ctx.fillStyle = "#f0c8a0";
  ctx.beginPath();
  ctx.arc(0, -58, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#4a2a18";
  ctx.beginPath();
  ctx.arc(0, -62, 11, Math.PI, Math.PI * 2);
  ctx.fill();
  // eyes
  ctx.fillStyle = "#2a1d14";
  ctx.fillRect(-5, -59, 2, 2);
  ctx.fillRect(2, -59, 2, 2);
  // arms
  ctx.strokeStyle = "#f0c8a0";
  ctx.lineWidth = 5;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(-12, -42);
  ctx.lineTo(-18, -24);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(12, -42);
  const pour = g.action === "water" ? -0.9 : -0.2;
  ctx.lineTo(22, -34 + pour * 8);
  ctx.stroke();
  ctx.restore();

  // tool in the right hand (screen space, accounting for flip)
  const handX = x + flip * 22;
  const handY = y - 34 + (g.action === "water" ? -8 : 0);
  if (state.tool === TOOL.water) drawCan(ctx, handX, handY, g.action === "water", flip, time);
  else if (state.tool === TOOL.seed) drawPouch(ctx, handX, handY);
  else if (state.tool === TOOL.harvest) drawShears(ctx, handX, handY, flip);
}

function drawCan(ctx, x, y, pouring, flip, time) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(pouring ? -0.7 * flip : -0.15 * flip);
  ctx.scale(1.25, 1.25);
  // body
  ctx.fillStyle = PALETTE.copper;
  ctx.strokeStyle = PALETTE.copperDark;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.ellipse(0, 0, 12, 9, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillRect(-8, -12, 16, 10);
  ctx.strokeRect(-8, -12, 16, 10);
  // handle
  ctx.beginPath();
  ctx.arc(0, -12, 7, Math.PI, 0);
  ctx.stroke();
  // spout
  ctx.beginPath();
  ctx.moveTo(10, -4);
  ctx.lineTo(22, -10);
  ctx.lineTo(22, -6);
  ctx.lineTo(10, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  if (pouring) {
    ctx.strokeStyle = "rgba(120, 180, 210, 0.8)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(22, -8);
    ctx.lineTo(28 + Math.sin(time * 30) * 2, 16);
    ctx.stroke();
    ctx.fillStyle = "rgba(140, 200, 220, 0.7)";
    for (let i = 0; i < 6; i += 1) {
      ctx.beginPath();
      ctx.arc(24 + i * 1.4 + Math.sin(time * 20 + i), 6 + i * 3, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();
}

function drawPouch(ctx, x, y) {
  ctx.fillStyle = "#8a5a2a";
  ctx.beginPath();
  ctx.ellipse(x, y + 4, 8, 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#c48a3a";
  ctx.fillRect(x - 6, y - 6, 12, 6);
}

function drawShears(ctx, x, y, flip) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.5 * flip);
  ctx.strokeStyle = "#d0d4d8";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(16, -8);
  ctx.moveTo(0, 0);
  ctx.lineTo(16, 4);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.wood;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(-8, 6);
  ctx.moveTo(0, 0);
  ctx.lineTo(-8, -4);
  ctx.stroke();
  ctx.restore();
}

function drawCalendar(ctx, state) {
  const x = 900;
  const y = 96;
  const w = 340;
  const h = 268;
  plaque(ctx, x, y, w, h);
  ctx.fillStyle = PALETTE.copperDark;
  ctx.font = "bold 20px serif";
  ctx.textAlign = "center";
  ctx.fillText(SEASON.name, x + w / 2, y + 32);
  ctx.font = "13px serif";
  ctx.fillStyle = PALETTE.ink;
  ctx.fillText(`Day ${state.day} of ${SEASON.days}`, x + w / 2, y + 52);
  const cellW = 40;
  const cellH = 36;
  const gridX = x + 30;
  const gridY = y + 70;
  const days = ["Lu", "Ma", "Me", "Jo", "Ve", "Sa", "So"];
  ctx.font = "11px serif";
  ctx.fillStyle = PALETTE.copper;
  for (let i = 0; i < 7; i += 1) ctx.fillText(days[i], gridX + i * cellW + 16, gridY);
  for (let d = 1; d <= SEASON.days; d += 1) {
    const col = (d - 1) % 7;
    const row = Math.floor((d - 1) / 7);
    const cx = gridX + col * cellW;
    const cy = gridY + 10 + row * cellH;
    if (d === state.day) {
      ctx.fillStyle = PALETTE.copper;
      ctx.beginPath();
      ctx.arc(cx + 16, cy + 16, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.paper;
    } else if (d < state.day) {
      ctx.fillStyle = "rgba(181, 106, 50, 0.18)";
      ctx.beginPath();
      ctx.arc(cx + 16, cy + 16, 13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = PALETTE.ink;
    } else {
      ctx.fillStyle = PALETTE.ink;
    }
    ctx.font = "13px serif";
    ctx.fillText(String(d), cx + 16, cy + 20);
  }
}

function drawOrders(ctx, state) {
  const x = 900;
  const y = 376;
  const w = 340;
  const h = 118;
  plaque(ctx, x, y, w, h);
  ctx.fillStyle = PALETTE.copperDark;
  ctx.font = "bold 14px serif";
  ctx.textAlign = "left";
  ctx.fillText("Hearthmarket ledger", x + 16, y + 22);
  ctx.font = "12px serif";
  ctx.fillStyle = PALETTE.ink;
  const open = state.orders.filter((o) => !o.filled && !o.lapsed);
  if (open.length === 0) ctx.fillText("No open slips today.", x + 16, y + 48);
  open.slice(0, 2).forEach((order, i) => {
    const have = state.harvest[order.crop] ?? 0;
    const line = `${order.need}× ${CROPS[order.crop].name}  by day ${order.due}   ${have}/${order.need}   +${order.paid}g`;
    ctx.fillText(line, x + 16, y + 46 + i * 28);
    const pw = 300;
    ctx.fillStyle = "#d8c8a4";
    ctx.fillRect(x + 16, y + 52 + i * 28, pw, 6);
    ctx.fillStyle = PALETTE.copper;
    ctx.fillRect(x + 16, y + 52 + i * 28, pw * Math.min(1, have / order.need), 6);
    ctx.fillStyle = PALETTE.ink;
  });
  ctx.fillStyle = PALETTE.copperDark;
  ctx.fillText(`Filled this season: ${state.ordersFilled}`, x + 16, y + 106);
}

function drawInventories(ctx, state) {
  const seeds = HUD.seeds;
  plaque(ctx, seeds.x, seeds.y, seeds.w, seeds.h);
  ctx.fillStyle = PALETTE.copperDark;
  ctx.font = "bold 14px serif";
  ctx.textAlign = "left";
  ctx.fillText("Seed pouch", seeds.x + 16, seeds.y + 22);
  CROP_IDS.forEach((id, i) => {
    const x = seeds.x + 18 + (i % 6) * 68;
    const y = seeds.y + 36;
    const selected = state.selectedSeed === id && state.tool === TOOL.seed;
    if (selected) {
      ctx.strokeStyle = PALETTE.gold;
      ctx.lineWidth = 2;
      ctx.strokeRect(x - 6, y - 6, 62, 90);
    }
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(x, y, 50, 50);
    drawCrop(ctx, id, 5, x + 25, y + 38, false, 0.2, i);
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "11px serif";
    ctx.textAlign = "center";
    ctx.fillText(CROPS[id].name, x + 25, y + 66);
    ctx.font = "bold 13px serif";
    ctx.fillText(`×${state.seeds[id]}`, x + 25, y + 80);
  });

  const basket = HUD.basket;
  plaque(ctx, basket.x, basket.y, basket.w, basket.h);
  ctx.fillStyle = PALETTE.copperDark;
  ctx.font = "bold 14px serif";
  ctx.textAlign = "left";
  ctx.fillText("Harvest basket", basket.x + 16, basket.y + 22);
  CROP_IDS.forEach((id, i) => {
    const x = basket.x + 18 + (i % 6) * 64;
    const y = basket.y + 36;
    ctx.fillStyle = "#5a3a22";
    ctx.fillRect(x, y, 50, 50);
    if (state.harvest[id] > 0) drawCrop(ctx, id, 5, x + 25, y + 38, false, 0.4, i + 8);
    else {
      ctx.fillStyle = "rgba(243,230,200,0.25)";
      ctx.font = "11px serif";
      ctx.textAlign = "center";
      ctx.fillText("—", x + 25, y + 30);
    }
    ctx.fillStyle = PALETTE.ink;
    ctx.font = "11px serif";
    ctx.textAlign = "center";
    ctx.fillText(CROPS[id].name, x + 25, y + 66);
    ctx.font = "bold 13px serif";
    ctx.fillText(`×${state.harvest[id]}`, x + 25, y + 80);
  });
}

function toolSlots() {
  return [TOOL.seed, TOOL.water, TOOL.harvest, TOOL.rest].map((id, i) => ({
    id,
    label: ["1  Sow", "2  Water", "3  Cut", "4  Rest"][i],
    x: HUD.toolX + i * (HUD.toolW + HUD.toolGap),
    y: HUD.toolsY,
    w: HUD.toolW,
    h: HUD.toolH,
  }));
}

function drawTools(ctx, state) {
  for (const tool of toolSlots()) {
    const on = state.tool === tool.id;
    roundRect(ctx, tool.x, tool.y, tool.w, tool.h, 8, on ? PALETTE.copper : "#4a3424", on ? PALETTE.gold : PALETTE.copperDark);
    ctx.fillStyle = on ? PALETTE.paper : "#f3e6c8";
    ctx.font = "bold 14px serif";
    ctx.textAlign = "center";
    ctx.fillText(tool.label, tool.x + tool.w / 2, tool.y + 27);
    if (tool.id === TOOL.water) drawCan(ctx, tool.x + 18, tool.y + 22, false, 1, 0);
  }
}

function drawCistern(ctx, state) {
  const x = 92;
  const y = 150;
  ctx.fillStyle = PALETTE.copperDark;
  ctx.fillRect(x, y, 36, 130);
  ctx.fillStyle = PALETTE.copper;
  ctx.strokeStyle = PALETTE.copperLite;
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y, 36, 130);
  const fill = state.cistern / 10;
  const h = 122 * fill;
  const water = ctx.createLinearGradient(0, y + 130 - h, 0, y + 130);
  water.addColorStop(0, "rgba(90, 170, 190, 0.9)");
  water.addColorStop(1, "rgba(40, 90, 120, 0.95)");
  ctx.fillStyle = water;
  ctx.fillRect(x + 4, y + 126 - h, 28, h);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = "11px serif";
  ctx.textAlign = "center";
  ctx.fillText("Cistern", x + 18, y + 148);
  ctx.fillText(`${state.cistern}/10`, x + 18, y + 162);
}

function drawTopBar(ctx, state) {
  ctx.fillStyle = "rgba(42, 29, 20, 0.72)";
  ctx.fillRect(0, 0, VIEW.width, 52);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = "bold 18px serif";
  ctx.textAlign = "left";
  ctx.fillText("Gildfen Conservatory", 24, 32);
  const weather = WEATHER[state.weather];
  ctx.fillStyle = PALETTE.paper;
  ctx.font = "15px serif";
  ctx.textAlign = "center";
  ctx.fillText(`${SEASON.name}  ·  Day ${state.day}/${SEASON.days}  ·  ${weather.label}`, VIEW.width / 2, 32);
  ctx.textAlign = "right";
  ctx.fillStyle = PALETTE.gold;
  ctx.fillText(`${state.coins} gilt`, VIEW.width - 28, 32);
}

function drawMessage(ctx, state) {
  if (!state.message || state.screen === "title" || state.screen === "end") return;
  ctx.fillStyle = "rgba(42, 29, 20, 0.7)";
  roundRect(ctx, 200, 60, 680, 32, 8, "rgba(42, 29, 20, 0.7)");
  ctx.fillStyle = PALETTE.paper;
  ctx.font = "14px serif";
  ctx.textAlign = "center";
  ctx.fillText(state.message, 540, 82);
}

function drawTitle(ctx, state, time) {
  ctx.fillStyle = "rgba(20, 12, 8, 0.35)";
  ctx.fillRect(0, 0, 890, VIEW.height);
  plaque(ctx, 130, 130, 740, 360);
  const cx = 500;
  ctx.fillStyle = PALETTE.copper;
  ctx.font = "bold 42px serif";
  ctx.textAlign = "center";
  ctx.fillText("Gildfen Conservatory", cx, 200);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "17px serif";
  ctx.fillText("Keep the copper glasshouse through the 28 days of Copperfall.", cx, 240);
  ctx.font = "14px serif";
  const lines = [
    "Sow six original crops, keep the watering can close, and cut them ripe.",
    "Fill Hearthmarket slips before they lapse. Drizzle refills the cistern; forge heat dries the beds.",
    "Mouse: choose a tool, a seed, a plot. Keys: 1 sow, 2 water, 3 cut, 4 rest, WASD move, Space use, Esc pause.",
    "Aim: five filled orders, or a gilt purse, before the season closes.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, cx, 278 + i * 24));
  pulseButton(ctx, cx, 430, "Begin the season  ·  Enter or click", time);
  ctx.font = "13px serif";
  ctx.fillStyle = PALETTE.copperDark;
  ctx.fillText("An original glasshouse game for keyboard and mouse. No network, no libraries.", cx, 470);
}

function drawPause(ctx, state) {
  ctx.fillStyle = "rgba(20, 12, 8, 0.35)";
  ctx.fillRect(0, 0, 890, VIEW.height);
  plaque(ctx, 210, 200, 500, 200);
  ctx.fillStyle = PALETTE.copperDark;
  ctx.font = "bold 32px serif";
  ctx.textAlign = "center";
  ctx.fillText("Paused", 460, 260);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "16px serif";
  ctx.fillText("Esc or Enter to tend again.", 460, 300);
  ctx.fillText("M mutes the conservatory. R restarts the season.", 460, 328);
  ctx.fillText("The calendar, pouch and basket stay in view.", 460, 360);
}

function drawEnd(ctx, state, time) {
  ctx.fillStyle = "rgba(20, 12, 8, 0.35)";
  ctx.fillRect(0, 0, 890, VIEW.height);
  plaque(ctx, 130, 90, 740, 400);
  const cx = 500;
  ctx.fillStyle = PALETTE.copper;
  ctx.font = "bold 36px serif";
  ctx.textAlign = "center";
  ctx.fillText("Copperfall closes", cx, 150);
  ctx.fillStyle = PALETTE.gold;
  ctx.font = "bold 28px serif";
  ctx.fillText(`Grade  ·  ${state.grade ?? "Tin"}`, cx, 198);
  ctx.fillStyle = PALETTE.ink;
  ctx.font = "17px serif";
  const lines = [
    `${state.coins} gilt in the purse`,
    `${state.ordersFilled} Hearthmarket orders filled`,
    `${state.harvestedCount} bunches cut  ·  ${state.plantedCount} sowings  ·  ${state.wateredCount} pours`,
    "The season's calendar still hangs on the glasshouse wall.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, cx, 250 + i * 30));
  pulseButton(ctx, cx, 410, "Tend another Copperfall  ·  Enter", time);
  ctx.font = "14px serif";
  ctx.fillStyle = PALETTE.copperDark;
  ctx.fillText(state.message ?? "", cx, 462);
}

function pulseButton(ctx, x, y, label, time) {
  const glow = 0.7 + Math.sin(time * 4) * 0.2;
  roundRect(ctx, x - 200, y - 26, 400, 50, 10, `rgba(181, 106, 50, ${glow})`, PALETTE.gold);
  ctx.fillStyle = PALETTE.paper;
  ctx.font = "bold 18px serif";
  ctx.textAlign = "center";
  ctx.fillText(label, x, y + 6);
}

function plaque(ctx, x, y, w, h) {
  roundRect(ctx, x, y, w, h, 12, PALETTE.paper, PALETTE.copperDark);
  ctx.strokeStyle = PALETTE.copper;
  ctx.lineWidth = 3;
  ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
}

function roundRect(ctx, x, y, w, h, r, fill, stroke) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.arcTo(x + w, y, x + w, y + h, radius);
  ctx.arcTo(x + w, y + h, x, y + h, radius);
  ctx.arcTo(x, y + h, x, y, radius);
  ctx.arcTo(x, y, x + w, y, radius);
  ctx.closePath();
  if (fill) {
    ctx.fillStyle = fill;
    ctx.fill();
  }
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}

function lerpColor(a, b, t) {
  const pa = hexRgb(a);
  const pb = hexRgb(b);
  const r = Math.round(pa[0] + (pb[0] - pa[0]) * t);
  const g = Math.round(pa[1] + (pb[1] - pa[1]) * t);
  const bl = Math.round(pa[2] + (pb[2] - pa[2]) * t);
  return `rgb(${r},${g},${bl})`;
}

function hexRgb(hex) {
  const h = hex.replace("#", "");
  return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
}

function drawParticle(ctx, p) {
  ctx.save();
  ctx.globalAlpha = Math.max(0, p.life);
  if (p.kind === "water") {
    ctx.fillStyle = "#8ec8d8";
    ctx.beginPath();
    ctx.ellipse(p.x, p.y, 2, 3.5, 0.3, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === "spark") {
    ctx.fillStyle = PALETTE.gold;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (p.kind === "pollen") {
    ctx.fillStyle = "#f0e0a0";
    ctx.beginPath();
    ctx.arc(p.x, p.y, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Hit-test helpers for mouse input, in view coordinates. */
export function hitPlot(x, y) {
  for (const layout of LAYOUT) {
    if (x >= layout.x && x <= layout.x + layout.w && y >= layout.y && y <= layout.y + layout.h) return layout.index;
  }
  return -1;
}

export function hitTool(x, y) {
  for (const tool of toolSlots()) {
    if (x >= tool.x && x <= tool.x + tool.w && y >= tool.y && y <= tool.y + tool.h) return tool.id;
  }
  return null;
}

export function hitSeed(x, y) {
  const box = HUD.seeds;
  const gridX = box.x + 18;
  const gridY = box.y + 36;
  if (y < gridY || y > gridY + 86 || x < gridX || x > gridX + 6 * 68) return null;
  const i = Math.floor((x - gridX) / 68);
  return CROP_IDS[i] ?? null;
}

export function hitHarvest(x, y) {
  const box = HUD.basket;
  const gridX = box.x + 18;
  const gridY = box.y + 36;
  if (y < gridY || y > gridY + 86 || x < gridX || x > gridX + 6 * 64) return null;
  const i = Math.floor((x - gridX) / 64);
  return CROP_IDS[i] ?? null;
}

export function hitBegin(x, y) {
  // Title and end use a button centred on the narrowed plaque (x=130, width=740).
  return x >= 280 && x <= 720 && y >= 384 && y <= 456;
}

export function plotCenter(index) {
  const layout = LAYOUT[index];
  return { x: layout.x + layout.w / 2, y: layout.y + layout.h / 2 };
}
