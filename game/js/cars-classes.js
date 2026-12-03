// cars-classes.js — four playable classes with real trade-offs, and the
// eleven named rivals, each told apart by silhouette and livery.
export const CLASSES = [
  { id: "dart", name: "DART", shape: "wedge", color: "#e2483d", trim: "#ffd98a",
    top: 252, accel: 0.62, grip: 0.82, drift: 0.55, blurb: "Fastest in a straight line, nervous on worn tyres." },
  { id: "mule", name: "MULE", shape: "hauler", color: "#3d9db5", trim: "#eaf6f5",
    top: 228, accel: 0.78, grip: 0.95, drift: 0.38, blurb: "Plants itself through gear corners, slow to wind up." },
  { id: "viper", name: "VIPER", shape: "openwheel", color: "#7bc950", trim: "#173a2a",
    top: 242, accel: 0.7, grip: 0.74, drift: 0.92, blurb: "Drifts on command; every slide eats the rear tyres." },
  { id: "coupe", name: "COUPE", shape: "coupe", color: "#f2a541", trim: "#3a2410",
    top: 238, accel: 0.66, grip: 0.88, drift: 0.66, blurb: "The balanced clock: no weakness, no gift." },
];

export const RIVALS = [
  { name: "VESPER", shape: "wedge", color: "#8e5bd6", skill: 0.985 },
  { name: "OTTO", shape: "hauler", color: "#d65b8e", skill: 0.972 },
  { name: "BRASS", shape: "coupe", color: "#c9973f", skill: 0.968 },
  { name: "NIXIE", shape: "openwheel", color: "#4dc9c0", skill: 0.961 },
  { name: "TALLOW", shape: "buggy", color: "#e8e3d5", skill: 0.955 },
  { name: "ROOK", shape: "wedge", color: "#2e3a67", skill: 0.949 },
  { name: "MIRA", shape: "coupe", color: "#e2483d", skill: 0.943 },
  { name: "PISTON", shape: "hauler", color: "#5b7a3a", skill: 0.937 },
  { name: "SABLE", shape: "openwheel", color: "#22252e", skill: 0.931 },
  { name: "JUNIPER", shape: "buggy", color: "#3fa66a", skill: 0.925 },
  { name: "COG", shape: "coupe", color: "#b0b7c3", skill: 0.918 },
];

export function makeField(playerClass) {
  const cars = RIVALS.map((r, i) => ({
    name: r.name, shape: r.shape, color: r.color, trim: "#f4ead2",
    skill: r.skill, isPlayer: false,
    dist: (11 - i) * 420 + 900, lane: (i % 2 === 0 ? -0.42 : 0.42),
    speed: 0, wobble: i * 1.7, points: 0, finished: false,
  }));
  cars.push({
    name: "YOU", shape: playerClass.shape, color: playerClass.color,
    trim: playerClass.trim, skill: 1, isPlayer: true,
    dist: 0, lane: 0, speed: 0, wobble: 0, points: 0, finished: false,
  });
  return cars;
}
