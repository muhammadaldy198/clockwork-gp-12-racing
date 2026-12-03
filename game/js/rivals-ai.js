// rivals-ai.js — eleven rivals who brake for gear corners, hunt the moving
// racing line, slipstream each other, and stay close for the whole race.
import { segmentAt, idealLine, cornerCurve } from "./track-gears.js";

export function rivalTargetSpeed(car, track, lap, playerDist, raceDist) {
  const seg = segmentAt(track, car.dist + 2600);
  const curve = Math.abs(cornerCurve(seg.curve, lap));
  const cornerCap = 262 - curve * 26;
  let target = Math.min(248 * car.skill, cornerCap);
  // Rubber band: the field breathes around the player, never runs away.
  const gap = car.dist - playerDist;
  if (gap > 9000) target *= 0.94;
  else if (gap > 4500) target *= 0.975;
  else if (gap < -9000) target *= 1.045;
  else if (gap < -4500) target *= 1.02;
  if (car.dist > raceDist) target *= 0.9;
  return target;
}

export function updateRivals(cars, track, lap, dt, playerDist, raceDist, time) {
  for (const car of cars) {
    if (car.isPlayer || car.finished) continue;
    const target = rivalTargetSpeed(car, track, lap, playerDist, raceDist);
    const rate = target > car.speed ? 26 : 95;
    car.speed += Math.max(-rate * dt, Math.min(rate * dt, target - car.speed));
    car.dist += car.speed * dt * 16.5;
    const seg = segmentAt(track, car.dist + 1200);
    const want = idealLine(seg.curve, lap) + Math.sin(time * 0.7 + car.wobble) * 0.16;
    car.lane += (want - car.lane) * Math.min(1, dt * 1.6);
    if (car.dist >= raceDist) car.finished = true;
  }
}

// Slipstream: sitting in a rival's wake within a car length and a lane.
export function slipstreamBoost(player, cars) {
  for (const car of cars) {
    if (car.isPlayer) continue;
    const ahead = car.dist - player.dist;
    if (ahead > 300 && ahead < 2400 && Math.abs(car.lane - player.lane) < 0.34) {
      return 1 - ahead / 2400;
    }
  }
  return 0;
}
