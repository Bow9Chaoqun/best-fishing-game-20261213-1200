// Last Light Lake — one day of fishing from a wooden dock.
// Choose a spot, charge the cast, read the bobber, fight the fish
// on tension, count the catch, spend the day's earnings on gear,
// and watch the light change what the lake is willing to give.

import {
  FISHING_SPOTS, paintSkyAndHills, paintWater, paintFishingSpots,
  paintDockAndAngler, phaseForHour,
} from "./lake-scene.js";
import {
  drawFishSpecies, rollFishWeightKg, fishValueCoins, speciesById,
} from "./fish-species.js";
import {
  landingPointForCast, spotForLanding, makeCastFlight, castFlightPosition,
  scheduleBite, rollHookedFish, drawBobberAndLure, drawAimGuide,
} from "./cast-and-reel.js";
import {
  startFight, updateFight, fightFishPosition, spawnFightSplash,
  updateAndDrawSplashes, drawTautLine, drawSlackLine, tensionLimitForGear,
} from "./tension-fight.js";
import {
  makeDayLedger, recordCatch, tryBuyShopItem,
  drawLogAndShopPanel, drawDayEndSummary,
} from "./catch-log-shop.js";
import {
  drawTopHud, drawSpotChooser, drawPromptBanner, drawPowerMeter,
  drawTensionMeter, drawBiteExclamation, drawTitleCard, formatClock,
} from "./hud.js";
import { ensureAudio, lakeSounds, startLakeAmbience } from "./sound-synth.js";

const canvas = document.getElementById("lake");
const ctx = canvas.getContext("2d");

// A small seeded generator so screenshot scenes are reproducible;
// ordinary play reseeds from the clock.
let rngState = (Date.now() % 2147483647) || 12345;
function rng() {
  rngState = (rngState * 48271) % 2147483647;
  return (rngState - 1) / 2147483646;
}
function seedRng(seed) { rngState = seed % 2147483647 || 1; }

const SWEET_POWER = { reeds: [0.05, 0.22], lilies: [0.38, 0.56], deep: [0.74, 0.96] };
const DAY_START_HOUR = 6.2;
const DAY_END_HOUR = 20.4;

const state = {
  mode: "title",           // title|aim|casting|waiting|bite|fight|landed|message|log|dayend
  returnMode: "aim",
  hour: DAY_START_HOUR,
  timeSec: 0,
  spotId: "lilies",
  aimX: 0.5,
  power: 0,
  charging: false,
  chargeDir: 1,
  flight: null,
  bobber: null,
  bitePlan: null,
  biteWindow: 0,
  nibbleFlash: 0,
  fight: null,
  landed: null,
  message: null,
  ledger: makeDayLedger(),
  gear: { rod: 0, line: 0, lure: 0, charm: 0 },
  ripples: [],
  shopButtons: [],
  reelClickTimer: 0,
  strainTimer: 0,
  splashTimer: 0,
  keys: new Set(),
  mouseDown: false,
  frozen: false,           // screenshot scenes hold still
};

function phase() { return phaseForHour(state.hour); }
function addRipple(x, y, scale = 1) {
  state.ripples.push({ x, y, scale, born: state.timeSec });
  if (state.ripples.length > 24) state.ripples.shift();
}

function startNewDay() {
  state.hour = DAY_START_HOUR;
  state.ledger = makeDayLedger();
  state.gear = { rod: 0, line: 0, lure: 0, charm: 0 };
  state.mode = "aim";
  state.power = 0;
  state.fight = null;
  state.bobber = null;
  state.landed = null;
}

function beginCharge() {
  if (state.mode !== "aim" || state.charging) return;
  state.charging = true;
  state.power = 0;
  state.chargeDir = 1;
}

function releaseCast(rodTip) {
  if (!state.charging) return;
  state.charging = false;
  const land = landingPointForCast(state.aimX, Math.max(state.power, 0.05), state.gear.rod);
  state.flight = makeCastFlight(rodTip.x, rodTip.y, land.x, land.y);
  state.mode = "casting";
  state.ledger.casts += 1;
  state.hour = Math.min(DAY_END_HOUR, state.hour + 0.42);
  lakeSounds.castWhoosh();
}

function lureLands() {
  const { toX, toY } = state.flight;
  state.bobber = { x: toX, y: toY };
  state.flight = null;
  addRipple(toX, toY, 1.15);
  lakeSounds.lureSplash();
  const spot = spotForLanding(toX, toY);
  state.landedSpotId = spot.id;
  state.bitePlan = scheduleBite(phase().id, state.gear.lure, rng);
  state.mode = "waiting";
}

function strikeTheBite() {
  const species = rollHookedFish(state.landedSpotId, phase().id, rng, state.gear.charm > 0);
  const kg = rollFishWeightKg(species, rng);
  state.fight = startFight(species, kg, state.bobber.x, state.bobber.y, rng);
  state.mode = "fight";
  state.splashTimer = 0;
  addRipple(state.bobber.x, state.bobber.y, 1.6);
  spawnFightSplash(state.fight, state.bobber.x, state.bobber.y, rng, true);
  lakeSounds.hookSet();
  lakeSounds.fishSplash();
}

function showMessage(title, sub) {
  state.message = { title, sub, until: state.timeSec + 2.6 };
  state.mode = "message";
  state.fight = null;
  state.bobber = null;
}

function landTheFish() {
  const { species, kg } = state.fight;
  const coins = fishValueCoins(species, kg);
  recordCatch(state.ledger, species, kg, coins, formatClock(state.hour));
  state.landed = { species, kg, coins, at: state.timeSec };
  state.fight = null;
  state.bobber = null;
  state.mode = "landed";
  lakeSounds.catchChime(species.id === "koi" || coins >= 90);
  lakeSounds.coinClink();
}

function afterCatchOrMessage() {
  state.landed = null;
  state.message = null;
  state.power = 0;
  if (state.hour >= DAY_END_HOUR) {
    state.mode = "dayend";
    lakeSounds.dayEnd();
  } else {
    state.mode = "aim";
  }
}

function pressAction(rodTip) {
  ensureAudio();
  startLakeAmbience();
  if (state.mode === "title") { startNewDay(); return; }
  if (state.mode === "dayend") { startNewDay(); return; }
  if (state.mode === "aim") { beginCharge(); return; }
  if (state.mode === "bite") { strikeTheBite(); return; }
  if (state.mode === "waiting") {
    // Striking at a nibble (or at nothing) spooks the fish.
    showMessage("Too soon — spooked!", "That was only a nibble. Wait for the bobber to plunge.");
    lakeSounds.nibbleTick();
    return;
  }
  if (state.mode === "landed" || state.mode === "message") afterCatchOrMessage();
}

function releaseAction(rodTip) {
  if (state.mode === "aim" && state.charging) releaseCast(rodTip);
}

let lastRod = { tipX: 570, tipY: 300 };
function rodTipNow() { return { x: lastRod.tipX, y: lastRod.tipY }; }

window.addEventListener("keydown", (event) => {
  if (event.repeat) return;
  const key = event.key.toLowerCase();
  state.keys.add(key);
  if ([" ", "arrowup", "arrowdown", "arrowleft", "arrowright"].includes(key)) event.preventDefault();
  ensureAudio();
  if (key === "l" || key === "b") {
    if (state.mode === "log") state.mode = state.returnMode;
    else if (!["title", "dayend"].includes(state.mode)) {
      state.returnMode = state.mode === "bite" ? "waiting" : state.mode;
      state.mode = "log";
      lakeSounds.uiClick();
    }
    return;
  }
  if (key === "escape" && state.mode === "log") { state.mode = state.returnMode; return; }
  if (state.mode === "log" && ["1", "2", "3", "4"].includes(key)) {
    const ids = ["rod", "line", "lure", "charm"];
    const result = tryBuyShopItem(state, ids[Number(key) - 1]);
    if (result.ok) lakeSounds.coinClink(); else lakeSounds.nibbleTick();
    return;
  }
  if (["1", "2", "3"].includes(key) && state.mode === "aim") {
    state.spotId = FISHING_SPOTS[Number(key) - 1].id;
    state.aimX = FISHING_SPOTS[Number(key) - 1].x / 1280;
    lakeSounds.uiClick();
    return;
  }
  if (key === "arrowleft") state.aimX = Math.max(0.36, state.aimX - 0.045);
  if (key === "arrowright") state.aimX = Math.min(0.94, state.aimX + 0.045);
  if (key === "r" && state.mode === "dayend") { startNewDay(); return; }
  if (key === " " || key === "enter") pressAction(rodTipNow());
});
window.addEventListener("keyup", (event) => {
  const key = event.key.toLowerCase();
  state.keys.delete(key);
  if (key === " ") releaseAction(rodTipNow());
});

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) / rect.width * 1280,
    y: (event.clientY - rect.top) / rect.height * 720,
  };
}
canvas.addEventListener("mousemove", (event) => {
  const p = canvasPoint(event);
  if (state.mode === "aim") state.aimX = Math.min(0.94, Math.max(0.36, p.x / 1280));
});
canvas.addEventListener("mousedown", (event) => {
  ensureAudio();
  const p = canvasPoint(event);
  if (state.mode === "log") {
    const button = state.shopButtons.find(
      (b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h,
    );
    if (button) {
      const result = tryBuyShopItem(state, button.itemId);
      if (result.ok) lakeSounds.coinClink(); else lakeSounds.nibbleTick();
    }
    return;
  }
  state.mouseDown = true;
  pressAction(rodTipNow());
});
window.addEventListener("mouseup", () => {
  if (state.mouseDown) releaseAction(rodTipNow());
  state.mouseDown = false;
});

function reelingNow() {
  return state.keys.has(" ") || state.mouseDown;
}

function update(dt) {
  if (state.frozen) return;
  state.timeSec += dt;
  state.ripples = state.ripples.filter((r) => state.timeSec - r.born < 1.7);

  if (state.mode === "aim" && state.charging) {
    state.power += state.chargeDir * dt * 0.85;
    if (state.power >= 1) { state.power = 1; state.chargeDir = -1; }
    if (state.power <= 0 && state.chargeDir < 0) { state.power = 0; state.chargeDir = 1; }
  }

  if (state.mode === "casting" && state.flight) {
    state.flight.t += dt;
    if (castFlightPosition(state.flight).done) lureLands();
  }

  if (state.mode === "waiting" && state.bitePlan) {
    state.hour = Math.min(DAY_END_HOUR, state.hour + dt * 0.006);
    const plan = state.bitePlan;
    plan.waited += dt;
    if (plan.nibbleIndex < plan.nibbles.length && plan.waited >= plan.nibbles[plan.nibbleIndex]) {
      plan.nibbleIndex += 1;
      state.nibbleFlash = state.timeSec + 0.45;
      addRipple(state.bobber.x, state.bobber.y, 0.55);
      lakeSounds.nibbleTick();
    }
    if (plan.waited >= plan.biteAt) {
      state.mode = "bite";
      state.biteWindow = 1.15;
      addRipple(state.bobber.x, state.bobber.y, 1.5);
      lakeSounds.biteAlarm();
    }
  }

  if (state.mode === "bite") {
    state.biteWindow -= dt;
    if (state.biteWindow <= 0) {
      showMessage("It got away…", "The bobber came back up. Strike the moment it plunges.");
    }
  }

  if (state.mode === "fight" && state.fight) {
    const fight = state.fight;
    const wasSurging = fight.surging > 0;
    updateFight(fight, dt, reelingNow(), state.gear, rng);
    if (fight.surging > 0 && !wasSurging) {
      lakeSounds.fishSplash();
      spawnFightSplash(fight, fight.x, fight.y, rng, true);
      addRipple(fight.x, fight.y, 1.5);
    }
    state.splashTimer -= dt;
    if (state.splashTimer <= 0) {
      state.splashTimer = 0.34;
      spawnFightSplash(fight, fight.x, fight.y, rng, false);
      addRipple(fight.x, fight.y, 0.8);
    }
    if (reelingNow()) {
      state.reelClickTimer -= dt;
      if (state.reelClickTimer <= 0) { state.reelClickTimer = 0.09; lakeSounds.reelClick(); }
    }
    const limit = tensionLimitForGear(state.gear.line, state.gear.rod);
    if (fight.tension > limit * 0.82) {
      state.strainTimer -= dt;
      if (state.strainTimer <= 0) { state.strainTimer = 0.5; lakeSounds.lineStrain(); }
    }
    if (fight.outcome === "landed") landTheFish();
    else if (fight.outcome === "snapped") {
      state.ledger.snapped += 1;
      lakeSounds.lineSnap();
      showMessage("The line snapped!", `${fight.species.name} was too much for it. Ease off during surges — or buy silk line.`);
    } else if (fight.outcome === "escaped") {
      state.ledger.escaped += 1;
      showMessage("It shook the hook…", "Too much slack lets a fish throw the lure. Keep gentle tension.");
    }
  }

  if (state.mode === "message" && state.message && state.timeSec > state.message.until) {
    afterCatchOrMessage();
  }
}

function drawLandedCard() {
  const { species, kg, coins } = state.landed;
  const x = 700, y = 128, w = 470, h = 196;
  ctx.fillStyle = "rgba(16,22,34,0.92)";
  ctx.strokeStyle = species.id === "koi" ? "#ffd94d" : "rgba(255,222,150,0.6)";
  ctx.lineWidth = species.id === "koi" ? 3.4 : 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
  ctx.textAlign = "left";
  ctx.fillStyle = "#8fd0f0";
  ctx.font = "bold 19px Georgia, serif";
  ctx.fillText(species.id === "koi" ? "★ THE GOLDEN KOI ★" : "CAUGHT!", x + 28, y + 40);
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 37px Georgia, serif";
  ctx.fillText(species.name, x + 28, y + 84);
  ctx.font = "italic 18px Georgia, serif";
  ctx.fillStyle = "#bcd2e8";
  ctx.fillText(species.latin, x + 28, y + 112);
  ctx.font = "22px Georgia, serif";
  ctx.fillStyle = "#f2f5f9";
  ctx.fillText(`${kg.toFixed(2)} kg`, x + 28, y + 152);
  ctx.fillStyle = "#ffd94d";
  ctx.font = "bold 26px Georgia, serif";
  ctx.fillText(`+${coins} coins`, x + 168, y + 152);
  ctx.font = "italic 17px Georgia, serif";
  ctx.fillStyle = "#bcd2e8";
  ctx.fillText(species.blurb, x + 28, y + 182);
  drawFishSpecies(ctx, species, x + w - 94, y + 122, 142, { thrash: state.timeSec * 6 });
}

function draw() {
  const hour = state.hour;
  paintSkyAndHills(ctx, hour, state.timeSec);
  paintWater(ctx, hour, state.timeSec, state.ripples);
  paintFishingSpots(ctx, state.timeSec, state.mode === "aim" ? state.spotId : null);

  const fight = state.mode === "fight" ? state.fight : null;
  const rodBend = fight ? Math.min(1, fight.tension / 100)
    : state.mode === "landed" ? 0.34
    : state.charging ? 0.22 + state.power * 0.3
    : 0.08;
  const rod = paintDockAndAngler(ctx, state.timeSec, rodBend, state.mode === "landed");
  lastRod = rod;
  const tip = { x: rod.tipX, y: rod.tipY };

  if (state.mode === "aim") {
    drawAimGuide(ctx, tip.x, tip.y, state.aimX, state.charging ? state.power : 0.3, state.gear.rod, state.timeSec);
    drawPowerMeter(ctx, state.charging ? state.power : 0, SWEET_POWER[state.spotId]);
  }

  if (state.mode === "casting" && state.flight) {
    const pos = castFlightPosition(state.flight);
    drawSlackLine(ctx, tip.x, tip.y, pos.x, pos.y, state.timeSec);
    ctx.fillStyle = "#ffd94d";
    ctx.beginPath();
    ctx.arc(pos.x, pos.y, 6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#d63a2c";
    ctx.beginPath();
    ctx.arc(pos.x, pos.y - 3, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  if ((state.mode === "waiting" || state.mode === "bite") && state.bobber) {
    const nibbling = state.timeSec < state.nibbleFlash;
    const top = drawBobberAndLure(
      ctx, state.bobber.x, state.bobber.y, state.timeSec,
      state.mode === "bite" ? "bite" : nibbling ? "nibble" : "idle",
    );
    drawSlackLine(ctx, tip.x, tip.y, top.x, top.y, state.timeSec);
    // A shadow circles under the bobber as the bite approaches.
    if (state.bitePlan) {
      const near = Math.min(1, state.bitePlan.waited / state.bitePlan.biteAt);
      if (near > 0.45) {
        ctx.fillStyle = `rgba(10,24,38,${0.18 + near * 0.3})`;
        const sx = state.bobber.x + Math.sin(state.timeSec * 1.6) * 44 * (1.2 - near);
        ctx.beginPath();
        ctx.ellipse(sx, state.bobber.y + 16, 52, 11, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (state.mode === "bite") drawBiteExclamation(ctx, state.bobber.x, state.bobber.y, state.timeSec);
  }

  if (fight) {
    const pos = fightFishPosition(fight, 438, 578, state.bobber.x, state.bobber.y, state.timeSec);
    fight.x = pos.x;
    fight.y = pos.y;
    const leap = fight.surging > 0 ? Math.abs(Math.sin(state.timeSec * 5.2)) * 54 : Math.abs(Math.sin(state.timeSec * 3.4)) * 14;
    const len = Math.min(178, 80 + fight.kg * 17);
    // Shadow, then the fish breaking the surface on the line's end.
    ctx.fillStyle = "rgba(8,20,34,0.4)";
    ctx.beginPath();
    ctx.ellipse(pos.x, pos.y + 14, len * 0.52, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    drawFishSpecies(ctx, fight.species, pos.x, pos.y - leap, len, {
      flip: true,
      tilt: Math.sin(state.timeSec * 6.4) * 0.17 - leap * 0.002,
      thrash: state.timeSec * 17,
    });
    drawTautLine(ctx, tip.x, tip.y, pos.x - len * 0.42, pos.y - leap - 4,
      fight.tension, tensionLimitForGear(state.gear.line, state.gear.rod));
    updateAndDrawSplashes(ctx, fight, state.frozen ? 0 : 1 / 60);
    drawTensionMeter(ctx, fight, tensionLimitForGear(state.gear.line, state.gear.rod));
  }

  if (state.mode === "landed" && state.landed) {
    const { species, kg } = state.landed;
    const len = Math.min(196, 100 + kg * 21);
    const sway = Math.sin(state.timeSec * 2.6) * 0.07;
    drawSlackLine(ctx, tip.x, tip.y, rod.handX + 8, rod.handY + 26, state.timeSec);
    drawFishSpecies(ctx, species, rod.handX + len * 0.34, rod.handY + 66, len, {
      tilt: 0.5 + sway, thrash: state.timeSec * 9,
    });
    drawLandedCard();
  }

  drawTopHud(ctx, { ledger: state.ledger, hour, phaseName: phase().name });
  if (state.mode === "aim") drawSpotChooser(ctx, state.spotId, state);

  if (state.mode === "title") drawTitleCard(ctx, state.timeSec);
  if (state.mode === "aim" && !state.charging) {
    drawPromptBanner(ctx, "Hold SPACE or mouse to charge the cast",
      "release in the green band to land on your spot · 1/2/3 change spot");
  }
  if (state.mode === "waiting") {
    drawPromptBanner(ctx, "Watch the bobber…",
      "nibbles are lies — strike only when it plunges with a !");
  }
  if (state.mode === "bite") {
    drawPromptBanner(ctx, "STRIKE! Press SPACE!", "", true);
  }
  if (state.mode === "fight" && fight) {
    drawPromptBanner(ctx,
      fight.surging > 0 ? "It runs — let go!" : "Hold SPACE to reel",
      `${fight.species.name} · ${fight.kg.toFixed(2)} kg · ease off on the surge`);
  }
  if (state.mode === "landed") {
    drawPromptBanner(ctx, `Catch #${state.ledger.catches.length} counted — ${state.ledger.earnedToday} coins today`,
      "SPACE to cast again · L for the log & shop");
  }
  if (state.mode === "message" && state.message) {
    drawPromptBanner(ctx, state.message.title, state.message.sub);
  }
  if (state.mode === "log") {
    state.shopButtons = drawLogAndShopPanel(ctx, state);
  }
  if (state.mode === "dayend") drawDayEndSummary(ctx, state);
}

// Deterministic scenes for the entry screenshots: real renders of
// this same code, arranged at the game's best moments.
function seedScreenshotScene(name) {
  seedRng(20261214);
  state.frozen = true;
  state.timeSec = 12.4;
  const seedLedger = (entries, coins) => {
    state.ledger = makeDayLedger();
    for (const [id, kg, at] of entries) {
      const species = speciesById(id);
      recordCatch(state.ledger, species, kg, fishValueCoins(species, kg), at);
    }
    state.ledger.coins = coins;
    state.ledger.casts = entries.length + 3;
  };

  if (name === "cover" || name === "fight") {
    const dusk = name === "cover";
    state.hour = dusk ? 18.15 : 8.6;
    seedLedger(dusk
      ? [["perch", 0.9, "06:48"], ["bluegill", 0.6, "09:20"], ["carp", 3.4, "13:05"], ["trout", 1.8, "17:40"]]
      : [["perch", 1.1, "06:40"], ["pike", 2.6, "07:55"]], dusk ? 96 : 58);
    state.gear = { rod: 1, line: 1, lure: 1, charm: 0 };
    const species = speciesById(dusk ? "pike" : "carp");
    const kg = dusk ? 4.2 : 5.1;
    state.bobber = { x: dusk ? 792 : 1046, y: dusk ? 500 : 452 };
    state.fight = startFight(species, kg, state.bobber.x, state.bobber.y, rng);
    state.fight.distance = dusk ? 72 : 54;
    state.fight.tension = dusk ? 66 : 84;
    state.fight.surging = dusk ? 0.8 : 0;
    state.fight.surgeWarn = dusk ? 0 : 0.4;
    state.mode = "fight";
    for (let i = 0; i < 5; i++) addRipple(state.bobber.x - i * 60, state.bobber.y + 8, 1.2);
    spawnFightSplash(state.fight, 700, 520, rng, true);
  } else if (name === "catch") {
    state.hour = 17.9;
    seedLedger([["perch", 0.8, "06:44"], ["bluegill", 0.5, "09:12"], ["carp", 2.9, "12:30"], ["pike", 3.1, "16:05"]], 88);
    const species = speciesById("trout");
    const kg = 2.35;
    recordCatch(state.ledger, species, kg, fishValueCoins(species, kg), "17:54");
    state.landed = { species, kg, coins: fishValueCoins(species, kg), at: state.timeSec };
    state.mode = "landed";
  } else if (name === "log") {
    state.hour = 18.4;
    seedLedger([
      ["perch", 0.92, "06:48"], ["bluegill", 0.61, "09:20"], ["carp", 3.42, "13:05"],
      ["pike", 2.87, "16:12"], ["trout", 1.84, "17:40"], ["koi", 1.6, "18:22"],
    ], 214);
    state.gear = { rod: 1, line: 1, lure: 0, charm: 0 };
    state.mode = "log";
    state.returnMode = "aim";
  } else if (name === "cast") {
    state.hour = 6.7;
    seedLedger([["perch", 0.7, "06:31"]], 10);
    state.mode = "aim";
    state.spotId = "lilies";
    state.aimX = 0.62;
    state.charging = true;
    state.power = 0.47;
  }
}

const shotParam = new URLSearchParams(location.search).get("shot")
  || (location.hash.startsWith("#shot=") ? location.hash.slice(6) : null);
if (shotParam) seedScreenshotScene(shotParam);

let lastStamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastStamp) / 1000);
  lastStamp = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A handle for automated play-testing; harmless in normal play.
window.__lakeGame = { state, startNewDay, pressAction, releaseAction };
