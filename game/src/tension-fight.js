// The fight: reel to gain line, ease off when the fish surges.
// Tension is the whole game — too much snaps the line, too little
// for too long lets the fish shake the hook.

export function startFight(species, kg, startX, startY, rng) {
  const strength = species.fight * (0.7 + kg / Math.max(1, species.maxKg));
  return {
    species, kg,
    distance: 100,          // 100 = at the bobber, 0 = at the dock
    tension: 18,            // 0..100, snap at the line's limit
    slackTime: 0,
    x: startX, y: startY,
    surgeTimer: 1.6 + rng() * 2.2,
    surgeWarn: 0,           // telegraph before the run
    surging: 0,             // seconds left in the run
    strength,
    phase: rng() * Math.PI * 2,
    splashes: [],
    outcome: null,          // "landed" | "snapped" | "escaped"
  };
}

export function tensionLimitForGear(lineLevel, rodLevel) {
  return 86 + lineLevel * 7 + rodLevel * 3;
}

// One tick of the fight. `reeling` is the player's hold; the fish
// answers with surges you can read: it turns, flashes, then runs.
export function updateFight(fight, dt, reeling, gear, rng) {
  if (fight.outcome) return fight;
  fight.phase += dt * (2.2 + fight.strength);
  const limit = tensionLimitForGear(gear.line, gear.rod);

  if (fight.surgeWarn > 0) {
    fight.surgeWarn -= dt;
    if (fight.surgeWarn <= 0) fight.surging = 0.7 + rng() * 0.8;
  } else if (fight.surging > 0) {
    fight.surging -= dt;
  } else {
    fight.surgeTimer -= dt;
    if (fight.surgeTimer <= 0) {
      fight.surgeWarn = 0.55;
      fight.surgeTimer = Math.max(1.1, 3.4 - fight.strength) + rng() * 1.8;
    }
  }

  const surgePull = fight.surging > 0 ? 26 * fight.strength : 0;
  const steadyPull = 5.5 * fight.strength + Math.sin(fight.phase) * 3;

  if (reeling) {
    const gain = fight.surging > 0 ? 2.2 : 10.5;
    fight.distance -= gain * dt * (1 + gear.rod * 0.12);
    fight.tension += (17 + surgePull + steadyPull) * dt;
  } else {
    fight.distance += (fight.surging > 0 ? 7.5 * fight.strength : 1.1) * dt;
    fight.tension -= 30 * dt;
  }
  fight.tension += (steadyPull - 4) * dt;
  fight.tension = Math.max(0, Math.min(112, fight.tension));
  fight.distance = Math.max(0, Math.min(108, fight.distance));

  if (fight.tension < 9 && fight.distance > 12) {
    fight.slackTime += dt;
    if (fight.slackTime > 2.6) fight.outcome = "escaped";
  } else {
    fight.slackTime = Math.max(0, fight.slackTime - dt * 2);
  }
  if (fight.tension >= limit + 14) fight.outcome = "snapped";
  if (fight.distance <= 1.5) fight.outcome = "landed";
  if (fight.distance >= 107) fight.outcome = "escaped";
  return fight;
}

export function fightFishPosition(fight, dockX, dockY, bobberX, bobberY, timeSec) {
  const t = fight.distance / 100;
  const x = dockX + (bobberX - dockX) * t + Math.sin(timeSec * 1.7 + fight.phase) * 16 * t;
  const y = dockY + (bobberY - dockY) * t + Math.sin(timeSec * 3.1) * 4;
  return { x, y };
}

export function spawnFightSplash(fight, x, y, rng, big) {
  const drops = big ? 26 : 10;
  for (let i = 0; i < drops; i++) {
    fight.splashes.push({
      x, y,
      vx: (rng() - 0.5) * (big ? 260 : 150),
      vy: -(60 + rng() * (big ? 210 : 120)),
      born: 0, life: 0.55 + rng() * 0.4,
    });
  }
}

export function updateAndDrawSplashes(ctx, fight, dt) {
  fight.splashes = fight.splashes.filter((d) => (d.born += dt) < d.life);
  ctx.fillStyle = "rgba(235,248,255,0.9)";
  for (const d of fight.splashes) {
    d.vy += 640 * dt;
    d.x += d.vx * dt;
    d.y += d.vy * dt;
    const r = 2.6 * (1 - d.born / d.life) + 0.8;
    ctx.beginPath();
    ctx.arc(d.x, d.y, r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The line from rod tip to fish: it sags when slack and sings
// straight (and red) when the strain is near the limit.
export function drawTautLine(ctx, tipX, tipY, fishX, fishY, tension, limit) {
  const strain = Math.min(1, tension / limit);
  const sag = (1 - strain) * 46;
  ctx.strokeStyle = strain > 0.82 ? "rgba(255,90,70,0.95)"
    : strain > 0.6 ? "rgba(255,205,120,0.95)"
    : "rgba(245,245,235,0.9)";
  ctx.lineWidth = strain > 0.82 ? 2.4 : 1.7;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo((tipX + fishX) / 2, (tipY + fishY) / 2 + sag, fishX, fishY);
  ctx.stroke();
}

export function drawSlackLine(ctx, tipX, tipY, bobberX, bobberY, timeSec) {
  ctx.strokeStyle = "rgba(245,245,235,0.75)";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(tipX, tipY);
  ctx.quadraticCurveTo(
    (tipX + bobberX) / 2,
    Math.max(tipY, bobberY) + 34 + Math.sin(timeSec * 1.8) * 4,
    bobberX, bobberY,
  );
  ctx.stroke();
}
