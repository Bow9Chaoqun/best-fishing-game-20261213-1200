// The lake's fish: what lives where, what it is worth, and how each
// species is drawn so a perch never looks like a pike.

export const FISH_SPECIES = [
  {
    id: "perch", name: "Sunset Perch", latin: "Perca flavescens",
    body: "#e8a33d", belly: "#f7d774", fin: "#c2452d", stripe: "#7a4a21",
    shape: "deep", minKg: 0.3, maxKg: 1.4, coinsPerKg: 14, fight: 0.55,
    spots: { reeds: 5, lilies: 3, deep: 1 },
    phases: { dawn: 4, morning: 3, noon: 2, afternoon: 3, dusk: 4, night: 1 },
    blurb: "Orange bars, spiny dorsal, always first to the lure.",
  },
  {
    id: "bluegill", name: "Bluegill", latin: "Lepomis macrochirus",
    body: "#4d7fa8", belly: "#cfe3d8", fin: "#33546e", stripe: "#2c4a63",
    shape: "round", minKg: 0.2, maxKg: 0.9, coinsPerKg: 11, fight: 0.4,
    spots: { reeds: 4, lilies: 5, deep: 0 },
    phases: { dawn: 2, morning: 4, noon: 5, afternoon: 4, dusk: 2, night: 0 },
    blurb: "A round little panfish that guards the lily pads.",
  },
  {
    id: "pike", name: "Northern Pike", latin: "Esox lucius",
    body: "#5d7a3a", belly: "#d8dfae", fin: "#42592a", stripe: "#e6e9b8",
    shape: "long", minKg: 1.2, maxKg: 6.5, coinsPerKg: 22, fight: 1.25,
    spots: { reeds: 3, lilies: 2, deep: 2 },
    phases: { dawn: 5, morning: 3, noon: 1, afternoon: 2, dusk: 5, night: 1 },
    blurb: "A green torpedo with a duckbill jaw. Surges hard, twice.",
  },
  {
    id: "carp", name: "Mirror Carp", latin: "Cyprinus carpio",
    body: "#b98a4e", belly: "#ecd9ae", fin: "#8a5f30", stripe: "#8a5f30",
    shape: "deep", minKg: 1.5, maxKg: 8.0, coinsPerKg: 16, fight: 1.0,
    spots: { reeds: 1, lilies: 3, deep: 4 },
    phases: { dawn: 2, morning: 3, noon: 4, afternoon: 4, dusk: 3, night: 2 },
    blurb: "Heavy, patient, and strong in a slow, grinding way.",
  },
  {
    id: "catfish", name: "Channel Catfish", latin: "Ictalurus punctatus",
    body: "#5a6472", belly: "#cfd4d9", fin: "#3d444f", stripe: "#454e59",
    shape: "whiskered", minKg: 1.0, maxKg: 7.5, coinsPerKg: 20, fight: 1.1,
    spots: { reeds: 0, lilies: 1, deep: 5 },
    phases: { dawn: 2, morning: 1, noon: 0, afternoon: 1, dusk: 4, night: 6 },
    blurb: "Whiskers first. It owns the deep hole after dark.",
  },
  {
    id: "trout", name: "Rainbow Trout", latin: "Oncorhynchus mykiss",
    body: "#7fae9e", belly: "#f2e3d5", fin: "#5d8a7a", stripe: "#d96a8a",
    shape: "sleek", minKg: 0.6, maxKg: 3.2, coinsPerKg: 30, fight: 0.95,
    spots: { reeds: 1, lilies: 1, deep: 3 },
    phases: { dawn: 5, morning: 4, noon: 1, afternoon: 2, dusk: 4, night: 0 },
    blurb: "A pink racing stripe and a jump in it. Dawn and dusk only.",
  },
  {
    id: "koi", name: "Golden Koi", latin: "Cyprinus rubrofuscus",
    body: "#f2b01e", belly: "#ffe9a8", fin: "#e07b1f", stripe: "#fff3cf",
    shape: "sleek", minKg: 1.0, maxKg: 4.0, coinsPerKg: 90, fight: 0.8,
    spots: { reeds: 0.15, lilies: 0.5, deep: 0.1 },
    phases: { dawn: 1, morning: 0.4, noon: 0.4, afternoon: 0.4, dusk: 1, night: 0.2 },
    blurb: "The lake's legend. One lucky cast in fifty, among the lilies.",
  },
  {
    id: "boot", name: "Old Boot", latin: "Calceus perditus",
    body: "#6b4a2f", belly: "#8a6544", fin: "#54381f", stripe: "#54381f",
    shape: "boot", minKg: 0.8, maxKg: 1.1, coinsPerKg: 1, fight: 0.25,
    spots: { reeds: 0.6, lilies: 0.4, deep: 0.8 },
    phases: { dawn: 1, morning: 1, noon: 1, afternoon: 1, dusk: 1, night: 1 },
    blurb: "Size nine. Someone had a worse day than you.",
  },
];

export function speciesById(id) {
  return FISH_SPECIES.find((s) => s.id === id) || FISH_SPECIES[0];
}

// Weighted pick: the spot you cast to and the hour on the clock both
// reshape the odds, so where and when you fish is a real decision.
export function pickSpeciesForSpotAndPhase(spotId, phaseId, rng, luckyCharm) {
  let total = 0;
  const weights = FISH_SPECIES.map((s) => {
    let w = (s.spots[spotId] || 0) * (s.phases[phaseId] || 0);
    if (s.id === "koi" && luckyCharm) w *= 3;
    total += w;
    return w;
  });
  let roll = rng() * total;
  for (let i = 0; i < FISH_SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return FISH_SPECIES[i];
  }
  return FISH_SPECIES[0];
}

export function rollFishWeightKg(species, rng) {
  // Skew small: most fish are ordinary, a few are the story of the day.
  const t = Math.pow(rng(), 1.6);
  return +(species.minKg + t * (species.maxKg - species.minKg)).toFixed(2);
}

export function fishValueCoins(species, kg) {
  return Math.max(1, Math.round(kg * species.coinsPerKg));
}

function bodyPath(ctx, len, h, shape) {
  const nose = len / 2, tailBase = -len / 2;
  ctx.beginPath();
  if (shape === "long") {
    ctx.moveTo(nose, 0);
    ctx.quadraticCurveTo(nose * 0.4, -h * 0.42, tailBase, -h * 0.16);
    ctx.lineTo(tailBase, h * 0.16);
    ctx.quadraticCurveTo(nose * 0.4, h * 0.42, nose, 0);
  } else if (shape === "round") {
    ctx.moveTo(nose, 0);
    ctx.quadraticCurveTo(nose * 0.2, -h * 0.62, tailBase, -h * 0.2);
    ctx.lineTo(tailBase, h * 0.2);
    ctx.quadraticCurveTo(nose * 0.2, h * 0.62, nose, 0);
  } else {
    ctx.moveTo(nose, 0);
    ctx.quadraticCurveTo(nose * 0.35, -h * 0.55, tailBase, -h * 0.18);
    ctx.lineTo(tailBase, h * 0.18);
    ctx.quadraticCurveTo(nose * 0.35, h * 0.55, nose, 0);
  }
  ctx.closePath();
}

// Draw one fish centred on (x, y), head pointing +x, `len` nose-to-tail.
// flip mirrors it; thrash bends the tail for the surface fight.
export function drawFishSpecies(ctx, species, x, y, len, opts = {}) {
  const flip = opts.flip ? -1 : 1;
  const thrash = opts.thrash || 0;
  const h = len * (species.shape === "round" ? 0.62 : species.shape === "long" ? 0.26 : 0.42);
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(flip, 1);
  ctx.rotate(opts.tilt || 0);

  if (species.shape === "boot") {
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.moveTo(-len * 0.16, -len * 0.42);
    ctx.lineTo(len * 0.1, -len * 0.42);
    ctx.lineTo(len * 0.12, len * 0.12);
    ctx.quadraticCurveTo(len * 0.52, len * 0.16, len * 0.5, len * 0.34);
    ctx.lineTo(-len * 0.18, len * 0.34);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = species.fin;
    ctx.fillRect(-len * 0.2, len * 0.34, len * 0.72, len * 0.1);
    ctx.restore();
    return;
  }

  // Tail fin, wagging with the thrash.
  const wag = Math.sin(thrash) * len * 0.1;
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.44, 0);
  ctx.quadraticCurveTo(-len * 0.62, -h * 0.55 + wag, -len * 0.66, -h * 0.62 + wag);
  ctx.quadraticCurveTo(-len * 0.56, 0, -len * 0.66, h * 0.62 + wag);
  ctx.quadraticCurveTo(-len * 0.62, h * 0.55 + wag, -len * 0.44, 0);
  ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(-len * 0.18, -h * 0.42);
  ctx.quadraticCurveTo(len * 0.02, -h * (species.id === "perch" ? 0.95 : 0.72), len * 0.22, -h * 0.4);
  ctx.quadraticCurveTo(len * 0.02, -h * 0.3, -len * 0.18, -h * 0.42);
  ctx.fill();

  // Body with a pale belly gradient.
  const grad = ctx.createLinearGradient(0, -h / 2, 0, h / 2);
  grad.addColorStop(0, species.body);
  grad.addColorStop(0.62, species.body);
  grad.addColorStop(1, species.belly);
  bodyPath(ctx, len, h, species.shape);
  ctx.fillStyle = grad;
  ctx.fill();

  // Species markings, clipped to the body.
  ctx.save();
  bodyPath(ctx, len, h, species.shape);
  ctx.clip();
  if (species.id === "perch") {
    ctx.fillStyle = species.stripe;
    for (let i = 0; i < 5; i++) {
      const bx = len * 0.3 - i * len * 0.16;
      ctx.beginPath();
      ctx.moveTo(bx, -h * 0.6);
      ctx.lineTo(bx - len * 0.05, h * 0.6);
      ctx.lineTo(bx - len * 0.11, h * 0.6);
      ctx.lineTo(bx - len * 0.06, -h * 0.6);
      ctx.fill();
    }
  } else if (species.id === "pike") {
    ctx.fillStyle = species.stripe;
    for (let i = 0; i < 26; i++) {
      const px = -len * 0.42 + ((i * 37) % 80) / 80 * len * 0.82;
      const py = -h * 0.3 + ((i * 53) % 60) / 60 * h * 0.6;
      ctx.beginPath();
      ctx.ellipse(px, py, len * 0.035, h * 0.07, 0.4, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.id === "trout" || species.id === "koi") {
    ctx.strokeStyle = species.stripe;
    ctx.lineWidth = h * 0.2;
    ctx.beginPath();
    ctx.moveTo(-len * 0.45, h * 0.02);
    ctx.quadraticCurveTo(0, -h * 0.08, len * 0.46, h * 0.02);
    ctx.stroke();
    ctx.fillStyle = "rgba(40,40,40,0.5)";
    for (let i = 0; i < 18; i++) {
      const px = -len * 0.4 + ((i * 41) % 85) / 85 * len * 0.85;
      const py = -h * 0.38 + ((i * 29) % 70) / 70 * h * 0.5;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.2, len * 0.012), 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.id === "carp" || species.id === "bluegill") {
    ctx.strokeStyle = "rgba(60,40,15,0.35)";
    ctx.lineWidth = Math.max(1, len * 0.008);
    for (let r = 0; r < 4; r++) {
      for (let c = 0; c < 7; c++) {
        ctx.beginPath();
        ctx.arc(-len * 0.36 + c * len * 0.12 + (r % 2) * len * 0.05,
          -h * 0.3 + r * h * 0.2, len * 0.055, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
      }
    }
    if (species.id === "bluegill") {
      ctx.fillStyle = "#1d2c3a";
      ctx.beginPath();
      ctx.ellipse(len * 0.3, -h * 0.12, len * 0.07, h * 0.16, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (species.id === "catfish") {
    ctx.fillStyle = "rgba(30,34,40,0.45)";
    for (let i = 0; i < 14; i++) {
      const px = -len * 0.4 + ((i * 47) % 85) / 85 * len * 0.85;
      const py = -h * 0.3 + ((i * 31) % 60) / 60 * h * 0.55;
      ctx.beginPath();
      ctx.arc(px, py, Math.max(1.2, len * 0.014), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.restore();

  // Pectoral fin and gill curve.
  ctx.fillStyle = species.fin;
  ctx.beginPath();
  ctx.ellipse(len * 0.14, h * 0.18, len * 0.11, h * 0.13, 0.7, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.3)";
  ctx.lineWidth = Math.max(1, len * 0.01);
  ctx.beginPath();
  ctx.arc(len * 0.3, 0, h * 0.42, -1.1, 1.1);
  ctx.stroke();

  // Pike get their long flat jaw; catfish get whiskers.
  if (species.id === "pike") {
    ctx.fillStyle = species.body;
    ctx.beginPath();
    ctx.moveTo(len * 0.32, -h * 0.14);
    ctx.lineTo(len * 0.58, -h * 0.05);
    ctx.lineTo(len * 0.58, h * 0.1);
    ctx.lineTo(len * 0.32, h * 0.2);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.moveTo(len * 0.34, h * 0.06);
    ctx.lineTo(len * 0.57, h * 0.03);
    ctx.stroke();
  }
  if (species.id === "catfish") {
    ctx.strokeStyle = "#e8e4da";
    ctx.lineWidth = Math.max(1.2, len * 0.012);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(len * 0.46, h * 0.08 * s);
      ctx.quadraticCurveTo(len * 0.62, h * 0.3 * s, len * 0.72, h * 0.52 * s);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(len * 0.44, h * 0.16 * s);
      ctx.quadraticCurveTo(len * 0.56, h * 0.42 * s, len * 0.6, h * 0.66 * s);
      ctx.stroke();
    }
  }

  // Eye and mouth.
  ctx.fillStyle = "#14181d";
  ctx.beginPath();
  ctx.arc(len * 0.36, -h * 0.14, Math.max(1.6, len * 0.028), 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.beginPath();
  ctx.arc(len * 0.37, -h * 0.17, Math.max(0.7, len * 0.01), 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = "rgba(0,0,0,0.4)";
  ctx.lineWidth = Math.max(1, len * 0.009);
  ctx.beginPath();
  ctx.arc(len * 0.47, h * 0.05, len * 0.045, 0.4, 2.2);
  ctx.stroke();

  ctx.restore();
}
