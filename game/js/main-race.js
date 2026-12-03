// main-race.js — CLOCKWORK GP 12: 3 circuits, 12 racers, 3 laps and
// 12 gear corners that rotate one tooth every lap. Menu, countdown,
// race and championship; keyboard + mouse; fully offline.
import { CIRCUITS, buildTrack, segmentAt, cornerCurve, idealLine } from "./track-gears.js";
import { CLASSES, makeField } from "./cars-classes.js";
import { updateRivals, slipstreamBoost } from "./rivals-ai.js";
import { positionOf, standings, awardPoints, sectorOf, fmtTime, POINTS } from "./race-timing.js";
import { makeTyres, wearRate, gripFactor, pitZone, updatePit } from "./tyres-pit.js";
import { makeInput, steerAxis } from "./input-keys-mouse.js";
import { makeAudio } from "./audio-synth.js";
import { W, H, drawSky, drawRoad, drawRivals, drawCarShape, drawParticles, drawSpeedLines, drawGear } from "./render-road.js";
import { panel, text, drawRaceHud, drawStartLights } from "./hud-tower.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const input = makeInput(canvas);
const audio = makeAudio();
const shot = new URLSearchParams(location.search).get("shot");

const S = {
  mode: "menu", circuitIdx: 0, classIdx: 3, time: 0,
  circuit: CIRCUITS[0], track: null, cars: [], player: null,
  lap: 1, raceTime: 0, count: 0, countTimer: 0, message: "", msgTimer: 0,
  tyres: makeTyres(), particles: [], boost: 0, driftCharge: 0,
  drifting: false, offRoad: false, scraping: false, slip: 0, skyShift: 0,
  finishedAt: 0, championship: {},
};
S.track = buildTrack(S.circuit);
S.cars = makeField(CLASSES[S.classIdx]);
S.player = S.cars[S.cars.length - 1];

function say(msg, secs) { S.message = msg; S.msgTimer = secs || 2.4; }

function startRace() {
  S.circuit = CIRCUITS[S.circuitIdx];
  S.track = buildTrack(S.circuit);
  const keep = {};
  S.cars.forEach((c) => { keep[c.name] = c.points; });
  S.cars = makeField(CLASSES[S.classIdx]);
  S.cars.forEach((c) => { c.points = keep[c.name] || 0; });
  S.player = S.cars[S.cars.length - 1];
  S.lap = 1; S.raceTime = 0; S.count = 0; S.countTimer = 0;
  S.tyres = makeTyres(); S.particles = []; S.boost = 0; S.driftCharge = 0;
  S.mode = "countdown";
  say(S.circuit.name + " — 3 LAPS · 12 RACERS", 3);
  audio.unlock();
}

function raceDist() { return S.circuit.laps * S.track.length; }

function spawnParticles(x, y, n, color, spread, rise) {
  for (let i = 0; i < n; i++) {
    S.particles.push({
      x: x + (Math.random() - 0.5) * spread,
      y: y + (Math.random() - 0.5) * 14,
      r: 5 + Math.random() * 13, life: 0.85,
      vx: (Math.random() - 0.5) * 90, vy: -(rise || 46) * (0.5 + Math.random()),
      color,
    });
  }
  if (S.particles.length > 260) S.particles.splice(0, S.particles.length - 260);
}

function updateRace(dt) {
  const cls = CLASSES[S.classIdx];
  const p = S.player;
  S.raceTime += dt;
  const seg = segmentAt(S.track, p.dist + 900);
  const curve = cornerCurve(seg.curve, S.lap);
  const grip = gripFactor(S.tyres, cls.grip);
  const axis = steerAxis(input);
  S.drifting = input.drift && Math.abs(axis) > 0.25 && p.speed > 110;
  S.offRoad = Math.abs(p.lane) > 1;
  S.scraping = Math.abs(p.lane) > 1.16 && p.speed > 150 && seg.kind === "gear";
  S.slip = slipstreamBoost(p, S.cars);

  let top = cls.top + (S.boost > 0 ? 34 : 0) + S.slip * 22;
  if (S.offRoad) top = Math.min(top, 112);
  if (S.tyres.pitTimer > 0) top = 0;
  if (input.up && S.tyres.pitTimer <= 0) {
    p.speed += cls.accel * 62 * dt * (1 - p.speed / (top * 1.18));
  } else {
    p.speed -= 34 * dt;
  }
  if (input.down) p.speed -= 150 * dt;
  if (S.drifting) {
    p.speed -= 13 * dt;
    S.driftCharge = Math.min(1, S.driftCharge + dt * cls.drift * 0.85);
  } else if (S.driftCharge > 0.35) {
    S.boost = 1.1 + S.driftCharge;
    say("DRIFT BOOST!", 1.4);
    S.driftCharge = 0;
  } else S.driftCharge = Math.max(0, S.driftCharge - dt);
  if (S.boost > 0) S.boost -= dt;
  p.speed = Math.max(0, Math.min(top, p.speed));

  const steerRate = (S.drifting ? 2.5 : 1.75) * grip;
  p.lane += axis * steerRate * dt * Math.min(1, p.speed / 130);
  // Centrifugal push: gear corners throw you wide unless you brake early
  // and hold the moving racing line.
  const onLine = seg.kind === "gear" &&
    Math.abs(p.lane - idealLine(seg.curve, S.lap)) < 0.3;
  const push = curve * Math.pow(p.speed / 250, 2) * dt * (onLine ? 0.16 : 0.42) / grip;
  p.lane -= push;
  p.lane = Math.max(-1.45, Math.min(1.45, p.lane));
  p.dist += p.speed * dt * 16.5;
  S.skyShift += curve * dt * p.speed * 0.00012;

  S.tyres.wear = Math.min(1, S.tyres.wear + wearRate(
    { drifting: S.drifting, offRoad: S.offRoad, scraping: S.scraping, speed: p.speed }, dt));
  if (input.pit && !S.tyres.pitted && S.tyres.pitTimer <= 0 &&
      pitZone(p.dist, S.track.length, p.lane)) {
    S.tyres.pitTimer = 3.2;
    say("PIT STOP — FRESH TYRES…", 3.2);
  }
  if (updatePit(S.tyres, dt) === "fresh") say("FRESH TYRES — GO!", 2);

  const newLap = Math.floor(p.dist / S.track.length) + 1;
  if (newLap > S.lap && newLap <= S.circuit.laps) {
    S.lap = newLap;
    say(`LAP ${S.lap} — GEARS TURNED, LINE MOVED!`, 2.8);
  }
  updateRivals(S.cars, S.track, S.lap, dt, p.dist, raceDist(), S.time);
  audio.engine(p.speed / 270, S.drifting);
  if (S.scraping && Math.random() < 0.5) audio.scrape();

  const carX = W / 2 + axis * 26, carY = H - 58;
  if (S.drifting) spawnParticles(carX - 90, carY - 8, 3, "rgba(244,234,210,0.8)", 190, 60);
  if (S.offRoad && p.speed > 60) spawnParticles(carX, carY - 4, 2, "rgba(160,120,70,0.8)", 220, 80);
  if (S.scraping) spawnParticles(carX + Math.sign(p.lane) * 150, carY - 30, 4, "rgba(255,190,80,0.95)", 40, 30);
  if (S.boost > 0) spawnParticles(carX, carY - 16, 2, "rgba(125,220,255,0.85)", 120, 10);

  if (p.dist >= raceDist()) {
    S.mode = "finish";
    S.finishedAt = S.raceTime;
    awardPoints(S.cars);
    audio.silence(); audio.fanfare();
  }
}

function updateCountdown(dt) {
  S.countTimer += dt;
  const step = Math.floor(S.countTimer / 0.72);
  if (step > S.count && step <= 5) {
    S.count = step;
    audio.countBeep(step >= 5);
  }
  if (S.count >= 5) {
    S.mode = "race";
    if (input.up) { S.boost = 1.6; say("LAUNCH BOOST!", 1.8); }
    else say("GO!", 1.2);
  }
}

function drawMenu() {
  drawSky(ctx, S.circuit, S.time, 0);
  // A strip of road at the bottom so the menu is still the game.
  const preview = { ...S, player: { ...S.player, dist: S.time * 2600, lane: 0, speed: 190 } };
  drawRoad(ctx, preview);
  panel(ctx, 190, 34, 900, 118);
  text(ctx, "CLOCKWORK GP 12", W / 2, 78, 54, "#ffd98a", "center", 800);
  text(ctx, "3 CIRCUITS · 12 RACERS · 3 LAPS · 12 GEAR CORNERS THAT TURN EVERY LAP",
    W / 2, 122, 19, "#bdf3ec", "center");
  CIRCUITS.forEach((c, i) => {
    const x = 190 + i * 308, y = 172;
    panel(ctx, x, y, 284, 132);
    if (i === S.circuitIdx) {
      ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x, y, 284, 132, 10); ctx.stroke();
    }
    drawGear(ctx, x + 48, y + 52, 30, 12, S.time * (i + 1) * 0.4, c.gear, "#173a3f");
    text(ctx, c.name, x + 92, y + 38, 20, "#f4ead2");
    text(ctx, ["Hairpins + yard sweepers", "Pendulum esses, sea wind", "Night gears, lamp-lit"][i],
      x + 92, y + 66, 15, "#bdf3ec");
    text(ctx, "3 LAPS · 12 RACERS", x + 24, y + 108, 15, "#c9973f");
  });
  CLASSES.forEach((c, i) => {
    const x = 118 + i * 268, y = 330;
    panel(ctx, x, y, 244, 196);
    if (i === S.classIdx) {
      ctx.strokeStyle = "#ffd98a"; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(x, y, 244, 196, 10); ctx.stroke();
    }
    drawCarShape(ctx, { ...c, name: c.name, isPlayer: false }, x + 122, y + 92, 150, 0);
    text(ctx, c.name, x + 122, y + 116, 22, "#ffd98a", "center", 800);
    const stats = [["SPEED", c.top / 260], ["GRIP", c.grip], ["DRIFT", c.drift]];
    stats.forEach(([label, v], k) => {
      const sy = y + 140 + k * 19;
      text(ctx, label, x + 18, sy, 12, "#bdf3ec");
      ctx.fillStyle = "rgba(244,234,210,0.2)";
      ctx.beginPath(); ctx.roundRect(x + 78, sy - 5, 140, 10, 5); ctx.fill();
      ctx.fillStyle = "#c9973f";
      ctx.beginPath(); ctx.roundRect(x + 78, sy - 5, 140 * v, 10, 5); ctx.fill();
    });
  });
  panel(ctx, W / 2 - 210, 552, 420, 64);
  text(ctx, "▶  START RACE  (ENTER)", W / 2, 584, 27, "#ffd98a", "center", 800);
  text(ctx, "ARROWS/WASD DRIVE · SPACE DRIFT · P PIT · MOUSE STEERS + CLICKS",
    W / 2, 646, 16, "#f4ead2", "center");
}

function drawFinish() {
  drawSky(ctx, S.circuit, S.time, S.skyShift);
  const drawn = drawRoad(ctx, S);
  drawRivals(ctx, S, drawn);
  drawCarShape(ctx, S.player, W / 2, H - 58, 330, 0);
  const rows = standings(S.cars);
  const pos = positionOf(S.cars, S.player);
  panel(ctx, 330, 52, 620, 520);
  text(ctx, pos === 1 ? "🏆 YOU WIN THE CLOCKWORK GP!" : `FINISHED P${pos} OF 12`,
    W / 2, 96, 34, "#ffd98a", "center", 800);
  text(ctx, `${S.circuit.name} · TIME ${fmtTime(S.finishedAt)} · CHAMPIONSHIP POINTS`,
    W / 2, 132, 17, "#bdf3ec", "center");
  rows.forEach((car, i) => {
    const y = 172 + i * 31;
    if (car.isPlayer) {
      ctx.fillStyle = "rgba(201,151,63,0.35)";
      ctx.beginPath(); ctx.roundRect(356, y - 14, 568, 28, 6); ctx.fill();
    }
    ctx.fillStyle = car.color; ctx.fillRect(376, y - 8, 14, 16);
    text(ctx, `${i + 1}`, 406, y, 19, "#f4ead2");
    text(ctx, car.name, 446, y, 19, car.isPlayer ? "#ffd98a" : "#f4ead2");
    text(ctx, `+${POINTS[i] || 0} PTS`, 760, y, 17, "#bdf3ec", "right");
    text(ctx, `${car.points} TOTAL`, 904, y, 17, "#ffd98a", "right");
  });
  text(ctx, "ENTER — NEXT CIRCUIT", W / 2, 556, 20, "#ffd98a", "center", 800);
}

function drawRace() {
  drawSky(ctx, S.circuit, S.time, S.skyShift);
  const drawn = drawRoad(ctx, S);
  drawRivals(ctx, S, drawn);
  drawParticles(ctx, S.particles);
  const axis = steerAxis(input);
  const shake = S.player.speed > 225 ? (Math.random() - 0.5) * 4 : 0;
  drawCarShape(ctx, S.player, W / 2 + axis * 26 + shake, H - 58, 340, axis);
  drawSpeedLines(ctx, S.player.speed / 270, S.time);
  drawRaceHud(ctx, {
    ...S, laps: S.circuit.laps, pos: positionOf(S.cars, S.player),
    sector: sectorOf(S.player.dist, S.track.length),
    message: S.mode === "race" && S.msgTimer > 0 ? S.message : "",
  });
  if (S.mode === "countdown") drawStartLights(ctx, S.count);
  if (S.driftCharge > 0.05 && S.mode === "race") {
    panel(ctx, W / 2 - 130, H - 232, 260, 30);
    ctx.fillStyle = "#7ddcff";
    ctx.beginPath();
    ctx.roundRect(W / 2 - 118, H - 224, 236 * S.driftCharge, 14, 7);
    ctx.fill();
    text(ctx, "DRIFT CHARGE → BOOST", W / 2, H - 248, 13, "#bdf3ec", "center", 800);
  }
}

function handleMenuInput() {
  if (input.lastKey === "Enter" && S.mode === "menu") { input.lastKey = null; startRace(); return; }
  if (input.lastKey === "Enter" && S.mode === "finish") {
    input.lastKey = null;
    S.circuitIdx = (S.circuitIdx + 1) % CIRCUITS.length;
    startRace();
    return;
  }
  const digit = { Digit1: 0, Digit2: 1, Digit3: 2, Digit4: 3 }[input.lastKey];
  if (digit !== undefined && S.mode === "menu") { S.classIdx = digit; input.lastKey = null; }
  if (input.clicked && S.mode === "menu") {
    const { x, y } = input.clicked;
    input.clicked = null;
    CIRCUITS.forEach((c, i) => {
      if (x > 190 + i * 308 && x < 474 + i * 308 && y > 172 && y < 304) S.circuitIdx = i;
    });
    CLASSES.forEach((c, i) => {
      if (x > 118 + i * 268 && x < 362 + i * 268 && y > 330 && y < 526) S.classIdx = i;
    });
    if (x > W / 2 - 210 && x < W / 2 + 210 && y > 552 && y < 616) startRace();
    S.circuit = CIRCUITS[S.circuitIdx];
    S.track = buildTrack(S.circuit);
  }
}

// Deterministic screenshot states: real renders of the game's own code.
function setupShot(name) {
  S.circuitIdx = 0; S.classIdx = 3;
  startRace();
  const p = S.player;
  if (name === "garage") { S.mode = "menu"; return; }
  if (name === "start") {
    S.mode = "countdown"; S.count = 3;
    S.cars.forEach((c, i) => { if (!c.isPlayer) c.dist = 700 + (11 - i) * 620; });
    p.speed = 0;
    return;
  }
  if (name === "finish") {
    const order = [2, 0, 5, 1, 3, 4, 6, 7, 8, 9, 10];
    S.cars.forEach((c) => { c.points = 0; });
    order.forEach((idx, rank) => { S.cars[idx].dist = raceDist() + (12 - rank) * 800; });
    p.dist = raceDist() + 9 * 800;
    p.lane = 0.1; p.speed = 164; S.lap = 3; S.finishedAt = 104.6;
    awardPoints(S.cars);
    S.mode = "finish";
    return;
  }
  // cover: lap 2, P4, drifting through a gear corner in a close field.
  S.mode = "race";
  p.dist = S.track.length + 180 * 200;
  p.lane = -0.34; p.speed = 187; S.lap = 2; S.raceTime = 58.4;
  S.tyres.wear = 0.44; S.driftCharge = 0.62; S.slip = 0.4;
  const ahead = [2600, 5200, 8400];
  const behind = [-1800, -3600, -5600, -7800, -10200, -12800, -15600, -18600];
  let ai = 0, bi = 0;
  S.cars.forEach((c) => {
    if (c.isPlayer) return;
    if (ai < ahead.length) { c.dist = p.dist + ahead[ai]; c.lane = [-0.4, 0.35, -0.1][ai]; ai++; }
    else { c.dist = p.dist + behind[bi]; c.lane = (bi % 2 ? 0.4 : -0.4); bi++; }
    c.speed = 185;
  });
  say("GEAR CORNER — LINE MOVED!", 9);
  for (let i = 0; i < 46; i++) {
    S.particles.push({
      x: W / 2 - 150 + Math.random() * 300, y: H - 78 + Math.random() * 34,
      r: 7 + Math.random() * 17, life: 0.5 + Math.random() * 0.45,
      vx: 0, vy: -30, color: "rgba(244,234,210,0.8)",
    });
  }
}
if (shot) setupShot(shot);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  S.time += dt;
  if (S.msgTimer > 0) S.msgTimer -= dt;
  S.particles = S.particles.filter((p) => (p.life -= dt * 0.9) > 0);
  S.particles.forEach((p) => { p.x += p.vx * dt; p.y += p.vy * dt; p.r += dt * 22; });
  if (!shot) {
    handleMenuInput();
    if (S.mode === "countdown") updateCountdown(dt);
    else if (S.mode === "race") updateRace(dt);
  }
  if (S.mode === "menu") drawMenu();
  else if (S.mode === "finish") drawFinish();
  else drawRace();
  window.__clockwork = S;
requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
