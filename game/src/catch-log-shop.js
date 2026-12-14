// The day's ledger and the tackle shop: every catch is counted and
// priced, and the coins buy gear that genuinely changes the fishing.

import { drawFishSpecies, speciesById } from "./fish-species.js";

export const SHOP_ITEMS = [
  {
    id: "rod", name: "Carbon Rod", icon: "rod", maxLevel: 3,
    prices: [40, 90, 170],
    effect: "casts farther, reels faster",
  },
  {
    id: "line", name: "Silk Line", icon: "line", maxLevel: 3,
    prices: [35, 80, 150],
    effect: "holds far more tension before it snaps",
  },
  {
    id: "lure", name: "Glow Lure", icon: "lure", maxLevel: 3,
    prices: [30, 70, 130],
    effect: "shorter waits, night bites",
  },
  {
    id: "charm", name: "Lucky Charm", icon: "charm", maxLevel: 1,
    prices: [120],
    effect: "triples the odds of the golden koi",
  },
];

export function makeDayLedger() {
  return { catches: [], coins: 0, earnedToday: 0, casts: 0, snapped: 0, escaped: 0 };
}

export function recordCatch(ledger, species, kg, coins, hourLabel) {
  const entry = { speciesId: species.id, name: species.name, kg, coins, at: hourLabel };
  ledger.catches.push(entry);
  ledger.coins += coins;
  ledger.earnedToday += coins;
  return entry;
}

export function bestCatchOfDay(ledger) {
  if (!ledger.catches.length) return null;
  return ledger.catches.reduce((a, b) => (b.coins > a.coins ? b : a));
}

export function tryBuyShopItem(state, itemId) {
  const item = SHOP_ITEMS.find((i) => i.id === itemId);
  if (!item) return { ok: false, reason: "no such item" };
  const level = state.gear[itemId] || 0;
  if (level >= item.maxLevel) return { ok: false, reason: "already the best" };
  const price = item.prices[level];
  if (state.ledger.coins < price) return { ok: false, reason: "not enough coins" };
  state.ledger.coins -= price;
  state.gear[itemId] = level + 1;
  return { ok: true, item, level: level + 1, price };
}

function panelCard(ctx, x, y, w, h) {
  ctx.fillStyle = "rgba(16,22,34,0.92)";
  ctx.strokeStyle = "rgba(255,222,150,0.55)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 18);
  ctx.fill();
  ctx.stroke();
}

function drawShopIcon(ctx, icon, x, y) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = "#ffd94d";
  ctx.fillStyle = "#ffd94d";
  ctx.lineWidth = 3;
  ctx.lineCap = "round";
  if (icon === "rod") {
    ctx.beginPath(); ctx.moveTo(-16, 14); ctx.quadraticCurveTo(2, -6, 18, -16); ctx.stroke();
    ctx.beginPath(); ctx.arc(-8, 8, 5, 0, Math.PI * 2); ctx.stroke();
  } else if (icon === "line") {
    ctx.beginPath(); ctx.arc(0, 0, 13, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(0, 0, 7, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(9, 9); ctx.quadraticCurveTo(18, 16, 14, 20); ctx.stroke();
  } else if (icon === "lure") {
    ctx.beginPath(); ctx.ellipse(0, 0, 16, 7, -0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#20304a";
    ctx.beginPath(); ctx.arc(9, -3, 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#ffd94d";
    ctx.beginPath(); ctx.moveTo(-6, 6); ctx.lineTo(-6, 14); ctx.stroke();
  } else {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2 - Math.PI / 2;
      const r = i % 2 ? 7 : 16;
      const px = Math.cos(a) * r, py = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// One panel, two halves: the catch log on the left (what the day was
// worth), the shop on the right (what to spend it on). Returns the
// clickable buy-button rectangles for mouse players.
export function drawLogAndShopPanel(ctx, state) {
  const { ledger, gear } = state;
  panelCard(ctx, 120, 74, 1040, 552);
  ctx.textAlign = "left";
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 34px Georgia, serif";
  ctx.fillText("Catch Log", 164, 128);
  ctx.fillText("Tackle Shop", 688, 128);
  ctx.font = "19px Georgia, serif";
  ctx.fillStyle = "#bcd2e8";
  ctx.fillText(`${ledger.catches.length} fish caught  ·  day's earnings ${ledger.earnedToday} coins`, 164, 158);
  ctx.fillText(`you hold ${ledger.coins} coins`, 688, 158);
  ctx.strokeStyle = "rgba(255,222,150,0.35)";
  ctx.beginPath(); ctx.moveTo(648, 100); ctx.lineTo(648, 596); ctx.stroke();

  const rows = ledger.catches.slice(-9);
  if (!rows.length) {
    ctx.fillStyle = "#8fa6bd";
    ctx.font = "italic 20px Georgia, serif";
    ctx.fillText("Nothing yet. The lake is waiting.", 164, 210);
  }
  rows.forEach((entry, i) => {
    const y = 196 + i * 46;
    const species = speciesById(entry.speciesId);
    drawFishSpecies(ctx, species, 206, y - 6, 62, {});
    ctx.fillStyle = "#f2f5f9";
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillText(entry.name, 252, y);
    ctx.font = "18px Georgia, serif";
    ctx.fillStyle = "#bcd2e8";
    ctx.fillText(`${entry.kg.toFixed(2)} kg · ${entry.at}`, 252, y + 22);
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffd94d";
    ctx.font = "bold 21px Georgia, serif";
    ctx.fillText(`+${entry.coins}`, 612, y + 6);
    ctx.textAlign = "left";
  });
  const best = bestCatchOfDay(ledger);
  if (best) {
    ctx.fillStyle = "#ffe9b0";
    ctx.font = "italic 19px Georgia, serif";
    ctx.fillText(`Best of the day: ${best.name}, ${best.kg.toFixed(2)} kg (${best.coins} coins)`, 164, 606);
  }

  const buttons = [];
  SHOP_ITEMS.forEach((item, i) => {
    const y = 186 + i * 104;
    const level = gear[item.id] || 0;
    const maxed = level >= item.maxLevel;
    const price = maxed ? null : item.prices[level];
    const afford = !maxed && ledger.coins >= price;
    ctx.fillStyle = "rgba(255,255,255,0.06)";
    ctx.beginPath();
    ctx.roundRect(684, y - 34, 440, 88, 12);
    ctx.fill();
    drawShopIcon(ctx, item.icon, 722, y + 8);
    ctx.fillStyle = "#f2f5f9";
    ctx.font = "bold 22px Georgia, serif";
    ctx.fillText(item.name, 756, y - 2);
    ctx.font = "16.5px Georgia, serif";
    ctx.fillStyle = "#bcd2e8";
    ctx.fillText(item.effect, 756, y + 22);
    // Level pips.
    for (let p = 0; p < item.maxLevel; p++) {
      ctx.fillStyle = p < level ? "#ffd94d" : "rgba(255,255,255,0.25)";
      ctx.beginPath();
      ctx.arc(762 + p * 20, y + 40, 6, 0, Math.PI * 2);
      ctx.fill();
    }
    const bx = 1006, by = y - 18, bw = 100, bh = 52;
    ctx.fillStyle = maxed ? "rgba(120,140,160,0.5)" : afford ? "#2e9e5b" : "rgba(120,90,60,0.65)";
    ctx.beginPath();
    ctx.roundRect(bx, by, bw, bh, 10);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 19px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillText(maxed ? "MAX" : `${price} coins`, bx + bw / 2, by + 24);
    ctx.font = "15px Georgia, serif";
    ctx.fillText(maxed ? "" : `buy · key ${i + 1}`, bx + bw / 2, by + 43);
    ctx.textAlign = "left";
    buttons.push({ itemId: item.id, x: bx, y: by, w: bw, h: bh });
  });

  ctx.fillStyle = "#8fa6bd";
  ctx.font = "18px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("Press L or Esc to return to the lake", 640, 656);
  ctx.textAlign = "left";
  return buttons;
}

export function drawDayEndSummary(ctx, state) {
  const { ledger } = state;
  panelCard(ctx, 330, 120, 620, 430);
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe9b0";
  ctx.font = "bold 40px Georgia, serif";
  ctx.fillText("Last Light — Day's End", 640, 190);
  ctx.font = "22px Georgia, serif";
  ctx.fillStyle = "#e8f0f8";
  const best = bestCatchOfDay(ledger);
  const lines = [
    `${ledger.catches.length} fish caught in ${ledger.casts} casts`,
    `Day's earnings: ${ledger.earnedToday} coins`,
    best ? `Best catch: ${best.name}, ${best.kg.toFixed(2)} kg` : "The lake kept its secrets today.",
    ledger.snapped ? `${ledger.snapped} line${ledger.snapped > 1 ? "s" : ""} snapped` : "No line snapped. Steady hands.",
    ledger.escaped ? `${ledger.escaped} fish shook the hook` : "Nothing escaped the hook.",
  ];
  lines.forEach((line, i) => ctx.fillText(line, 640, 252 + i * 42));
  ctx.fillStyle = "#ffd94d";
  ctx.font = "bold 24px Georgia, serif";
  ctx.fillText("Press R to fish another day", 640, 500);
  ctx.textAlign = "left";
}
