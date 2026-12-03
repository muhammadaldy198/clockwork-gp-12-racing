// race-timing.js — positions, gaps, sectors, laps and championship points.
export const POINTS = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1, 0, 0];

export function standings(cars) {
  return [...cars].sort((a, b) => b.dist - a.dist);
}
export function positionOf(cars, car) {
  return standings(cars).indexOf(car) + 1;
}
export function gapSeconds(car, leader) {
  return Math.max(0, (leader.dist - car.dist) / 3900);
}
export function fmtTime(t) {
  if (!isFinite(t) || t <= 0) return "--:--.-";
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return m + ":" + (s < 10 ? "0" : "") + s.toFixed(1);
}
export function fmtGap(g) {
  return g <= 0.05 ? "LEADER" : "+" + g.toFixed(1);
}
export function awardPoints(cars) {
  standings(cars).forEach((car, i) => { car.points += POINTS[i] || 0; });
}
export function sectorOf(dist, trackLen) {
  const within = ((dist % trackLen) + trackLen) % trackLen;
  return Math.min(3, Math.floor(within / (trackLen / 3)) + 1);
}
