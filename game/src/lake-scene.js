// Painting Last Light Lake: sky by the hour, hills, reflective water,
// the three fishing spots, the dock, and the angler with a bending rod.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const HORIZON_Y = 302;

export const FISHING_SPOTS = [
  { id: "reeds", name: "Reed Edge", x: 545, y: 468, hint: "perch & pike hide here" },
  { id: "lilies", name: "Lily Pads", x: 790, y: 512, hint: "bluegill, carp, maybe koi" },
  { id: "deep", name: "Deep Hole", x: 1052, y: 448, hint: "catfish & trout, far cast" },
];

export const DAY_PHASES = [
  { id: "dawn", name: "Dawn", from: 5.5, skyTop: "#3d4a7a", skyLow: "#f2a65e", sun: "#ffd9a0", waterTop: "#7a6a8a", waterLow: "#2e3a5c", hillFar: "#4a5578", hillNear: "#2f3a52" },
  { id: "morning", name: "Morning", from: 8, skyTop: "#6fb3dd", skyLow: "#dff0e8", sun: "#fff3c4", waterTop: "#7fb8c9", waterLow: "#2f6a86", hillFar: "#7ba58a", hillNear: "#4a7a5e" },
  { id: "noon", name: "Midday", from: 11.5, skyTop: "#4fa8e0", skyLow: "#cfeef5", sun: "#ffffff", waterTop: "#63b8cf", waterLow: "#22688c", hillFar: "#84b28e", hillNear: "#4f8560" },
  { id: "afternoon", name: "Afternoon", from: 15, skyTop: "#5d9fd0", skyLow: "#f5e3b8", sun: "#ffedb5", waterTop: "#6faec0", waterLow: "#2c6180", hillFar: "#7a9a7e", hillNear: "#476e54" },
  { id: "dusk", name: "Dusk", from: 17.5, skyTop: "#46356e", skyLow: "#f07f4a", sun: "#ffb36b", waterTop: "#8a5f7e", waterLow: "#2c2c50", hillFar: "#55466e", hillNear: "#33294a" },
  { id: "night", name: "Night", from: 19.5, skyTop: "#0d1430", skyLow: "#2c3a5e", sun: "#e8ecf5", waterTop: "#33456e", waterLow: "#101a33", hillFar: "#232f4a", hillNear: "#161f33" },
];

export function phaseForHour(hour) {
  let current = DAY_PHASES[0];
  for (const phase of DAY_PHASES) if (hour >= phase.from) current = phase;
  return current;
}

function parseColor(c) {
  if (c.startsWith("#")) return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  return c.match(/\d+/g).slice(0, 3).map(Number);
}

function lerpColor(a, b, t) {
  const pa = parseColor(a);
  const pb = parseColor(b);
  const mix = pa.map((v, i) => Math.round(v + (pb[i] - v) * t));
  return `rgb(${mix[0]},${mix[1]},${mix[2]})`;
}

// Blend between the two nearest phases so the light slides, not steps.
export function paletteForHour(hour) {
  let i = 0;
  while (i < DAY_PHASES.length - 1 && hour >= DAY_PHASES[i + 1].from) i++;
  const a = DAY_PHASES[i];
  const b = DAY_PHASES[Math.min(i + 1, DAY_PHASES.length - 1)];
  const span = Math.max(0.001, b.from - a.from);
  const t = Math.min(1, Math.max(0, (hour - a.from) / span));
  const out = { phase: a };
  for (const key of ["skyTop", "skyLow", "sun", "waterTop", "waterLow", "hillFar", "hillNear"]) {
    out[key] = lerpColor(a[key], b[key], t * 0.85);
  }
  return out;
}

export function sunPositionForHour(hour) {
  // A lazy arc: rises left at dawn, sets right at dusk, moon after.
  const t = Math.min(1, Math.max(0, (hour - 5.5) / 14.5));
  return { x: 180 + t * 920, y: HORIZON_Y - Math.sin(t * Math.PI) * 215 - 12, night: hour >= 19.5 };
}

export function paintSkyAndHills(ctx, hour, timeSec) {
  const pal = paletteForHour(hour);
  const sky = ctx.createLinearGradient(0, 0, 0, HORIZON_Y);
  sky.addColorStop(0, pal.skyTop);
  sky.addColorStop(1, pal.skyLow);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, HORIZON_Y + 2);

  if (hour >= 18.8) {
    ctx.fillStyle = "rgba(255,255,255,0.8)";
    for (let i = 0; i < 70; i++) {
      const sx = (i * 173) % VIEW_W;
      const sy = (i * 97) % 240;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(timeSec * 1.4 + i));
      ctx.globalAlpha = tw * Math.min(1, (hour - 18.8) / 1.2);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  const sun = sunPositionForHour(hour);
  const glow = ctx.createRadialGradient(sun.x, sun.y, 4, sun.x, sun.y, 130);
  glow.addColorStop(0, pal.sun);
  glow.addColorStop(0.25, "rgba(255,220,160,0.35)");
  glow.addColorStop(1, "rgba(255,220,160,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(sun.x - 140, sun.y - 140, 280, 280);
  ctx.fillStyle = pal.sun;
  ctx.beginPath();
  ctx.arc(sun.x, sun.y, sun.night ? 24 : 34, 0, Math.PI * 2);
  ctx.fill();
  if (sun.night) {
    ctx.fillStyle = pal.skyTop;
    ctx.beginPath();
    ctx.arc(sun.x + 11, sun.y - 6, 20, 0, Math.PI * 2);
    ctx.fill();
  }

  // Slow clouds, tinted by the hour.
  ctx.fillStyle = "rgba(255,255,255,0.28)";
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 263 + timeSec * (4 + i)) % (VIEW_W + 320)) - 160;
    const cy = 46 + (i % 3) * 52;
    for (const [dx, dy, r] of [[0, 0, 34], [36, 6, 26], [-38, 8, 24], [12, -12, 24]]) {
      ctx.beginPath();
      ctx.ellipse(cx + dx, cy + dy, r * 1.7, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Two hill ridges with a pine fringe on the near one.
  ctx.fillStyle = pal.hillFar;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    ctx.lineTo(x, HORIZON_Y - 62 - Math.sin(x * 0.004 + 1.2) * 34 - Math.sin(x * 0.011) * 12);
  }
  ctx.lineTo(VIEW_W, HORIZON_Y);
  ctx.fill();

  ctx.fillStyle = pal.hillNear;
  ctx.beginPath();
  ctx.moveTo(0, HORIZON_Y);
  for (let x = 0; x <= VIEW_W; x += 40) {
    ctx.lineTo(x, HORIZON_Y - 26 - Math.sin(x * 0.006 + 4) * 20 - Math.sin(x * 0.017 + 2) * 7);
  }
  ctx.lineTo(VIEW_W, HORIZON_Y);
  ctx.fill();
  ctx.fillStyle = "rgba(10,20,16,0.55)";
  for (let i = 0; i < 90; i++) {
    const tx = (i * 61) % VIEW_W;
    const ty = HORIZON_Y - 24 - Math.sin(tx * 0.006 + 4) * 20 - Math.sin(tx * 0.017 + 2) * 7;
    const th = 16 + (i % 5) * 4;
    ctx.beginPath();
    ctx.moveTo(tx, ty - th);
    ctx.lineTo(tx - 6, ty + 2);
    ctx.lineTo(tx + 6, ty + 2);
    ctx.fill();
  }
  return pal;
}

export function paintWater(ctx, hour, timeSec, ripples) {
  const pal = paletteForHour(hour);
  const water = ctx.createLinearGradient(0, HORIZON_Y, 0, VIEW_H);
  water.addColorStop(0, pal.waterTop);
  water.addColorStop(0.35, lerpColor(pal.waterTop, pal.waterLow, 0.55));
  water.addColorStop(1, pal.waterLow);
  ctx.fillStyle = water;
  ctx.fillRect(0, HORIZON_Y, VIEW_W, VIEW_H - HORIZON_Y);

  // The sun's glitter path, shimmering down the middle of the lake.
  const sun = sunPositionForHour(hour);
  for (let i = 0; i < 46; i++) {
    const ry = HORIZON_Y + 8 + i * 9;
    const spread = 14 + i * 3.4;
    const wob = Math.sin(timeSec * 2.2 + i * 1.7) * spread * 0.35;
    const w = spread * (0.5 + 0.5 * Math.abs(Math.sin(i * 2.3 + timeSec)));
    ctx.fillStyle = `rgba(255,225,170,${0.34 - i * 0.006})`;
    ctx.fillRect(sun.x + wob - w / 2, ry, w, 3);
  }

  // Drifting ripple strokes give the surface its grain.
  ctx.strokeStyle = "rgba(255,255,255,0.16)";
  ctx.lineWidth = 1.6;
  for (let i = 0; i < 60; i++) {
    const rx = (i * 211 + Math.sin(timeSec * 0.5 + i) * 14 + VIEW_W) % VIEW_W;
    const ry = HORIZON_Y + 18 + ((i * 67) % 380);
    const len = 16 + (ry - HORIZON_Y) * 0.09;
    ctx.beginPath();
    ctx.moveTo(rx, ry);
    ctx.quadraticCurveTo(rx + len / 2, ry - 2.5, rx + len, ry);
    ctx.stroke();
  }

  // Expanding rings wherever something touched the water.
  for (const r of ripples) {
    const age = timeSec - r.born;
    if (age < 0 || age > 1.6) continue;
    ctx.strokeStyle = `rgba(255,255,255,${0.55 * (1 - age / 1.6)})`;
    ctx.lineWidth = 2;
    for (const k of [1, 0.62]) {
      ctx.beginPath();
      ctx.ellipse(r.x, r.y, age * 46 * k * r.scale, age * 13 * k * r.scale, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
}

export function paintFishingSpots(ctx, timeSec, activeSpotId) {
  // Reed bed.
  const reeds = FISHING_SPOTS[0];
  ctx.strokeStyle = "#3f6b3a";
  ctx.lineWidth = 3;
  for (let i = 0; i < 26; i++) {
    const bx = reeds.x - 78 + i * 6.2;
    const sway = Math.sin(timeSec * 1.3 + i * 0.8) * 5;
    const top = reeds.y - 66 - (i % 5) * 9;
    ctx.beginPath();
    ctx.moveTo(bx, reeds.y + 16);
    ctx.quadraticCurveTo(bx + sway * 0.4, (reeds.y + top) / 2, bx + sway, top);
    ctx.stroke();
    if (i % 4 === 1) {
      ctx.fillStyle = "#7a4a26";
      ctx.beginPath();
      ctx.ellipse(bx + sway, top + 12, 4, 13, sway * 0.02, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Lily pads with two flowers.
  const lilies = FISHING_SPOTS[1];
  for (let i = 0; i < 11; i++) {
    const px = lilies.x - 105 + (i % 6) * 42 + (i > 5 ? 18 : 0);
    const py = lilies.y - 22 + Math.floor(i / 6) * 40 + Math.sin(timeSec + i) * 1.6;
    ctx.fillStyle = i % 2 ? "#3e7d46" : "#4c9153";
    ctx.beginPath();
    ctx.ellipse(px, py, 27, 10, 0, 0.35, Math.PI * 2 - 0.35);
    ctx.lineTo(px, py);
    ctx.fill();
  }
  for (const [fx, fy] of [[lilies.x - 58, lilies.y - 30], [lilies.x + 72, lilies.y + 12]]) {
    ctx.fillStyle = "#f4a7c3";
    for (let p = 0; p < 5; p++) {
      const a = (p / 5) * Math.PI * 2;
      ctx.beginPath();
      ctx.ellipse(fx + Math.cos(a) * 7, fy + Math.sin(a) * 3.4, 7, 4, a, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath();
    ctx.arc(fx, fy, 3.4, 0, Math.PI * 2);
    ctx.fill();
  }

  // The deep hole: a darker lens of water with a slow swirl.
  const deep = FISHING_SPOTS[2];
  const hole = ctx.createRadialGradient(deep.x, deep.y, 6, deep.x, deep.y, 118);
  hole.addColorStop(0, "rgba(6,16,34,0.62)");
  hole.addColorStop(1, "rgba(6,16,34,0)");
  ctx.fillStyle = hole;
  ctx.beginPath();
  ctx.ellipse(deep.x, deep.y, 118, 34, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(200,225,255,0.3)";
  ctx.lineWidth = 1.8;
  for (let i = 0; i < 3; i++) {
    const r = 26 + i * 24;
    const a0 = timeSec * 0.35 + i * 2.1;
    ctx.beginPath();
    ctx.ellipse(deep.x, deep.y, r, r * 0.28, 0, a0, a0 + 2.4);
    ctx.stroke();
  }

  // Soft marker under the spot you are aiming at.
  const active = FISHING_SPOTS.find((s) => s.id === activeSpotId);
  if (active) {
    const pulse = 1 + Math.sin(timeSec * 3) * 0.06;
    ctx.strokeStyle = "rgba(255,236,170,0.85)";
    ctx.lineWidth = 2.4;
    ctx.setLineDash([9, 7]);
    ctx.beginPath();
    ctx.ellipse(active.x, active.y, 96 * pulse, 27 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
}

export function paintDockAndAngler(ctx, timeSec, rodBend, holdingFish) {
  // Dock planks running in from the left bank.
  ctx.fillStyle = "#5d4128";
  ctx.beginPath();
  ctx.moveTo(0, 618);
  ctx.lineTo(392, 566);
  ctx.lineTo(420, 612);
  ctx.lineTo(0, 720);
  ctx.fill();
  ctx.strokeStyle = "rgba(30,18,8,0.55)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 8; i++) {
    const t = i / 7;
    ctx.beginPath();
    ctx.moveTo(t * 392, 618 - t * 52);
    ctx.lineTo(t * 420, 720 - t * 108);
    ctx.stroke();
  }
  ctx.fillStyle = "#4a331e";
  for (const [px, py] of [[70, 640], [220, 612], [368, 584]]) {
    ctx.fillRect(px, py, 14, 92);
    ctx.fillStyle = "#6b4c2c";
    ctx.fillRect(px - 2, py - 6, 18, 10);
    ctx.fillStyle = "#4a331e";
  }
  // Tackle box and a bucket that fills as the day goes well.
  ctx.fillStyle = "#b03a2e";
  ctx.fillRect(96, 596, 62, 34);
  ctx.fillStyle = "#8c2b21";
  ctx.fillRect(96, 596, 62, 9);
  ctx.fillStyle = "#d9d9d9";
  ctx.fillRect(118, 588, 18, 9);
  ctx.fillStyle = "#7d8a94";
  ctx.beginPath();
  ctx.moveTo(196, 600);
  ctx.lineTo(238, 600);
  ctx.lineTo(232, 640);
  ctx.lineTo(202, 640);
  ctx.fill();
  ctx.fillStyle = "rgba(160,210,235,0.8)";
  ctx.beginPath();
  ctx.ellipse(217, 602, 20, 5, 0, 0, Math.PI * 2);
  ctx.fill();

  // The angler: hat, jacket, boots, leaning into the rod's bend.
  const hipX = 318, hipY = 500, lean = rodBend * 14;
  const shoulderX = hipX + 10 + lean, shoulderY = 428;
  ctx.strokeStyle = "#2e3d33";
  ctx.lineWidth = 15;
  ctx.lineCap = "round";
  ctx.beginPath(); ctx.moveTo(hipX, hipY); ctx.lineTo(hipX - 16, 566); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(hipX + 8, hipY); ctx.lineTo(hipX + 34, 564); ctx.stroke();
  ctx.fillStyle = "#23301f";
  ctx.fillRect(hipX - 30, 560, 30, 11);
  ctx.fillRect(hipX + 26, 558, 30, 11);
  // Jacket torso.
  ctx.strokeStyle = "#c96f2e";
  ctx.lineWidth = 30;
  ctx.beginPath(); ctx.moveTo(hipX, hipY + 4); ctx.lineTo(shoulderX, shoulderY); ctx.stroke();
  ctx.strokeStyle = "#a85a24";
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(hipX - 4, hipY - 16); ctx.lineTo(shoulderX + 2, shoulderY + 16); ctx.stroke();
  // Head and wide-brim hat.
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath();
  ctx.arc(shoulderX + 4, shoulderY - 26, 17, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#7a5a2e";
  ctx.beginPath();
  ctx.ellipse(shoulderX + 4, shoulderY - 36, 30, 7, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(shoulderX + 2, shoulderY - 44, 17, 11, 0, Math.PI, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#3a2c18";
  ctx.fillRect(shoulderX - 15, shoulderY - 42, 34, 5);

  // Arms: one on the grip, one working the reel (or holding the catch up).
  const gripX = shoulderX + 44, gripY = shoulderY + 34;
  ctx.strokeStyle = "#c96f2e";
  ctx.lineWidth = 13;
  ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY + 8); ctx.lineTo(gripX, gripY); ctx.stroke();
  if (holdingFish) {
    ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY + 8); ctx.lineTo(shoulderX + 66, shoulderY - 34); ctx.stroke();
    ctx.fillStyle = "#e8b48c";
    ctx.beginPath(); ctx.arc(shoulderX + 68, shoulderY - 36, 8, 0, Math.PI * 2); ctx.fill();
  } else {
    const crank = Math.sin(timeSec * 9) * (rodBend > 0.05 ? 7 : 0);
    ctx.beginPath(); ctx.moveTo(shoulderX, shoulderY + 8); ctx.lineTo(gripX - 12, gripY + 24 + crank); ctx.stroke();
    ctx.fillStyle = "#e8b48c";
    ctx.beginPath(); ctx.arc(gripX - 12, gripY + 26 + crank, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = "#e8b48c";
  ctx.beginPath(); ctx.arc(gripX, gripY, 8, 0, Math.PI * 2); ctx.fill();

  // The rod: a quadratic that bows toward the fish as tension climbs.
  const tipX = gripX + 196 - rodBend * 58;
  const tipY = gripY - 148 + rodBend * 96;
  const midX = gripX + 118 - rodBend * 10;
  const midY = gripY - 96 + rodBend * 26;
  ctx.strokeStyle = "#3a2a1a";
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(gripX - 26, gripY + 16);
  ctx.quadraticCurveTo(midX, midY, tipX, tipY);
  ctx.stroke();
  ctx.strokeStyle = "rgba(240,240,230,0.5)";
  ctx.lineWidth = 1.6;
  for (let i = 1; i <= 4; i++) {
    const t = i / 5;
    const gx = (1 - t) * (1 - t) * (gripX - 26) + 2 * (1 - t) * t * midX + t * t * tipX;
    const gy = (1 - t) * (1 - t) * (gripY + 16) + 2 * (1 - t) * t * midY + t * t * tipY;
    ctx.beginPath(); ctx.arc(gx, gy, 3.4, 0, Math.PI * 2); ctx.stroke();
  }
  // Reel under the grip.
  ctx.fillStyle = "#22262c";
  ctx.beginPath(); ctx.arc(gripX - 6, gripY + 17, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#9aa4ae";
  ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.arc(gripX - 6, gripY + 17, 6.5, 0, Math.PI * 2); ctx.stroke();

  return { tipX, tipY, gripX, gripY, handX: shoulderX + 68, handY: shoulderY - 36 };
}
