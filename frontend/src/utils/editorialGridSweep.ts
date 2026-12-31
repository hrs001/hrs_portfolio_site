/**
 * Per-section diagonal grid-line illumination.
 * A soft band travels across the existing horizontal/vertical grid; cells stay empty.
 */

export const PORTFOLIO_SWEEP_SECTION_IDS = new Set([
  "profile",
  "journey",
  "work",
  "beyond",
  "contact",
]);

const VISIBILITY_THRESHOLD = 0.04;
const SQRT2 = Math.SQRT2;

export type SweepSurfaceState = {
  sectionId: string;
  rng: () => number;
  passDurationMs: number;
  intervalMs: number;
  bandWidth: number;
  peakFactor: number;
  visible: boolean;
  passing: boolean;
  passStartedAt: number;
  nextPassAt: number;
  hiddenAccumMs: number;
  hiddenSince: number | null;
  passLeft: number;
  passTop: number;
  passRight: number;
  passBottom: number;
};

let visibilityObserver: IntersectionObserver | null = null;
let sweepWakeHandler: (() => void) | null = null;
const observedSurfaces = new WeakMap<HTMLElement, SweepSurfaceState>();

export function setSweepWakeHandler(handler: (() => void) | null): void {
  sweepWakeHandler = handler;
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
  return PORTFOLIO_SWEEP_SECTION_IDS.has(host.id) ? host.id : null;
}

export function createSweepSurfaceState(el: HTMLElement): SweepSurfaceState | null {
  const sectionId = resolvePortfolioSectionId(el);
  if (!sectionId) return null;

  const rng = mulberry32(hashString(sectionId));
  const now = performance.now();
  return {
    sectionId,
    rng,
    passDurationMs: 3200 + rng() * 900,
    intervalMs: 2200 + rng() * 1400,
    bandWidth: 92 + rng() * 28,
    peakFactor: 0.22 + rng() * 0.06,
    visible: false,
    passing: false,
    passStartedAt: 0,
    nextPassAt: now + 700 + rng() * 1600,
    hiddenAccumMs: 0,
    hiddenSince: now,
    passLeft: 0,
    passTop: 0,
    passRight: 0,
    passBottom: 0,
  };
}

function ensureVisibilityObserver(): IntersectionObserver {
  if (visibilityObserver) return visibilityObserver;

  visibilityObserver = new IntersectionObserver(
    (entries) => {
      const now = performance.now();
      for (const entry of entries) {
        const el = entry.target as HTMLElement;
        const sweep = observedSurfaces.get(el);
        if (!sweep) continue;

        const visible = entry.isIntersecting && entry.intersectionRatio >= VISIBILITY_THRESHOLD;
        if (visible && !sweep.visible) {
          if (sweep.hiddenSince !== null) {
            sweep.hiddenAccumMs += now - sweep.hiddenSince;
            sweep.hiddenSince = null;
          }
          sweep.visible = true;
        } else if (!visible && sweep.visible) {
          sweep.visible = false;
          sweep.hiddenSince = now;
        } else {
          sweep.visible = visible;
          if (!visible && sweep.hiddenSince === null) {
            sweep.hiddenSince = now;
          }
        }
      }
      sweepWakeHandler?.();
    },
    { root: null, threshold: [0, 0.04, 0.12, 0.3, 0.6, 1] },
  );

  return visibilityObserver;
}

export function observeSweepSurface(el: HTMLElement, sweep: SweepSurfaceState): void {
  observedSurfaces.set(el, sweep);
  ensureVisibilityObserver().observe(el);
}

export function unobserveSweepSurface(el: HTMLElement): void {
  observedSurfaces.delete(el);
  visibilityObserver?.unobserve(el);
}

export function disconnectSweepVisibilityObserver(): void {
  visibilityObserver?.disconnect();
  visibilityObserver = null;
}

function sweepNow(sweep: SweepSurfaceState, now: number): number {
  let t = now - sweep.hiddenAccumMs;
  if (sweep.hiddenSince !== null) {
    t -= now - sweep.hiddenSince;
  }
  return t;
}

function capturePassBounds(
  sweep: SweepSurfaceState,
  el: HTMLElement,
  width: number,
  height: number,
): void {
  const rect = el.getBoundingClientRect();
  const visTop = Math.max(0, -rect.top);
  const visBottom = Math.min(height, window.innerHeight - rect.top);
  if (visBottom - visTop < 64) {
    sweep.passLeft = 0;
    sweep.passTop = 0;
    sweep.passRight = width;
    sweep.passBottom = height;
    return;
  }
  sweep.passLeft = 0;
  sweep.passTop = visTop;
  sweep.passRight = width;
  sweep.passBottom = visBottom;
}

function passProgress(sweep: SweepSurfaceState, now: number): number {
  if (!sweep.passing) return -1;
  const elapsed = sweepNow(sweep, now) - sweep.passStartedAt;
  if (elapsed <= 0) return 0;
  return elapsed / sweep.passDurationMs;
}

function passEnvelope(progress: number): number {
  if (progress <= 0 || progress >= 1) return 0;
  return Math.sin(progress * Math.PI);
}

export function tickSweepSurface(
  sweep: SweepSurfaceState,
  el: HTMLElement,
  width: number,
  height: number,
  now: number,
): boolean {
  if (!sweep.visible) return false;

  const t = sweepNow(sweep, now);

  if (sweep.passing) {
    const progress = (t - sweep.passStartedAt) / sweep.passDurationMs;
    if (progress >= 1) {
      sweep.passing = false;
      sweep.nextPassAt = t + sweep.intervalMs * (0.85 + sweep.rng() * 0.3);
    }
  }

  if (!sweep.passing && t >= sweep.nextPassAt) {
    capturePassBounds(sweep, el, width, height);
    sweep.passing = true;
    sweep.passStartedAt = t;
  }

  return true;
}

export function sweepHasVisiblePass(sweep: SweepSurfaceState, now: number): boolean {
  if (!sweep.visible || !sweep.passing) return false;
  return passEnvelope(passProgress(sweep, now)) > 0.01;
}

export function segmentSweepAlpha(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  sweep: SweepSurfaceState,
  now: number,
  revealPeak: number,
  accentA: number,
): number {
  if (!sweep.visible || !sweep.passing) return 0;

  const progress = passProgress(sweep, now);
  const envelope = passEnvelope(progress);
  if (envelope <= 0.001) return 0;

  const midX = (x1 + x2) * 0.5;
  const midY = (y1 + y2) * 0.5;
  if (
    midX < sweep.passLeft - sweep.bandWidth ||
    midX > sweep.passRight + sweep.bandWidth ||
    midY < sweep.passTop - sweep.bandWidth ||
    midY > sweep.passBottom + sweep.bandWidth
  ) {
    return 0;
  }

  const span = sweep.passRight - sweep.passLeft + (sweep.passBottom - sweep.passTop);
  const start = sweep.passLeft + sweep.passTop - sweep.bandWidth;
  const diagonal = start + progress * (span + sweep.bandWidth * 2);
  const distance = Math.abs(midX + midY - diagonal) / SQRT2;
  const halfBand = sweep.bandWidth * 0.5;
  if (distance >= halfBand) return 0;

  const t = 1 - distance / halfBand;
  const falloff = t * t;
  const themeBoost = document.documentElement.classList.contains("dark") ? 1 : 1.55;
  const peakCap = revealPeak * accentA * sweep.peakFactor * themeBoost;
  return falloff * envelope * peakCap;
}

export function attenuateSweepForCursor(
  sweepAlpha: number,
  segMidX: number,
  segMidY: number,
  pointerX: number,
  pointerY: number,
  pointerAlpha: number,
  revealRadius: number,
  revealPeak: number,
  accentA: number,
): number {
  if (sweepAlpha <= 0 || pointerAlpha <= 0.004) return sweepAlpha;

  const d = Math.hypot(segMidX - pointerX, segMidY - pointerY);
  if (d >= revealRadius) return sweepAlpha;

  const t = 1 - d / revealRadius;
  const cursorWeight = Math.min(1, pointerAlpha / (revealPeak * accentA * 0.35));
  const suppression = t * t * cursorWeight;
  return sweepAlpha * (1 - suppression * 0.78);
}

export function combineRevealAlphas(
  pointerAlpha: number,
  sweepAlpha: number,
  revealPeak: number,
  accentA: number,
): number {
  if (pointerAlpha <= 0 && sweepAlpha <= 0) return 0;
  const hardCap = revealPeak * accentA * 0.94;
  const combined = pointerAlpha + sweepAlpha;
  if (pointerAlpha <= 0) return Math.min(combined, hardCap);
  return Math.min(combined, Math.max(pointerAlpha * 1.02, hardCap));
}
