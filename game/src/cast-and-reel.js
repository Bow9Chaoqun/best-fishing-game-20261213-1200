// Casting and waiting: aim, charge, the lure's arc, where it lands
// decides the spot, then the bobber game — nibbles you must ignore
// and the one real bite you must not.

import { FISHING_SPOTS } from "./lake-scene.js";
import { pickSpeciesForSpotAndPhase } from "./fish-species.js";

export const CAST_MIN_X = 470;
export const CAST_MAX_X = 1160;

// Which spot a landing point belongs to (nearest within reach).
export function spotForLanding(x, y) {
  let best = FISHING_SPOTS[0];
  let bestDist = Infinity;
  for (const spot of FISHING_SPOTS) {
    const d = Math.hypot(x - spot.x, (y - spot.y) * 2.4);
    if (d < bestDist) { bestDist = d; best = spot; }
  }
  return best;
}

// Power 0..1 maps to distance; a better rod reaches the deep hole
// without a perfect charge, and aim shifts the landing sideways.
export function landingPointForCast(aimX, power, rodLevel) {
  const reach = 0.72 + rodLevel * 0.14;
  const x = CAST_MIN_X + (CAST_MAX_X - CAST_MIN_X) * Math.min(1, power * reach + (aimX - 0.5) * 0.12);
  const y = 522 - power * 86 + Math.sin(x * 0.01) * 8;
  return { x, y };
}

export function makeCastFlight(fromX, fromY, toX, toY) {
  return { fromX, fromY, toX, toY, t: 0, duration: 0.85 + Math.hypot(toX - fromX, toY - fromY) / 1400 };
}

export function castFlightPosition(flight) {
  const t = Math.min(1, flight.t / flight.duration);
  const x = flight.fromX + (flight.toX - flight.fromX) * t;
  const arc = Math.sin(t * Math.PI) * (150 + (flight.toX - flight.fromX) * 0.16);
  const y = flight.fromY + (flight.toY - flight.fromY) * t - arc;
  return { x, y, done: t >= 1 };
}

// The wait: a bite is scheduled, with decoy nibbles before it. Glow
// lures shorten the wait, and dawn/dusk fish bite sooner.
export function scheduleBite(phaseId, lureLevel, rng) {
  const eager = { dawn: 0.65, morning: 0.9, noon: 1.35, afternoon: 1.0, dusk: 0.6, night: 0.85 }[phaseId] || 1;
  const wait = (2.6 + rng() * 4.6) * eager * (1 - lureLevel * 0.16);
  const nibbles = [];
  const nibbleCount = Math.floor(rng() * 3);
  for (let i = 0; i < nibbleCount; i++) nibbles.push(wait * (0.25 + rng() * 0.55));
  return { biteAt: wait, nibbles: nibbles.sort((a, b) => a - b), waited: 0, nibbleIndex: 0 };
}

// Hooking the bite chooses the fish: spot + hour + luck decide who
// was down there, and heavier fish for their species fight harder.
export function rollHookedFish(spotId, phaseId, rng, luckyCharm) {
  return pickSpeciesForSpotAndPhase(spotId, phaseId, rng, luckyCharm);
}

export function drawBobberAndLure(ctx, x, y, timeSec, state) {
  const bob = state === "bite" ? Math.abs(Math.sin(timeSec * 22)) * -10
    : state === "nibble" ? Math.sin(timeSec * 26) * 3
    : Math.sin(timeSec * 2.1) * 2.4;
  ctx.fillStyle = "rgba(0,0,0,0.22)";
  ctx.beginPath();
  ctx.ellipse(x, y + 5, 13, 4, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#f4f1e6";
  ctx.beginPath();
  ctx.arc(x, y + bob, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#d63a2c";
  ctx.beginPath();
  ctx.arc(x, y + bob, 9, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "#5a4632";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y + bob - 8);
  ctx.lineTo(x, y + bob - 20);
  ctx.stroke();
  ctx.fillStyle = "#ffd94d";
  ctx.beginPath();
  ctx.arc(x, y + bob - 21, 3.6, 0, Math.PI * 2);
  ctx.fill();
  return { x, y: y + bob - 20 };
}

export function drawAimGuide(ctx, fromX, fromY, aimX, power, rodLevel, timeSec) {
  const land = landingPointForCast(aimX, Math.max(power, 0.06), rodLevel);
  ctx.strokeStyle = "rgba(255,240,190,0.75)";
  ctx.lineWidth = 2.2;
  ctx.setLineDash([2, 9]);
  ctx.lineCap = "round";
  ctx.beginPath();
  for (let i = 0; i <= 24; i++) {
    const t = i / 24;
    const x = fromX + (land.x - fromX) * t;
    const y = fromY + (land.y - fromY) * t - Math.sin(t * Math.PI) * (150 + (land.x - fromX) * 0.16);
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.setLineDash([]);
  const pulse = 1 + Math.sin(timeSec * 4) * 0.12;
  ctx.strokeStyle = "rgba(255,220,130,0.95)";
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.ellipse(land.x, land.y, 26 * pulse, 9 * pulse, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#ffe9a8";
  ctx.beginPath();
  ctx.arc(land.x, land.y, 3.4, 0, Math.PI * 2);
  ctx.fill();
  return land;
}
