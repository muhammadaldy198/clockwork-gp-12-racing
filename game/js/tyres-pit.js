// tyres-pit.js — wear that you can feel, and one pit decision per race:
// stop under the clock tower for fresh rubber, or nurse worn tyres home.
export function makeTyres() {
  return { wear: 0, pitted: false, pitTimer: 0, inPitLane: false };
}
export function wearRate(state, dt) {
  let rate = 0.0035;
  if (state.drifting) rate += 0.02;
  if (state.offRoad) rate += 0.016;
  if (state.scraping) rate += 0.03;
  return rate * dt * (state.speed / 200);
}
export function gripFactor(tyres, classGrip) {
  return classGrip * (1 - tyres.wear * 0.38);
}
export function tyreLabel(tyres) {
  if (tyres.wear < 0.35) return "FRESH";
  if (tyres.wear < 0.65) return "WORN";
  if (tyres.wear < 0.85) return "SLIDING";
  return "BALD — PIT!";
}
// Pit lane is the first stretch of the lap, hard against the right kerb.
export function pitZone(dist, trackLen, lane) {
  const within = ((dist % trackLen) + trackLen) % trackLen;
  return within < trackLen * 0.055 && lane > 0.62;
}
export function updatePit(tyres, dt) {
  if (tyres.pitTimer > 0) {
    tyres.pitTimer -= dt;
    if (tyres.pitTimer <= 0) {
      tyres.wear = 0;
      tyres.pitted = true;
      return "fresh";
    }
  }
  return null;
}
