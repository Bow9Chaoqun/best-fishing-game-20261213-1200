// The interface that stays out of the water: a slim top bar with the
// clock, the counted catch and the day's earnings; prompts low on
// the dock side; the tension meter where your eyes already are.

import { FISHING_SPOTS } from "./lake-scene.js";

export function formatClock(hour) {
  const h = Math.floor(hour);
  const m = Math.floor((hour - h) * 60);
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function pill(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(13,20,34,0.72)";
  ctx.strokeStyle = "rgba(255,222,150,0.4)";
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, h / 2);
  ctx.fill();
  ctx.stroke();
}

export function drawTopHud(ctx, state) {
  const { ledger, hour, phaseName } = state;
  pill(ctx, 22, 18, 252, 52);
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 27px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText(`${formatClock(hour)}`, 44, 54);
  ctx.font = "19px Georgia, serif";
  ctx.fillStyle = "#bcd2e8";
  ctx.fillText(phaseName, 138, 54);

  pill(ctx, 452, 18, 376, 52);
  ctx.fillStyle = "#f2f5f9";
  ctx.font = "bold 24px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText(`🎣 ${ledger.catches.length} caught`, 548, 54);
  ctx.fillStyle = "#ffd94d";
  ctx.fillText(`🪙 ${ledger.earnedToday} today`, 724, 54);
  ctx.textAlign = "left";

  pill(ctx, 1010, 18, 248, 52);
  ctx.fillStyle = "#bcd2e8";
  ctx.font = "19px Georgia, serif";
  ctx.fillText("L log & shop", 1036, 54);
}

export function drawSpotChooser(ctx, activeSpotId, state) {
  // Three labelled tabs above the water line, one per spot.
  FISHING_SPOTS.forEach((spot, i) => {
    const x = spot.x - 86, y = 336, w = 172, h = 40;
    const active = spot.id === activeSpotId;
    ctx.fillStyle = active ? "rgba(255,217,77,0.92)" : "rgba(13,20,34,0.66)";
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, 20);
    ctx.fill();
    ctx.fillStyle = active ? "#3a2c10" : "#e8f0f8";
    ctx.font = "bold 18px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(`${i + 1} · ${spot.name}`, spot.x, y + 26);
    ctx.textAlign = "left";
  });
  if (state.mode === "aim") {
    const spot = FISHING_SPOTS.find((s) => s.id === activeSpotId);
    ctx.fillStyle = "rgba(13,20,34,0.66)";
    ctx.beginPath();
    ctx.roundRect(spot.x - 150, 384, 300, 34, 17);
    ctx.fill();
    ctx.fillStyle = "#ffe9b0";
    ctx.font = "italic 17px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(spot.hint, spot.x, 407);
    ctx.textAlign = "left";
  }
}

export function drawPromptBanner(ctx, text, subtext, urgent) {
  const w = Math.max(420, text.length * 17 + 70);
  const x = 640 - w / 2, y = 632;
  ctx.fillStyle = urgent ? "rgba(146,32,22,0.92)" : "rgba(13,20,34,0.78)";
  ctx.strokeStyle = urgent ? "#ffb0a0" : "rgba(255,222,150,0.5)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, subtext ? 66 : 50, 16);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 26px Georgia, serif";
  ctx.fillText(text, 640, y + 34);
  if (subtext) {
    ctx.font = "17px Georgia, serif";
    ctx.fillStyle = "#d8e6f2";
    ctx.fillText(subtext, 640, y + 57);
  }
  ctx.textAlign = "left";
}

export function drawPowerMeter(ctx, power, sweetSpot) {
  const x = 1064, y = 250, w = 34, h = 330;
  ctx.fillStyle = "rgba(13,20,34,0.72)";
  ctx.beginPath();
  ctx.roundRect(x - 12, y - 44, w + 24, h + 76, 16);
  ctx.fill();
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 17px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("POWER", x + w / 2, y - 16);
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 8);
  ctx.fill();
  // The sweet band for the chosen spot.
  ctx.fillStyle = "rgba(84,214,120,0.55)";
  const sy = y + h * (1 - sweetSpot[1]);
  ctx.fillRect(x, sy, w, h * (sweetSpot[1] - sweetSpot[0]));
  const fillH = h * Math.min(1, power);
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, "#57c785");
  grad.addColorStop(0.65, "#ffd94d");
  grad.addColorStop(1, "#e5482e");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y + h - fillH, w, fillH, 8);
  ctx.fill();
  ctx.fillStyle = "#bcd2e8";
  ctx.font = "15px Georgia, serif";
  ctx.fillText("hold &", x + w / 2, y + h + 24);
  ctx.fillText("release", x + w / 2, y + h + 43);
  ctx.textAlign = "left";
}

// Tension: a horizontal strain gauge with the snap zone in red and
// a slack warning when the fish is about to shake free.
export function drawTensionMeter(ctx, fight, limit) {
  const x = 390, y = 150, w = 500, h = 30;
  ctx.fillStyle = "rgba(13,20,34,0.78)";
  ctx.beginPath();
  ctx.roundRect(x - 18, y - 40, w + 36, h + 92, 16);
  ctx.fill();
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 19px Georgia, serif";
  ctx.textAlign = "left";
  ctx.fillText("LINE TENSION", x, y - 12);
  ctx.textAlign = "right";
  ctx.fillStyle = fight.surging > 0 ? "#ff8a75" : fight.surgeWarn > 0 ? "#ffd94d" : "#bcd2e8";
  ctx.fillText(
    fight.surging > 0 ? "IT RUNS — EASE OFF!" : fight.surgeWarn > 0 ? "it turns… surge coming" : "hold to reel",
    x + w, y - 12,
  );
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(255,255,255,0.14)";
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 9);
  ctx.fill();
  // Safe band, danger band, snap line.
  const limitX = x + w * Math.min(1, limit / 112);
  ctx.fillStyle = "rgba(229,72,46,0.5)";
  ctx.fillRect(limitX, y, x + w - limitX, h);
  ctx.fillStyle = "rgba(84,214,120,0.35)";
  ctx.fillRect(x + w * 0.12, y, w * 0.55, h);
  const strain = Math.min(1, fight.tension / 112);
  const grad = ctx.createLinearGradient(x, 0, x + w, 0);
  grad.addColorStop(0, "#57c785");
  grad.addColorStop(0.62, "#ffd94d");
  grad.addColorStop(1, "#e5482e");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(x, y, Math.max(10, w * strain), h, 9);
  ctx.fill();
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(limitX - 2, y - 5, 4, h + 10);
  ctx.font = "bold 15px Georgia, serif";
  ctx.fillText("SNAP", limitX - 20, y + h + 22);
  // Distance-to-dock as a slim progress line under the gauge.
  ctx.fillStyle = "rgba(255,255,255,0.16)";
  ctx.fillRect(x, y + h + 28, w, 7);
  ctx.fillStyle = "#8fd0f0";
  ctx.fillRect(x, y + h + 28, w * (1 - fight.distance / 100), 7);
  ctx.fillStyle = "#bcd2e8";
  ctx.font = "15px Georgia, serif";
  ctx.fillText("fish → dock", x, y + h + 52);
  if (fight.slackTime > 0.7) {
    ctx.fillStyle = "#ffb0a0";
    ctx.font = "bold 17px Georgia, serif";
    ctx.textAlign = "right";
    ctx.fillText("too slack — it will shake free!", x + w, y + h + 52);
    ctx.textAlign = "left";
  }
}

export function drawBiteExclamation(ctx, x, y, timeSec) {
  const bounce = Math.abs(Math.sin(timeSec * 10)) * 10;
  ctx.save();
  ctx.translate(x, y - 64 - bounce);
  ctx.fillStyle = "#e5482e";
  ctx.strokeStyle = "#ffffff";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(0, 0, 27, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#ffffff";
  ctx.font = "bold 40px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("!", 0, 15);
  ctx.restore();
  ctx.textAlign = "left";
}

export function drawTitleCard(ctx, timeSec) {
  ctx.fillStyle = "rgba(10,14,26,0.45)";
  ctx.fillRect(0, 0, 1280, 720);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 84px Georgia, serif";
  ctx.fillText("Last Light Lake", 640, 250);
  ctx.font = "italic 27px Georgia, serif";
  ctx.fillStyle = "#e8f0f8";
  ctx.fillText("One day on the dock. Three spots, six kinds of light,", 640, 302);
  ctx.fillText("and whatever the water decides to give you.", 640, 340);
  ctx.font = "21px Georgia, serif";
  ctx.fillStyle = "#bcd2e8";
  const lines = [
    "1 / 2 / 3 — choose a spot: reed edge, lily pads, deep hole",
    "Hold SPACE or mouse to charge the cast, release to throw",
    "Wait for the real bite — ignore the nibbles — then strike!",
    "Hold to reel, ease off when it surges: read the tension",
    "L — catch log & tackle shop · dawn and dusk fish best",
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 404 + i * 34));
  const pulse = 0.75 + Math.sin(timeSec * 3.4) * 0.25;
  ctx.globalAlpha = pulse;
  ctx.fillStyle = "#ffd94d";
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText("Press SPACE to start the day", 640, 626);
  ctx.globalAlpha = 1;
  ctx.textAlign = "left";
}
