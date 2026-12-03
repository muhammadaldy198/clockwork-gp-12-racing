// track-gears.js — three circuits built from segments; twelve gear corners
// rotate one tooth every lap, moving the braking point and the racing line.
export const SEG_LEN = 200;
export const RUMBLE = 3;

export const CIRCUITS = [
  { id: "yard", name: "GEARWORKS YARD", laps: 3, sky: ["#f7c873", "#e2703a", "#5b2a4a"],
    ground: "#274d43", groundAlt: "#2d574b", gear: "#c9973f", accent: "#ffd98a",
    corners: [0,0,2,2,0,-3,-3,0,4,4,0,-2,0,0,3,0,-4,-4,0,2,0,0,-2,-2] },
  { id: "coast", name: "PENDULUM COAST", laps: 3, sky: ["#a8e6e0", "#3d9db5", "#173a5e"],
    ground: "#1d4a4a", groundAlt: "#225454", gear: "#d8b25c", accent: "#bdf3ec",
    corners: [0,3,3,0,-2,-2,0,0,5,5,0,-3,0,2,2,0,-5,-5,0,0,3,0,-2,0] },
  { id: "belfry", name: "MIDNIGHT BELFRY", laps: 3, sky: ["#2b3a6e", "#141c3d", "#070b1e"],
    ground: "#16283a", groundAlt: "#1a3044", gear: "#b98a3e", accent: "#ffe9b0",
    corners: [0,0,-4,-4,0,2,0,4,4,0,-2,-2,0,5,5,0,-3,0,0,-5,0,3,3,0] },
];

// One tooth of rotation per lap: corner strength and ideal line both shift.
export function gearShift(lap) { return ((lap - 1) % 3) - 1; }
export function cornerCurve(base, lap) {
  if (base === 0) return 0;
  return base + Math.sign(base) * gearShift(lap) * 0.55;
}
export function idealLine(base, lap) {
  if (base === 0) return 0;
  return Math.max(-0.72, Math.min(0.72, -Math.sign(base) * 0.38 + gearShift(lap) * 0.24));
}

export function buildTrack(circuit) {
  const segs = [];
  const add = (curve, n, kind) => {
    for (let i = 0; i < n; i++) segs.push({ curve, kind: kind || "road", index: segs.length });
  };
  add(0, 14, "start");
  circuit.corners.forEach((c, i) => {
    add(c * 0.45, 5, "entry");
    add(c, 9, c === 0 ? "road" : "gear");
    add(c * 0.45, 5, "exit");
    if (i % 2 === 1) add(0, 6, "road");
  });
  add(0, 10, "finish");
  segs.forEach((s, i) => {
    s.z = i * SEG_LEN;
    s.gearSide = s.kind === "gear" ? (Math.sign(s.curve) || 1) : 0;
    s.brakeBoard = 0;
  });
  // Braking boards 150 / 100 / 50 before every gear corner.
  for (let i = 0; i < segs.length; i++) {
    if (segs[i].kind === "gear" && segs[i - 1] && segs[i - 1].kind !== "gear") {
      [18, 12, 6].forEach((back, k) => {
        const j = (i - back + segs.length) % segs.length;
        segs[j].brakeBoard = [150, 100, 50][k];
      });
    }
  }
  return { segs, length: segs.length * SEG_LEN, count: segs.length };
}

export function segmentAt(track, z) {
  const n = track.count;
  const i = Math.floor(z / SEG_LEN) % n;
  return track.segs[(i + n) % n];
}

// Minimap outline: integrate heading from curvature so the shape is the track.
export function trackOutline(track) {
  const totalTurn = track.segs.reduce((a, s) => a + s.curve, 0);
  const turnScale = totalTurn !== 0 ? (Math.PI * 2) / totalTurn : 0.004;
  let x = 0, y = 0, heading = -Math.PI / 2;
  const pts = [];
  for (const s of track.segs) {
    heading += s.curve * turnScale;
    x += Math.cos(heading) * 6;
    y += Math.sin(heading) * 6;
    pts.push([x, y]);
  }
  let minX = 1e9, maxX = -1e9, minY = 1e9, maxY = -1e9;
  for (const [px, py] of pts) {
    minX = Math.min(minX, px); maxX = Math.max(maxX, px);
    minY = Math.min(minY, py); maxY = Math.max(maxY, py);
  }
  return { pts, minX, maxX, minY, maxY };
}
