// Track: turn a track definition's control points into a smooth closed
// loop, and answer "where on the road is this car?" every frame.
// One job: the road's geometry — sampling, lookup, curvature, scenery.
import { mulberry32 } from './random.js';

const SAMPLE_STEP = 9; // world units between road samples

function catmullRom(p0, p1, p2, p3, t) {
  const t2 = t * t;
  const t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export function buildTrack(def, seed) {
  // Scale the design up so a lap takes ~23 s at race pace instead of ~17 s:
  // a minute-long race feels thin, and wider corners reward braking.
  const SCALE = 1.35;
  const cx = def.points.reduce((s, p) => s + p[0], 0) / def.points.length;
  const cy = def.points.reduce((s, p) => s + p[1], 0) / def.points.length;
  const pts = def.points.map(([x, y]) => [cx + (x - cx) * SCALE, cy + (y - cy) * SCALE]);
  const n = pts.length;
  const samples = [];
  for (let i = 0; i < n; i += 1) {
    const p0 = pts[(i - 1 + n) % n];
    const p1 = pts[i];
    const p2 = pts[(i + 1) % n];
    const p3 = pts[(i + 2) % n];
    const spanLen = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]);
    const steps = Math.max(4, Math.round(spanLen / SAMPLE_STEP));
    for (let s = 0; s < steps; s += 1) {
      const [x, y] = catmullRom(p0, p1, p2, p3, s / steps);
      samples.push({ x, y, dist: 0 });
    }
  }
  // Cumulative distance along the loop.
  let length = 0;
  for (let i = 0; i < samples.length; i += 1) {
    const a = samples[i];
    const b = samples[(i + 1) % samples.length];
    a.dist = length;
    length += Math.hypot(b.x - a.x, b.y - a.y);
  }
  // Heading at every sample.
  for (let i = 0; i < samples.length; i += 1) {
    const a = samples[i];
    const b = samples[(i + 1) % samples.length];
    a.heading = Math.atan2(b.y - a.y, b.x - a.x);
  }

  const rng = mulberry32(seed);
  const bounds = { minX: 1e9, minY: 1e9, maxX: -1e9, maxY: -1e9 };
  for (const s of samples) {
    bounds.minX = Math.min(bounds.minX, s.x);
    bounds.minY = Math.min(bounds.minY, s.y);
    bounds.maxX = Math.max(bounds.maxX, s.x);
    bounds.maxY = Math.max(bounds.maxY, s.y);
  }

  // Scenery: keep everything clear of the road surface.
  const decorations = [];
  const roadHalf = 115 + 90; // road half-width plus a margin
  function clearOfRoad(x, y) {
    // Cheap check: nearest sample must be far away.
    let best = 1e9;
    for (let i = 0; i < samples.length; i += 24) {
      const dx = samples[i].x - x;
      const dy = samples[i].y - y;
      const d = dx * dx + dy * dy;
      if (d < best) best = d;
    }
    return Math.sqrt(best) > roadHalf;
  }
  function scatter(count, kind) {
    let placed = 0;
    let tries = 0;
    while (placed < count && tries < count * 40) {
      tries += 1;
      const x = bounds.minX - 260 + rng() * (bounds.maxX - bounds.minX + 520);
      const y = bounds.minY - 260 + rng() * (bounds.maxY - bounds.minY + 520);
      if (!clearOfRoad(x, y)) continue;
      decorations.push({ x, y, kind, size: kind === 'tree' ? 26 + rng() * 30 : kind === 'rock' ? 12 + rng() * 22 : 44 + rng() * 26, rot: rng() * Math.PI * 2 });
      placed += 1;
    }
  }
  scatter(def.trees, 'tree');
  scatter(def.rocks, 'rock');
  scatter(def.houses, 'house');
  // Grass tufts for texture, also seeded.
  const tufts = [];
  for (let i = 0; i < 420; i += 1) {
    const x = bounds.minX - 200 + rng() * (bounds.maxX - bounds.minX + 400);
    const y = bounds.minY - 200 + rng() * (bounds.maxY - bounds.minY + 400);
    if (!clearOfRoad(x, y)) continue;
    tufts.push({ x, y, r: 3 + rng() * 7 });
  }

  // Puddles sit on the road at fixed fractions of the lap.
  const puddles = def.puddles.map((p) => {
    const idx = Math.floor(p.at * samples.length) % samples.length;
    const s = samples[idx];
    const nx = Math.cos(s.heading + Math.PI / 2);
    const ny = Math.sin(s.heading + Math.PI / 2);
    return { x: s.x + nx * p.off, y: s.y + ny * p.off, r: p.r, at: p.at };
  });

  return {
    def, samples, length, bounds, decorations, tufts, puddles,
    startHeading: samples[0].heading,
    start: samples[0],
  };
}

// Nearest road sample to (x, y), searching a window around a hint index.
// Returns { index, lateral (signed metres off centre), progress }.
export function nearestOnTrack(track, x, y, hint) {
  const samples = track.samples;
  const n = samples.length;
  const window = 90;
  let best = -1;
  let bestD = Infinity;
  for (let k = -window; k <= window; k += 1) {
    const i = (((hint + k) % n) + n) % n;
    const dx = samples[i].x - x;
    const dy = samples[i].y - y;
    const d = dx * dx + dy * dy;
    if (d < bestD) { bestD = d; best = i; }
  }
  const s = samples[best];
  const nx = Math.cos(s.heading + Math.PI / 2);
  const ny = Math.sin(s.heading + Math.PI / 2);
  const lateral = (x - s.x) * nx + (y - s.y) * ny;
  return { index: best, lateral, progress: s.dist };
}

export function pointAtProgress(track, progress) {
  const samples = track.samples;
  const n = samples.length;
  const p = ((progress % track.length) + track.length) % track.length;
  // Binary search over cumulative distance.
  let lo = 0;
  let hi = n - 1;
  while (lo < hi) {
    const mid = (lo + hi + 1) >> 1;
    if (samples[mid].dist <= p) lo = mid; else hi = mid - 1;
  }
  const a = samples[lo];
  const b = samples[(lo + 1) % n];
  const segLen = (b.dist - a.dist + track.length) % track.length || 1;
  const t = Math.min(1, Math.max(0, (p - a.dist) / segLen));
  return {
    x: a.x + (b.x - a.x) * t,
    y: a.y + (b.y - a.y) * t,
    heading: a.heading,
    index: lo,
  };
}

// How much the road turns over the next `ahead` metres: 0 = straight.
export function curvatureAhead(track, index, ahead) {
  const samples = track.samples;
  const n = samples.length;
  const steps = Math.max(6, Math.round(ahead / SAMPLE_STEP));
  const a = samples[index].heading;
  const b = samples[(index + steps) % n].heading;
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}
