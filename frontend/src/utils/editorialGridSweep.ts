/**
 * Page-wide diagonal grid-line illumination.
 * One shared clock drives a single wave across eligible portfolio and Projects
 * archive surfaces; each surface draws only the portion that intersects its
 * viewport-clipped canvas.
 */

export const PORTFOLIO_SWEEP_SECTION_IDS = new Set([
  "profile",
  "journey",
  "work",
  "beyond",
  "contact",
]);

export const PROJECTS_SWEEP_HOST_ID = "projects";

const SQRT2 = Math.SQRT2;
const PAGE_SWEEP_BAND = 108;
const PAGE_SWEEP_BASE_MS = 3600;
const PAGE_SWEEP_INTERVAL_MS = 2400;
const PAGE_SWEEP_INITIAL_DELAY_MS = 800;
const PAGE_SWEEP_FADE = 0.08;

type PageSweepState = {
  started: boolean;
  passing: boolean;
  passStartedAt: number;
  nextPassAt: number;
  passDurationMs: number;
  pageWidth: number;
  pageHeight: number;
};

const pageSweep: PageSweepState = {
  started: false,
  passing: false,
  passStartedAt: 0,
  nextPassAt: 0,
  passDurationMs: PAGE_SWEEP_BASE_MS,
  pageWidth: 0,
  pageHeight: 0,
};

function readPageSize(): { width: number; height: number } {
  const width = Math.max(window.innerWidth, 1);
  const height = Math.max(
    document.documentElement.scrollHeight,
    document.body?.scrollHeight ?? 0,
    window.innerHeight,
    1,
  );
  return { width, height };
}

function computePassDurationMs(width: number, height: number): number {
  const viewSpan = Math.max(window.innerWidth + window.innerHeight, 1);
  const pageSpan = width + height;
  return Math.max(PAGE_SWEEP_BASE_MS, (pageSpan / viewSpan) * PAGE_SWEEP_BASE_MS);
}

function capturePassBounds(): void {
  const { width, height } = readPageSize();
  pageSweep.pageWidth = width;
  pageSweep.pageHeight = height;
  pageSweep.passDurationMs = computePassDurationMs(width, height);
}

function passProgress(now: number): number {
  if (!pageSweep.passing) return -1;
  const elapsed = now - pageSweep.passStartedAt;
  if (elapsed <= 0) return 0;
  return elapsed / pageSweep.passDurationMs;
}

function passEnvelope(progress: number): number {
  if (progress <= 0 || progress >= 1) return 0;
  if (progress < PAGE_SWEEP_FADE) return progress / PAGE_SWEEP_FADE;
  if (progress > 1 - PAGE_SWEEP_FADE) return (1 - progress) / PAGE_SWEEP_FADE;
  return 1;
}

export function surfaceUsesPageSweep(el: HTMLElement): boolean {
  if (el.id === PROJECTS_SWEEP_HOST_ID || el.closest(`#${PROJECTS_SWEEP_HOST_ID}`)) {
    return true;
  }

  const host = el.closest("section[id]") as HTMLElement | null;
  if (!host?.id) return false;
  return PORTFOLIO_SWEEP_SECTION_IDS.has(host.id);
}

export function resetPageSweep(): void {
  pageSweep.started = false;
  pageSweep.passing = false;
  pageSweep.passStartedAt = 0;
  pageSweep.nextPassAt = 0;
  pageSweep.passDurationMs = PAGE_SWEEP_BASE_MS;
  pageSweep.pageWidth = 0;
  pageSweep.pageHeight = 0;
}

export function tickPageSweep(now: number): boolean {
  if (!pageSweep.started) {
    pageSweep.started = true;
    pageSweep.nextPassAt = now + PAGE_SWEEP_INITIAL_DELAY_MS;
  }

  if (pageSweep.passing) {
    const progress = (now - pageSweep.passStartedAt) / pageSweep.passDurationMs;
    if (progress >= 1) {
      pageSweep.passing = false;
      pageSweep.nextPassAt = now + PAGE_SWEEP_INTERVAL_MS;
    }
  }

  if (!pageSweep.passing && now >= pageSweep.nextPassAt) {
    capturePassBounds();
    pageSweep.passing = true;
    pageSweep.passStartedAt = now;
  }

  return true;
}

export function pageSweepHasVisiblePass(now: number): boolean {
  if (!pageSweep.passing) return false;
  return passEnvelope(passProgress(now)) > 0.01;
}

export function segmentSweepAlpha(
  pageX: number,
  pageY: number,
  now: number,
  revealRadius: number,
  revealPeak: number,
  accentA: number,
): number {
  if (!pageSweep.passing) return 0;

  const progress = passProgress(now);
  const envelope = passEnvelope(progress);
  if (envelope <= 0.001) return 0;

  const falloffRadius = Math.max(revealRadius, PAGE_SWEEP_BAND * 0.5);
  const span = pageSweep.pageWidth + pageSweep.pageHeight;
  const start = -PAGE_SWEEP_BAND;
  const diagonal = start + progress * (span + PAGE_SWEEP_BAND * 2);
  const distance = Math.abs(pageX + pageY - diagonal) / SQRT2;
  if (distance >= falloffRadius) return 0;

  const t = 1 - distance / falloffRadius;
  const falloff = t * t;
  return falloff * envelope * revealPeak * accentA;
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
  const peakAlpha = revealPeak * accentA;
  const hardCap = peakAlpha * 0.94;
  const combined = pointerAlpha + sweepAlpha;
  if (pointerAlpha <= 0) return Math.min(combined, peakAlpha);
  return Math.min(combined, Math.max(pointerAlpha * 1.02, hardCap));
}
