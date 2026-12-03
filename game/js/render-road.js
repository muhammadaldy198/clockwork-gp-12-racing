// render-road.js — pseudo-3D road, giant rotating gears, clock-tower
// finish gantry, five car silhouettes, drift smoke and scrape sparks.
import { SEG_LEN, RUMBLE, cornerCurve } from "./track-gears.js";

export const W = 1280, H = 720, HORIZON = 300;
const CAM_H = 1150, CAM_DEPTH = 0.84, ROAD_W = 2100;

export function drawGear(ctx, x, y, r, teeth, angle, fill, hub) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = fill;
  ctx.beginPath();
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const a2 = a + Math.PI / teeth;
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.lineTo(Math.cos(a + 0.12) * r * 1.16, Math.sin(a + 0.12) * r * 1.16);
    ctx.lineTo(Math.cos(a2 - 0.12) * r * 1.16, Math.sin(a2 - 0.12) * r * 1.16);
    ctx.lineTo(Math.cos(a2) * r, Math.sin(a2) * r);
  }
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = hub;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = fill;
  ctx.beginPath(); ctx.arc(0, 0, r * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawSky(ctx, circuit, time, skyShift) {
  const g = ctx.createLinearGradient(0, 0, 0, HORIZON + 40);
  g.addColorStop(0, circuit.sky[2]);
  g.addColorStop(0.55, circuit.sky[1]);
  g.addColorStop(1, circuit.sky[0]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, HORIZON + 40);
  // Sun disc and slow background gears: the world is a clockwork.
  ctx.fillStyle = "rgba(255,233,176,0.92)";
  ctx.beginPath(); ctx.arc(W * 0.72 - skyShift * 30, 128, 46, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255,233,176,0.25)";
  ctx.beginPath(); ctx.arc(W * 0.72 - skyShift * 30, 128, 72, 0, Math.PI * 2); ctx.fill();
  drawGear(ctx, 150 - skyShift * 60, 150, 92, 12, time * 0.12, "rgba(20,40,48,0.55)", "rgba(255,217,138,0.5)");
  drawGear(ctx, 300 - skyShift * 60, 96, 54, 10, -time * 0.2, "rgba(20,40,48,0.45)", "rgba(255,217,138,0.4)");
  drawGear(ctx, 1120 - skyShift * 80, 190, 70, 12, -time * 0.15, "rgba(20,40,48,0.5)", "rgba(255,217,138,0.45)");
  // Distant rooftops and chimneys.
  ctx.fillStyle = "rgba(16,34,40,0.75)";
  for (let i = 0; i < 16; i++) {
    const bx = ((i * 173 - skyShift * 140) % (W + 200) + W + 200) % (W + 200) - 100;
    const bh = 34 + ((i * 37) % 52);
    ctx.fillRect(bx, HORIZON - bh, 86, bh);
    ctx.fillRect(bx + 58, HORIZON - bh - 26, 12, 28);
  }
}

function project(p, camX, camY, camZ) {
  const dz = Math.max(1, p.z - camZ);
  const scale = CAM_DEPTH / dz;
  return {
    x: W / 2 + scale * (p.x - camX) * W / 2,
    y: HORIZON + scale * (camY - p.y) * H / 2,
    w: scale * ROAD_W * W / 2,
    scale,
  };
}

function poly(ctx, x1, y1, x2, y2, x3, y3, x4, y4, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.lineTo(x3, y3); ctx.lineTo(x4, y4);
  ctx.closePath(); ctx.fill();
}

export function drawRoad(ctx, state) {
  const { track, circuit, player, lap, time } = state;
  const baseSeg = Math.floor(player.dist / SEG_LEN);
  const basePct = (player.dist % SEG_LEN) / SEG_LEN;
  let x = 0, dx = -(cornerCurve(track.segs[((baseSeg % track.count) + track.count) % track.count].curve, lap) * basePct);
  let maxY = H;
  const drawn = [];
  const DRAW = 90;
  for (let n = 0; n < DRAW; n++) {
    const seg = track.segs[(((baseSeg + n) % track.count) + track.count) % track.count];
    const relZ = n * SEG_LEN - basePct * SEG_LEN;
    const p1 = project({ x: x, y: 0, z: relZ }, player.lane * ROAD_W, CAM_H, 0);
    const p2 = project({ x: x + dx, y: 0, z: relZ + SEG_LEN }, player.lane * ROAD_W, CAM_H, 0);
    x += dx;
    dx += cornerCurve(seg.curve, lap) * 2.1;
    if (p1.y >= maxY || p2.y >= p1.y) { drawn.push(null); continue; }
    const alt = Math.floor((baseSeg + n) / RUMBLE) % 2 === 0;
    ctx.fillStyle = alt ? circuit.ground : circuit.groundAlt;
    ctx.fillRect(0, p2.y, W, p1.y - p2.y);
    const r1 = p1.w * 0.14, r2 = p2.w * 0.14;
    const kerb = alt ? "#e8e3d5" : "#c33b32";
    poly(ctx, p1.x - p1.w - r1, p1.y, p1.x - p1.w, p1.y, p2.x - p2.w, p2.y, p2.x - p2.w - r2, p2.y, kerb);
    poly(ctx, p1.x + p1.w + r1, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x + p2.w + r2, p2.y, kerb);
    poly(ctx, p1.x - p1.w, p1.y, p1.x + p1.w, p1.y, p2.x + p2.w, p2.y, p2.x - p2.w, p2.y,
      alt ? "#3c4149" : "#363b43");
    // Centre dashes and the moving racing line through gear corners.
    if (alt) {
      const lw = Math.max(1, p1.w * 0.012);
      poly(ctx, p1.x - lw, p1.y, p1.x + lw, p1.y, p2.x + lw * 0.6, p2.y, p2.x - lw * 0.6, p2.y, "#f4ead2");
    }
    if (seg.kind === "gear") {
      const shift = ((lap - 1) % 3) - 1;
      const lineX1 = p1.x + (-Math.sign(seg.curve) * 0.38 + shift * 0.24) * p1.w;
      const lineX2 = p2.x + (-Math.sign(seg.curve) * 0.38 + shift * 0.24) * p2.w;
      const lw = Math.max(1.5, p1.w * 0.03);
      poly(ctx, lineX1 - lw, p1.y, lineX1 + lw, p1.y, lineX2 + lw * 0.6, p2.y, lineX2 - lw * 0.6, p2.y,
        "rgba(255,217,138,0.85)");
    }
    if (seg.kind === "start" || seg.kind === "finish") {
      const cells = 10;
      for (let c = 0; c < cells; c++) {
        const fx1 = p1.x - p1.w + (2 * p1.w * c) / cells;
        const fx2 = p1.x - p1.w + (2 * p1.w * (c + 1)) / cells;
        const gx1 = p2.x - p2.w + (2 * p2.w * c) / cells;
        const gx2 = p2.x - p2.w + (2 * p2.w * (c + 1)) / cells;
        poly(ctx, fx1, p1.y, fx2, p1.y, gx2, p2.y, gx1, p2.y,
          (c + Math.floor(baseSeg + n)) % 2 ? "#14161c" : "#f4ead2");
      }
    }
    drawn.push({ seg, p1, p2, n });
    maxY = p1.y;
  }
  // Roadside: gears at gear corners, braking boards, lamps, gantry.
  for (let n = DRAW - 1; n >= 0; n--) {
    const d = drawn[n];
    if (!d) continue;
    const { seg, p1 } = d;
    const s = p1.scale;
    if (seg.kind === "gear" && seg.index % 9 === 0) {
      const side = seg.gearSide || 1;
      const gx = p1.x + side * p1.w * 1.85;
      const gr = Math.min(175, Math.max(4, s * 420000));
      if (gr > 7) drawGear(ctx, gx, p1.y - gr * 0.72, gr, 12,
        time * 0.5 * side + seg.index, circuit.gear, "#173a3f");
    }
    if (seg.brakeBoard) {
      const bx = p1.x - p1.w * 1.42, by = p1.y;
      const bw = Math.max(3, s * 140000), bh = bw * 0.72;
      if (bw > 6) {
        ctx.fillStyle = "#f4ead2";
        ctx.fillRect(bx - bw / 2, by - bh - bw * 0.5, bw, bh);
        ctx.strokeStyle = "#c33b32"; ctx.lineWidth = Math.max(1, bw * 0.07);
        ctx.strokeRect(bx - bw / 2, by - bh - bw * 0.5, bw, bh);
        ctx.fillStyle = "#14161c";
        ctx.font = `700 ${Math.max(6, bw * 0.42)}px system-ui, sans-serif`;
        ctx.textAlign = "center"; ctx.textBaseline = "middle";
        ctx.fillText(String(seg.brakeBoard), bx, by - bh / 2 - bw * 0.5);
        ctx.fillStyle = "#5b4632";
        ctx.fillRect(bx - bw * 0.05, by - bw * 0.5, bw * 0.1, bw * 0.5);
      }
    }
    if (seg.index % 12 === 0 && seg.kind !== "gear") {
      const lx = p1.x + p1.w * 1.3, lh = Math.min(120, Math.max(2, s * 150000));
      if (lh > 8) {
        ctx.fillStyle = "#22303a";
        ctx.fillRect(lx - 2, p1.y - lh, 4, lh);
        ctx.fillStyle = circuit.accent;
        ctx.beginPath(); ctx.arc(lx, p1.y - lh, Math.max(2, lh * 0.07), 0, Math.PI * 2); ctx.fill();
      }
    }
  }
  return drawn;
}

export function drawCarShape(ctx, car, x, y, w, steer) {
  const h = w * 0.46;
  ctx.save();
  ctx.translate(x, y);
  if (steer) ctx.rotate(steer * 0.045);
  ctx.fillStyle = "rgba(0,0,0,0.35)";
  ctx.beginPath(); ctx.ellipse(0, -h * 0.04, w * 0.52, h * 0.16, 0, 0, Math.PI * 2); ctx.fill();
  const wheel = (wx, wy, ww, wh) => {
    ctx.fillStyle = "#14161c";
    ctx.beginPath(); ctx.roundRect(wx - ww / 2, wy - wh, ww, wh, ww * 0.3); ctx.fill();
    ctx.fillStyle = "#c9973f";
    ctx.beginPath(); ctx.arc(wx, wy - wh / 2, ww * 0.2, 0, Math.PI * 2); ctx.fill();
  };
  wheel(-w * 0.42, 0, w * 0.17, h * 0.52);
  wheel(w * 0.42, 0, w * 0.17, h * 0.52);
  ctx.fillStyle = car.color;
  ctx.beginPath();
  if (car.shape === "wedge") {
    ctx.moveTo(-w * 0.5, -h * 0.18); ctx.lineTo(-w * 0.34, -h * 0.62);
    ctx.lineTo(-w * 0.1, -h * 0.78); ctx.lineTo(w * 0.16, -h * 0.78);
    ctx.lineTo(w * 0.38, -h * 0.5); ctx.lineTo(w * 0.5, -h * 0.18);
  } else if (car.shape === "hauler") {
    ctx.moveTo(-w * 0.5, -h * 0.14); ctx.lineTo(-w * 0.48, -h * 0.92);
    ctx.lineTo(w * 0.48, -h * 0.92); ctx.lineTo(w * 0.5, -h * 0.14);
  } else if (car.shape === "openwheel") {
    ctx.moveTo(-w * 0.3, -h * 0.16); ctx.lineTo(-w * 0.16, -h * 0.66);
    ctx.lineTo(w * 0.16, -h * 0.66); ctx.lineTo(w * 0.3, -h * 0.16);
  } else if (car.shape === "buggy") {
    ctx.moveTo(-w * 0.46, -h * 0.2); ctx.lineTo(-w * 0.3, -h * 0.7);
    ctx.lineTo(w * 0.3, -h * 0.7); ctx.lineTo(w * 0.46, -h * 0.2);
  } else {
    ctx.moveTo(-w * 0.5, -h * 0.16); ctx.lineTo(-w * 0.42, -h * 0.52);
    ctx.quadraticCurveTo(-w * 0.2, -h * 0.92, 0, -h * 0.92);
    ctx.quadraticCurveTo(w * 0.24, -h * 0.92, w * 0.42, -h * 0.52);
    ctx.lineTo(w * 0.5, -h * 0.16);
  }
  ctx.closePath(); ctx.fill();
  // Cockpit glass, stripe, spoiler, tail lights, number roundel.
  ctx.fillStyle = "#173a4a";
  ctx.beginPath();
  ctx.roundRect(-w * 0.2, -h * 0.86, w * 0.4, h * 0.3, h * 0.12);
  ctx.fill();
  ctx.fillStyle = car.trim || "#f4ead2";
  ctx.fillRect(-w * 0.06, -h * 0.62, w * 0.12, h * 0.44);
  ctx.fillStyle = "#14161c";
  ctx.fillRect(-w * 0.47, -h * 0.99, w * 0.94, h * 0.09);
  ctx.fillRect(-w * 0.34, -h * 0.92, w * 0.07, h * 0.34);
  ctx.fillRect(w * 0.27, -h * 0.92, w * 0.07, h * 0.34);
  ctx.fillStyle = "#ff5347";
  ctx.fillRect(-w * 0.46, -h * 0.34, w * 0.2, h * 0.1);
  ctx.fillRect(w * 0.26, -h * 0.34, w * 0.2, h * 0.1);
  ctx.fillStyle = "#f4ead2";
  ctx.beginPath(); ctx.arc(0, -h * 0.4, w * 0.11, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#14161c";
  ctx.font = `800 ${Math.max(7, w * 0.13)}px system-ui, sans-serif`;
  ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(car.isPlayer ? "12" : car.name.slice(0, 1), 0, -h * 0.39);
  ctx.restore();
}

export function drawRivals(ctx, state, drawn) {
  const { cars, player, track } = state;
  const baseSeg = Math.floor(player.dist / SEG_LEN);
  const sorted = cars.filter((c) => !c.isPlayer)
    .map((c) => ({ c, rel: c.dist - player.dist }))
    .filter((r) => r.rel > -400 && r.rel < 90 * SEG_LEN)
    .sort((a, b) => b.rel - a.rel);
  for (const { c, rel } of sorted) {
    const n = Math.floor(rel / SEG_LEN);
    const d = drawn[n];
    if (!d) continue;
    const frac = (rel % SEG_LEN) / SEG_LEN;
    const x = d.p1.x + (d.p2.x - d.p1.x) * frac + c.lane * d.p1.w;
    const y = d.p1.y + (d.p2.y - d.p1.y) * frac;
    const w = Math.max(10, d.p1.w * 0.34);
    drawCarShape(ctx, c, x, y, w, 0);
    if (w > 86) {
      ctx.fillStyle = "rgba(10,24,28,0.72)";
      const label = c.name;
      ctx.font = "700 13px system-ui, sans-serif";
      const tw = ctx.measureText(label).width + 14;
      ctx.beginPath(); ctx.roundRect(x - tw / 2, y - w * 0.62 - 24, tw, 19, 5); ctx.fill();
      ctx.fillStyle = "#f4ead2";
      ctx.textAlign = "center"; ctx.textBaseline = "middle";
      ctx.fillText(label, x, y - w * 0.62 - 14);
    }
  }
}

export function drawParticles(ctx, particles) {
  for (const p of particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawSpeedLines(ctx, speedRatio, time) {
  if (speedRatio < 0.62) return;
  ctx.strokeStyle = `rgba(244,234,210,${(speedRatio - 0.62) * 0.55})`;
  ctx.lineWidth = 2;
  for (let i = 0; i < 14; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const y = 90 + ((i * 83 + time * 900) % 520);
    const x = W / 2 + side * (330 + (i * 47) % 260);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + side * 70 * speedRatio, y + 8);
    ctx.stroke();
  }
}
