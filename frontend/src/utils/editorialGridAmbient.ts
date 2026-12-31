/**
 * Per-section randomized grid-line breathing glow — independent timing, visibility, and spots.
 * Used by editorialGridMagnetic.ts; does not replace cursor-reveal behaviour.
 */

export const PORTFOLIO_AMBIENT_SECTION_IDS = new Set([
  "profile",
  "journey",
  "work",
  "beyond",
  "contact",
]);

const MAX_SPOTS = 2;
const MAX_RECENT_POSITIONS = 4;
const MIN_POSITION_ATTEMPTS = 14;
const SECOND_SPOT_CHANCE = 0.28;
const VISIBILITY_THRESHOLD = 0.06;

export type AmbientGlowSpot = {
  localX: number;
  localY: number;
  radius: number;
  startedAt: number;
  durationMs: number;
};

export type AmbientTimingProfile = {
  glowDurationMin: number;
  glowDurationMax: number;
  intervalMin: number;
  intervalMax: number;
  radiusMin: number;
  radiusMax: number;
  peakFactor: number;
};

export type AmbientSurfaceState = {
  sectionId: string;
  timing: AmbientTimingProfile;
  rng: () => number;
  spots: AmbientGlowSpot[];
  recentCenters: Array<{ x: number; y: number }>;
  nextSpawnAt: number;
  visible: boolean;
  visibilityRatio: number;
  /** Total ms the section spent hidden — subtracted from spot elapsed time. */
  hiddenAccumMs: number;
  hiddenSince: number | null;
};

export type AmbientMetrics = {
  radiusDefault: number;
  peakFraction: number;
};

let visibilityObserver: IntersectionObserver | null = null;
let ambientWakeHandler: (() => void) | null = null;
const surfaceVisibility = new WeakMap<HTMLElement, { visible: boolean; ratio: number }>();
const observedSurfaces = new WeakMap<HTMLElement, AmbientSurfaceState>();

export function setAmbientWakeHandler(handler: (() => void) | null): void {
  ambientWakeHandler = handler;
}

function hashString(input: string): number {
  let h = 1779033703 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    h = Math.imul(h ^ input.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return (h ^ (h >>> 16)) >>> 0;
}

function mulberry32(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function resolvePortfolioSectionId(el: HTMLElement): string | null {
  const host = el.closest("section[id]") as HTMLElement | null;
  if (!host?.id) return null;
  return PORTFOLIO_AMBIENT_SECTION_IDS.has(host.id) ? host.id : null;
}

export function createAmbientSurfaceState(el: HTMLElement): AmbientSurfaceState | null {
  const sectionId = resolvePortfolioSectionId(el);
  if (!sectionId) return null;

  const rng = mulberry32(hashString(sectionId));
  const timing: AmbientTimingProfile = {
    glowDurationMin: 2500 + rng() * 600,
    glowDurationMax: 3200 + rng() * 900,
    intervalMin: 1500 + rng() * 800,
    intervalMax: 2800 + rng() * 1400,
    radiusMin: 72 + rng() * 28,
    radiusMax: 118 + rng() * 42,
    peakFactor: 0.2 + rng() * 0.08,
  };

  const now = performance.now();
  return {
    sectionId,
    timing,
    rng,
    spots: [],
    recentCenters: [],
    nextSpawnAt: now + timing.intervalMin + rng() * 1200,
    visible: false,
    visibilityRatio: 0,
    hiddenAccumMs: 0,
    hiddenSince: null,
  };
}

function ensureVisibilityObserver(): IntersectionObserver {
  if (visibilityObserver) return visibilityObserver;

  visibilityObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        const ambient = observedSurfaces.get(el);
        const ratio = entry.intersectionRatio;
        const visible = entry.isIntersecting && ratio >= VISIBILITY_THRESHOLD;

        const prev = surfaceVisibility.get(el);
        const wasVisible = prev?.visible ?? false;
        surfaceVisibility.set(el, { visible, ratio });

        if (!ambient) continue;

        ambient.visibilityRatio = ratio;
        if (visible && !wasVisible) {
          if (ambient.hiddenSince !== null) {
            ambient.hiddenAccumMs += performance.now() - ambient.hiddenSince;
            ambient.hiddenSince = null;
          }
          ambient.visible = true;
        } else if (!visible && wasVisible) {
          ambient.visible = false;
          ambient.hiddenSince = performance.now();
        } else {
          ambient.visible = visible;
        }

        ambientWakeHandler?.();
      }
    },
    { root: null, threshold: [0, 0.04, 0.08, 0.15, 0.35, 0.6, 1] },
  );

  return visibilityObserver;
}

export function observeAmbientSurface(el: HTMLElement, ambient: AmbientSurfaceState): void {
  observedSurfaces.set(el, ambient);
  ensureVisibilityObserver().observe(el);
}

export function unobserveAmbientSurface(el: HTMLElement): void {
  observedSurfaces.delete(el);
  surfaceVisibility.delete(el);
  visibilityObserver?.unobserve(el);
}

export function disconnectAmbientVisibilityObserver(): void {
  visibilityObserver?.disconnect();
  visibilityObserver = null;
}

function spotElapsedMs(spot: AmbientGlowSpot, ambient: AmbientSurfaceState, now: number): number {
  let elapsed = now - spot.startedAt - ambient.hiddenAccumMs;
  if (ambient.hiddenSince !== null) {
    elapsed -= now - ambient.hiddenSince;
  }
  return Math.max(0, elapsed);
}

function spotBreathPhase(spot: AmbientGlowSpot, ambient: AmbientSurfaceState, now: number): number {
  const elapsed = spotElapsedMs(spot, ambient, now);
  if (elapsed <= 0) return 0;
  const t = elapsed / spot.durationMs;
  if (t >= 1) return 0;
  return Math.sin(t * Math.PI);
}

function minCenterDistance(
  x: number,
  y: number,
  recent: Array<{ x: number; y: number }>,
): number {
  let min = Infinity;
  for (const p of recent) {
    min = Math.min(min, Math.hypot(x - p.x, y - p.y));
  }
  return min;
}

function rememberCenter(ambient: AmbientSurfaceState, x: number, y: number): void {
  ambient.recentCenters.push({ x, y });
  if (ambient.recentCenters.length > MAX_RECENT_POSITIONS) {
    ambient.recentCenters.shift();
  }
}

function visibleVerticalBand(
  el: HTMLElement | null,
  height: number,
): { top: number; bottom: number } {
  if (!el) return { top: 0, bottom: height };
  const rect = el.getBoundingClientRect();
  const top = Math.max(0, -rect.top);
  const bottom = Math.min(height, window.innerHeight - rect.top);
  if (bottom - top < 64) return { top: 0, bottom: height };
  return { top, bottom };
}

function pickSpotPosition(
  ambient: AmbientSurfaceState,
  width: number,
  height: number,
  band: { top: number; bottom: number },
): { x: number; y: number } | null {
  if (width < 48 || height < 48) return null;

  const marginX = Math.min(56, width * 0.08);
  const bandHeight = Math.max(48, band.bottom - band.top);
  const marginY = Math.min(56, bandHeight * 0.1);
  const minSep = Math.min(width, bandHeight) * 0.22;
  const yMin = band.top + marginY;
  const yMax = Math.max(yMin + 8, band.bottom - marginY);

  for (let attempt = 0; attempt < MIN_POSITION_ATTEMPTS; attempt++) {
    const x = marginX + ambient.rng() * Math.max(8, width - marginX * 2);
    const y = yMin + ambient.rng() * (yMax - yMin);
    if (ambient.recentCenters.length === 0) {
      return { x, y };
    }
    if (minCenterDistance(x, y, ambient.recentCenters) >= minSep) {
      return { x, y };
    }
  }

  const x = marginX + ambient.rng() * Math.max(8, width - marginX * 2);
  const y = yMin + ambient.rng() * (yMax - yMin);
  return { x, y };
}

function clampSpotsToSurface(ambient: AmbientSurfaceState, width: number, height: number): void {
  for (const spot of ambient.spots) {
    spot.localX = Math.min(Math.max(spot.localX, 8), Math.max(8, width - 8));
    spot.localY = Math.min(Math.max(spot.localY, 8), Math.max(8, height - 8));
  }
}

function spawnSpot(
  ambient: AmbientSurfaceState,
  width: number,
  height: number,
  now: number,
  band: { top: number; bottom: number },
): void {
  if (ambient.spots.length >= MAX_SPOTS) return;

  const pos = pickSpotPosition(ambient, width, height, band);
  if (!pos) return;

  const { timing, rng } = ambient;
  const durationMs =
    timing.glowDurationMin + rng() * (timing.glowDurationMax - timing.glowDurationMin);
  const radius = timing.radiusMin + rng() * (timing.radiusMax - timing.radiusMin);

  ambient.spots.push({
    localX: pos.x,
    localY: pos.y,
    radius,
    startedAt: now,
    durationMs,
  });
  rememberCenter(ambient, pos.x, pos.y);

  if (ambient.spots.length === 1 && rng() < SECOND_SPOT_CHANCE) {
    const delay = 180 + rng() * 420;
    const pos2 = pickSpotPosition(ambient, width, height, band);
    if (pos2) {
      const durationMs2 =
        timing.glowDurationMin + rng() * (timing.glowDurationMax - timing.glowDurationMin);
      const radius2 = timing.radiusMin + rng() * (timing.radiusMax - timing.radiusMin);
      ambient.spots.push({
        localX: pos2.x,
        localY: pos2.y,
        radius: radius2,
        startedAt: now + delay,
        durationMs: durationMs2,
      });
      rememberCenter(ambient, pos2.x, pos2.y);
    }
  }
}

function pruneSpots(ambient: AmbientSurfaceState, now: number): void {
  ambient.spots = ambient.spots.filter((spot) => {
    const elapsed = spotElapsedMs(spot, ambient, now);
    return elapsed < spot.durationMs + 40;
  });
}

function scheduleNextSpawn(ambient: AmbientSurfaceState, now: number): void {
  const { timing, rng } = ambient;
  ambient.nextSpawnAt = now + timing.intervalMin + rng() * (timing.intervalMax - timing.intervalMin);
}

export function tickAmbientSurface(
  ambient: AmbientSurfaceState,
  width: number,
  height: number,
  now: number,
  el: HTMLElement | null = null,
): boolean {
  if (!ambient.visible) {
    return false;
  }

  clampSpotsToSurface(ambient, width, height);
  pruneSpots(ambient, now);

  const band = visibleVerticalBand(el, height);
  if (ambient.spots.length < MAX_SPOTS && now >= ambient.nextSpawnAt) {
    spawnSpot(ambient, width, height, now, band);
    if (ambient.spots.length > 0) {
      scheduleNextSpawn(ambient, now);
    }
  }

  let animating = false;
  for (const spot of ambient.spots) {
    const breath = spotBreathPhase(spot, ambient, now);
    if (breath > 0.008) animating = true;
  }

  if (ambient.spots.length < MAX_SPOTS && now < ambient.nextSpawnAt + 120) {
    animating = true;
  }

  return animating;
}

function distanceToAxisSegment(
  cx: number,
  cy: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): number {
  if (x1 === x2) {
    const perp = Math.abs(cx - x1);
    const yMin = Math.min(y1, y2);
    const yMax = Math.max(y1, y2);
    if (cy >= yMin && cy <= yMax) return perp;
    const along = cy < yMin ? yMin - cy : cy - yMax;
    return Math.hypot(perp, along);
  }
  const perp = Math.abs(cy - y1);
  const xMin = Math.min(x1, x2);
  const xMax = Math.max(x1, x2);
  if (cx >= xMin && cx <= xMax) return perp;
  const along = cx < xMin ? xMin - cx : cx - xMax;
  return Math.hypot(perp, along);
}

export function segmentAmbientAlpha(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  ambient: AmbientSurfaceState,
  now: number,
  revealPeak: number,
  accentA: number,
): number {
  if (!ambient.visible || ambient.spots.length === 0) return 0;

  let total = 0;
  const themeBoost = document.documentElement.classList.contains("dark") ? 1 : 1.7;
  const peakCap = revealPeak * accentA * ambient.timing.peakFactor * themeBoost;

  for (const spot of ambient.spots) {
    const breath = spotBreathPhase(spot, ambient, now);
    if (breath <= 0.001) continue;

    const d = distanceToAxisSegment(spot.localX, spot.localY, x1, y1, x2, y2);
    if (d >= spot.radius) continue;

    const t = 1 - d / spot.radius;
    const falloff = t * t;
    total += falloff * breath * peakCap;
  }

  return Math.min(total, peakCap * 1.15);
}

export function attenuateAmbientForCursor(
  ambientAlpha: number,
  segMidX: number,
  segMidY: number,
  pointerX: number,
  pointerY: number,
  pointerAlpha: number,
  revealRadius: number,
  revealPeak: number,
  accentA: number,
): number {
  if (ambientAlpha <= 0 || pointerAlpha <= 0.004) return ambientAlpha;

  const d = Math.hypot(segMidX - pointerX, segMidY - pointerY);
  if (d >= revealRadius) return ambientAlpha;

  const t = 1 - d / revealRadius;
  const cursorWeight = Math.min(1, pointerAlpha / (revealPeak * accentA * 0.35));
  const suppression = t * t * cursorWeight;
  return ambientAlpha * (1 - suppression * 0.78);
}

export function combineRevealAlphas(
  pointerAlpha: number,
  ambientAlpha: number,
  revealPeak: number,
  accentA: number,
): number {
  if (pointerAlpha <= 0 && ambientAlpha <= 0) return 0;
  const hardCap = revealPeak * accentA * 0.94;
  const combined = pointerAlpha + ambientAlpha;
  if (pointerAlpha <= 0) return Math.min(combined, hardCap);
  return Math.min(combined, Math.max(pointerAlpha * 1.02, hardCap));
}

export function ambientHasVisibleGlow(ambient: AmbientSurfaceState, now: number): boolean {
  if (!ambient.visible) return false;
  for (const spot of ambient.spots) {
    if (spotBreathPhase(spot, ambient, now) > 0.01) return true;
  }
  return now >= ambient.nextSpawnAt - 80;
}