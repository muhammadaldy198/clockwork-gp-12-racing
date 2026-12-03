// hud-tower.js — timing tower, minimap, speed, lap and tyre readouts,
// all pinned to the edges so the road stays clear (K4: UI off the road).
import { standings, gapSeconds, fmtGap, fmtTime } from "./race-timing.js";
import { tyreLabel } from "./tyres-pit.js";
import { trackOutline } from "./track-gears.js";
import { W, H } from "./render-road.js";

const INK = "#f4ead2", PANEL = "rgba(9,26,31,0.78)", BRASS = "#c9973f";

export function panel(ctx, x, y, w, h) {
  ctx.fillStyle = PANEL;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = "rgba(201,151,63,0.65)"; ctx.lineWidth = 1.5;
  ctx.stroke();
}
export function text(ctx, str, x, y, size, color, align, weight) {
  ctx.fillStyle = color || INK;
  ctx.font = `${weight || 700} ${size}px system-ui, sans-serif`;
  ctx.textAlign = align || "left";
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

export function drawTower(ctx, cars) {
  const rows = standings(cars);
  const leader = rows[0];
  panel(ctx, 16, 16, 196, 34 + rows.length * 24);
  text(ctx, "TIMING TOWER", 30, 34, 14, BRASS);
  rows.forEach((car, i) => {
    const y = 62 + i * 24;
    if (car.isPlayer) {
      ctx.fillStyle = "rgba(201,151,63,0.35)";
      ctx.beginPath(); ctx.roundRect(22, y - 11, 184, 22, 5); ctx.fill();
    }
    ctx.fillStyle = car.color;
    ctx.fillRect(30, y - 6, 10, 12);
    text(ctx, `${i + 1}`, 48, y, 14, INK);
    text(ctx, car.name, 72, y, 14, car.isPlayer ? "#ffd98a" : INK);
    text(ctx, fmtGap(gapSeconds(car, leader)), 198, y, 13, "#bdf3ec", "right");
  });
}

export function drawMinimap(ctx, track, cars, player) {
  const o = trackOutline(track);
  const bx = W - 232, by = 16, bw = 216, bh = 168;
  panel(ctx, bx, by, bw, bh);
  text(ctx, "GEAR-LOOP MAP", bx + 14, by + 20, 13, BRASS);
  const sx = (bw - 36) / Math.max(1, o.maxX - o.minX);
  const sy = (bh - 58) / Math.max(1, o.maxY - o.minY);
  const s = Math.min(sx, sy);
  const ox = bx + bw / 2 - ((o.minX + o.maxX) / 2) * s;
  const oy = by + bh / 2 + 12 - ((o.minY + o.maxY) / 2) * s;
  ctx.strokeStyle = "#f4ead2"; ctx.lineWidth = 5; ctx.lineJoin = "round";
  ctx.beginPath();
  o.pts.forEach(([px, py], i) => {
    if (i === 0) ctx.moveTo(ox + px * s, oy + py * s);
    else ctx.lineTo(ox + px * s, oy + py * s);
  });
  ctx.closePath(); ctx.stroke();
  ctx.strokeStyle = BRASS; ctx.lineWidth = 2; ctx.stroke();
  for (const car of cars) {
    const idx = Math.floor(((car.dist % track.length) + track.length) % track.length / 200) % o.pts.length;
    const [px, py] = o.pts[idx];
    ctx.fillStyle = car.isPlayer ? "#ffd98a" : car.color;
    ctx.beginPath();
    ctx.arc(ox + px * s, oy + py * s, car.isPlayer ? 6 : 4, 0, Math.PI * 2);
    ctx.fill();
    if (car.isPlayer) {
      ctx.strokeStyle = "#14161c"; ctx.lineWidth = 2; ctx.stroke();
    }
  }
}

export function drawRaceHud(ctx, state) {
  const { player, lap, laps, pos, tyres, raceTime, sector, slip, message } = state;
  drawTower(ctx, state.cars);
  drawMinimap(ctx, state.track, state.cars, player);
  // Top centre: lap + position, big and glanceable.
  panel(ctx, W / 2 - 170, 16, 340, 62);
  text(ctx, `LAP ${Math.min(lap, laps)}/${laps}`, W / 2 - 150, 47, 30, INK);
  text(ctx, `POS ${pos}/12`, W / 2 + 150, 47, 30, "#ffd98a", "right");
  // Bottom right: speed readout.
  panel(ctx, W - 252, H - 128, 236, 112);
  text(ctx, String(Math.round(player.speed)), W - 96, H - 82, 58, INK, "right", 800);
  text(ctx, "km/h", W - 36, H - 64, 18, BRASS, "right");
  text(ctx, `SECTOR ${sector} · ${fmtTime(raceTime)}`, W - 36, H - 34, 15, "#bdf3ec", "right");
  // Bottom left: tyres + pit call.
  panel(ctx, 16, H - 128, 248, 112);
  text(ctx, "TYRES", 32, H - 104, 14, BRASS);
  text(ctx, tyreLabel(tyres), 248, H - 104, 16,
    tyres.wear > 0.8 ? "#ff7a6e" : INK, "right");
  ctx.fillStyle = "rgba(244,234,210,0.2)";
  ctx.beginPath(); ctx.roundRect(32, H - 88, 216, 14, 7); ctx.fill();
  ctx.fillStyle = tyres.wear > 0.8 ? "#e2483d" : tyres.wear > 0.55 ? "#f2a541" : "#7bc950";
  ctx.beginPath();
  ctx.roundRect(32, H - 88, Math.max(10, 216 * (1 - tyres.wear)), 14, 7);
  ctx.fill();
  text(ctx, tyres.pitted ? "PIT DONE · FRESH RUBBER" : "P = PIT UNDER CLOCK TOWER",
    32, H - 52, 14, "#bdf3ec");
  text(ctx, "SPACE DRIFT · ARROWS DRIVE", 32, H - 30, 13, "rgba(244,234,210,0.75)");
  if (slip > 0.08) {
    text(ctx, "SLIPSTREAM!", W / 2, 178, 24, "#0a3a42", "center", 800);
  }
  if (message) {
    panel(ctx, W / 2 - 300, 96, 600, 52);
    text(ctx, message, W / 2, 122, 24, "#ffd98a", "center", 800);
  }
}

export function drawStartLights(ctx, count) {
  panel(ctx, W / 2 - 190, 108, 380, 96);
  for (let i = 0; i < 5; i++) {
    const lit = count > i;
    ctx.fillStyle = lit ? "#e2483d" : "rgba(244,234,210,0.18)";
    ctx.beginPath();
    ctx.arc(W / 2 - 128 + i * 64, 146, 24, 0, Math.PI * 2);
    ctx.fill();
    if (lit) {
      ctx.fillStyle = "rgba(226,72,61,0.3)";
      ctx.beginPath(); ctx.arc(W / 2 - 128 + i * 64, 146, 34, 0, Math.PI * 2); ctx.fill();
    }
  }
  text(ctx, count >= 5 ? "GO!" : "REV WITH ↑ · LAUNCH ON GO",
    W / 2, 186, 17, INK, "center");
}
