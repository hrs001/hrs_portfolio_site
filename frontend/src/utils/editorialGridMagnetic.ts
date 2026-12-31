/**
 * Continuous page-aligned editorial grid — invisible by default, terracotta lines revealed
 * near the cursor. Portfolio sections also run a diagonal grid-line illumination pass.
 */

import "@/styles/editorialGrid.module.css";
import {
  attenuateSweepForCursor,
  combineRevealAlphas,
  pageSweepHasVisiblePass,
  resetPageSweep,
  segmentSweepAlpha,
  surfaceUsesPageSweep,
  tickPageSweep,
} from "@/utils/editorialGridSweep";

const SURFACE_SELECTOR = '[class*="editorialGridSurface"]';
const CANVAS_CLASS = "editorialGridMagneticCanvas";
const ACTIVE_CLASS = "editorialGridSurface--magnetic";

const LINE_ACCENT_VAR = "--editorial-grid-line-accent";
const REVEAL_RADIUS_VAR = "--editorial-grid-reveal-radius";
const REVEAL_PEAK_VAR = "--editorial-grid-reveal-opacity-peak";
const CELL_ASPECT = 1.40625;

const MAX_INFLUENCE = 1;
const LINE_STEP = 10;
const POINTER_SMOOTH = 0.28;
const INFLUENCE_SMOOTH = 0.14;
const ALPHA_CUTOFF = 0.006;
const VIEWPORT_PAD = 24;

let running = false;
let disabled = false;
let pointerEnabled = true;
let rafId = 0;
let scrollRafId = 0;
let colorProbe: HTMLDivElement | null = null;
let sizeProbe: HTMLSpanElement | null = null;

type Rgba = { r: number; g: number; b: number; a: number };

type GridSurfaceState = {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  cellW: number;
  cellH: number;
  accentRgba: Rgba;
  revealRadius: number;
  revealPeak: number;
  width: number;
  height: number;
  dpr: number;
  dirty: boolean;
  painted: boolean;
  rect: DOMRect;
  sweepEnabled: boolean;
};

const globalPointer = {
  clientX: 0,
  clientY: 0,
  smoothX: 0,
  smoothY: 0,
  active: false,
  influence: 0,
};

const surfaces = new Set<GridSurfaceState>();
let resizeObserver: ResizeObserver | null = null;
let mutationObserver: MutationObserver | null = null;
let scrollHandler: (() => void) | null = null;

function isReducedMotion(): boolean {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isPointerInteractionDisabled(): boolean {
  return (
    isReducedMotion() ||
    window.matchMedia("(pointer: coarse)").matches ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}

function ensureColorProbe(): HTMLDivElement {
  if (!colorProbe) {
    colorProbe = document.createElement("div");
    colorProbe.setAttribute("aria-hidden", "true");
    Object.assign(colorProbe.style, {
      position: "fixed",
      top: "0",
      left: "0",
      width: "0",
      height: "0",
      overflow: "hidden",
      clipPath: "inset(50%)",
      pointerEvents: "none",
      visibility: "hidden",
      border: "0",
      padding: "0",
      margin: "0",
    });
    document.body.appendChild(colorProbe);
  }
  return colorProbe;
}

function ensureSizeProbe(): HTMLSpanElement {
  const host = ensureColorProbe();
  if (!sizeProbe) {
    sizeProbe = document.createElement("span");
    sizeProbe.style.display = "block";
    host.appendChild(sizeProbe);
  }
  return sizeProbe;
}

function parseCssColor(cssColor: string): Rgba {
  const probe = ensureColorProbe();
  probe.style.color = cssColor;
  const computed = getComputedStyle(probe).color;

  const rgb = computed.match(
    /rgba?\(\s*([\d.]+)(?:\s*,\s*|\s+)([\d.]+)(?:\s*,\s*|\s+)([\d.]+)(?:\s*[/,]\s*([\d.]+%?))?\s*\)/i,
  );
  if (rgb) {
    return {
      r: Number(rgb[1]),
      g: Number(rgb[2]),
      b: Number(rgb[3]),
      a: parseCssAlpha(rgb[4]),
    };
  }

  const srgb = computed.match(
    /color\(\s*srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+%?))?\s*\)/i,
  );
  if (srgb) {
    return {
      r: Number(srgb[1]) * 255,
      g: Number(srgb[2]) * 255,
      b: Number(srgb[3]) * 255,
      a: parseCssAlpha(srgb[4]),
    };
  }

  const sampled = sampleCssColor(computed);
  if (sampled) return sampled;

  return { r: 217, g: 119, b: 87, a: 1 };
}

function parseCssAlpha(value: string | undefined): number {
  if (value === undefined) return 1;
  if (value.endsWith("%")) return Number.parseFloat(value) / 100;
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : 1;
}

function sampleCssColor(cssColor: string): Rgba | null {
  const canvas = document.createElement("canvas");
  canvas.width = 1;
  canvas.height = 1;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.clearRect(0, 0, 1, 1);
  ctx.fillStyle = "#000";
  ctx.fillStyle = cssColor;
  ctx.fillRect(0, 0, 1, 1);
  const [r, g, b, a] = ctx.getImageData(0, 0, 1, 1).data;
  if (a === 0) return null;
  const unpremultiply = a === 255 ? 1 : 255 / a;
  return {
    r: Math.min(255, r * unpremultiply),
    g: Math.min(255, g * unpremultiply),
    b: Math.min(255, b * unpremultiply),
    a: a / 255,
  };
}

function rgbaToCss({ r, g, b, a }: Rgba): string {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a})`;
}

function parsePercent(value: string, fallback: number): number {
  const trimmed = value.trim();
  if (!trimmed) return fallback;
  if (trimmed.endsWith("%")) {
    return Number.parseFloat(trimmed) / 100;
  }
  const n = Number.parseFloat(trimmed);
  return Number.isFinite(n) ? n : fallback;
}

function parseLengthPx(value: string, fallback: number): number {
  const n = Number.parseFloat(value);
  return Number.isFinite(n) ? n : fallback;
}

function resolveLineAccentColor(): string {
  const root = getComputedStyle(document.documentElement);
  const accent = root.getPropertyValue(LINE_ACCENT_VAR).trim() || "var(--primitive-terracotta)";
  const probe = ensureColorProbe();
  probe.style.color = accent;
  return getComputedStyle(probe).color;
}

function readResolvedCellSize(): { cellW: number; cellH: number } {
  const probe = ensureSizeProbe();
  probe.style.width = "var(--editorial-grid-cell-width)";
  probe.style.height = "var(--editorial-grid-cell-height)";
  const computed = getComputedStyle(probe);
  const cellW = parseLengthPx(computed.width, 52);
  const cellH = parseLengthPx(computed.height, cellW * CELL_ASPECT);
  return { cellW, cellH };
}

function readRevealMetrics(): {
  cellW: number;
  cellH: number;
  revealRadius: number;
  revealPeak: number;
  accentRgba: Rgba;
} {
  const root = getComputedStyle(document.documentElement);
  const { cellW, cellH } = readResolvedCellSize();
  const revealRadius = parseLengthPx(root.getPropertyValue(REVEAL_RADIUS_VAR), 220);
  const revealPeak = parsePercent(root.getPropertyValue(REVEAL_PEAK_VAR), 0.48);
  const accentRgba = parseCssColor(resolveLineAccentColor());
  return { cellW, cellH, revealRadius, revealPeak, accentRgba };
}

function layoutCenterX(): number {
  return window.innerWidth / 2;
}

function refreshSurfaceRect(state: GridSurfaceState): DOMRect {
  state.rect = state.el.getBoundingClientRect();
  return state.rect;
}

function isRectVisible(rect: DOMRect): boolean {
  return rect.bottom > -VIEWPORT_PAD && rect.top < window.innerHeight + VIEWPORT_PAD;
}

function markVisibleDirty(): void {
  for (const state of surfaces) {
    refreshSurfaceRect(state);
    if (isRectVisible(state.rect)) {
      state.dirty = true;
    }
  }
  ensureRunning();
}

function resizeSurface(state: GridSurfaceState): void {
  const rect = refreshSurfaceRect(state);
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  const width = Math.max(0, Math.floor(rect.width));
  const height = Math.max(0, Math.floor(rect.height));
  if (width === 0 || height === 0) return;

  state.width = width;
  state.height = height;
  state.dpr = dpr;
  state.canvas.width = Math.floor(width * dpr);
  state.canvas.height = Math.floor(height * dpr);
  state.canvas.style.width = `${width}px`;
  state.canvas.style.height = `${height}px`;
  state.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  state.dirty = true;
  state.painted = false;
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

function segmentRevealAlpha(
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  pointerX: number,
  pointerY: number,
  radius: number,
  peak: number,
  influence: number,
  accentA: number,
): number {
  if (influence <= 0.001) return 0;
  const distance = distanceToAxisSegment(pointerX, pointerY, x1, y1, x2, y2);
  if (distance >= radius) return 0;
  const t = 1 - distance / radius;
  const falloff = t * t;
  return falloff * influence * peak * accentA;
}

function segmentCombinedAlpha(
  state: GridSurfaceState,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  pointerX: number,
  pointerY: number,
  influence: number,
  now: number,
): number {
  const { revealRadius, revealPeak, accentRgba, sweepEnabled } = state;
  const pointerAlpha = segmentRevealAlpha(
    x1,
    y1,
    x2,
    y2,
    pointerX,
    pointerY,
    revealRadius,
    revealPeak,
    influence,
    accentRgba.a,
  );

  if (!sweepEnabled) {
    return pointerAlpha;
  }

  const midX = (x1 + x2) * 0.5;
  const midY = (y1 + y2) * 0.5;
  const pageX = midX + state.rect.left + window.scrollX;
  const pageY = midY + state.rect.top + window.scrollY;
  let sweepAlpha = segmentSweepAlpha(
    pageX,
    pageY,
    now,
    revealRadius,
    revealPeak,
    accentRgba.a,
  );
  sweepAlpha = attenuateSweepForCursor(
    sweepAlpha,
    midX,
    midY,
    pointerX,
    pointerY,
    pointerAlpha,
    revealRadius,
    revealPeak,
    accentRgba.a,
  );

  return combineRevealAlphas(pointerAlpha, sweepAlpha, revealPeak, accentRgba.a);
}

function strokeIfVisible(
  ctx: CanvasRenderingContext2D,
  accentRgba: Rgba,
  alpha: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
): void {
  if (alpha < ALPHA_CUTOFF) return;
  ctx.strokeStyle = rgbaToCss({ ...accentRgba, a: alpha });
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function drawSurfaceGrid(state: GridSurfaceState, now: number): void {
  const { ctx, width, height, cellW, cellH, sweepEnabled } = state;
  const rect = state.rect;
  const pointerX = globalPointer.smoothX - rect.left;
  const pointerY = globalPointer.smoothY - rect.top;
  const influence = pointerEnabled ? globalPointer.influence : 0;

  const sweepLive = sweepEnabled && pageSweepHasVisiblePass(now);
  const pointerLive = influence > 0.001;
  const visible = isRectVisible(rect);

  if (!visible) {
    if (state.painted) {
      ctx.clearRect(0, 0, width, height);
      state.painted = false;
    }
    return;
  }

  const visTop = Math.max(0, -rect.top - VIEWPORT_PAD);
  const visBottom = Math.min(height, window.innerHeight - rect.top + VIEWPORT_PAD);

  ctx.clearRect(0, 0, width, height);

  if (!pointerLive && !sweepLive) {
    state.painted = false;
    return;
  }

  ctx.lineWidth = 1;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowBlur = 0;

  let drawTop = visTop;
  let drawBottom = visBottom;
  let drawLeft = 0;
  let drawRight = width;

  if (pointerLive && !sweepLive) {
    drawTop = Math.max(visTop, pointerY - state.revealRadius - LINE_STEP);
    drawBottom = Math.min(visBottom, pointerY + state.revealRadius + LINE_STEP);
    drawLeft = Math.max(0, pointerX - state.revealRadius - LINE_STEP);
    drawRight = Math.min(width, pointerX + state.revealRadius + LINE_STEP);
  }

  const centerX = layoutCenterX();
  const docTop = rect.top + window.scrollY;

  const nMin = Math.floor((rect.left + drawLeft - centerX) / cellW) - 1;
  const nMax = Math.ceil((rect.left + drawRight - centerX) / cellW) + 1;

  for (let n = nMin; n <= nMax; n++) {
    const x = centerX + n * cellW - rect.left;
    if (x < drawLeft - 1 || x > drawRight + 1) continue;
    for (let y = drawTop; y < drawBottom; y += LINE_STEP) {
      const y2 = Math.min(y + LINE_STEP, drawBottom);
      const alpha = segmentCombinedAlpha(state, x, y, x, y2, pointerX, pointerY, influence, now);
      strokeIfVisible(ctx, state.accentRgba, alpha, x, y, x, y2);
    }
  }

  const mMin = Math.floor((docTop + drawTop) / cellH) - 1;
  const mMax = Math.ceil((docTop + drawBottom) / cellH) + 1;

  for (let m = mMin; m <= mMax; m++) {
    const y = m * cellH - docTop;
    if (y < drawTop - 1 || y > drawBottom + 1) continue;
    for (let x = drawLeft; x < drawRight; x += LINE_STEP) {
      const x2 = Math.min(x + LINE_STEP, drawRight);
      const alpha = segmentCombinedAlpha(state, x, y, x2, y, pointerX, pointerY, influence, now);
      strokeIfVisible(ctx, state.accentRgba, alpha, x, y, x2, y);
    }
  }

  state.painted = true;
}

function stepGlobalPointer(): boolean {
  if (!pointerEnabled) {
    globalPointer.influence = 0;
    return false;
  }

  const targetActive = globalPointer.active ? MAX_INFLUENCE : 0;
  globalPointer.influence += (targetActive - globalPointer.influence) * INFLUENCE_SMOOTH;

  let moved = false;
  if (globalPointer.active) {
    globalPointer.smoothX +=
      (globalPointer.clientX - globalPointer.smoothX) * POINTER_SMOOTH;
    globalPointer.smoothY +=
      (globalPointer.clientY - globalPointer.smoothY) * POINTER_SMOOTH;
    moved = true;
  } else if (globalPointer.influence > 0.005) {
    moved = true;
  } else if (globalPointer.influence > 0) {
    globalPointer.influence = 0;
    moved = true;
  }

  return moved || globalPointer.active || globalPointer.influence > 0.008;
}

function hasPageSweepSurface(): boolean {
  for (const state of surfaces) {
    if (state.sweepEnabled) return true;
  }
  return false;
}

function stepSweepSurfaces(now: number): boolean {
  if (!hasPageSweepSurface()) return false;
  return tickPageSweep(now);
}

function frame(): void {
  rafId = 0;
  if (disabled || surfaces.size === 0) {
    running = false;
    return;
  }

  const now = performance.now();
  const pointerAnimating = stepGlobalPointer();
  const sweepAnimating = stepSweepSurfaces(now);
  const animating = pointerAnimating || sweepAnimating;

  for (const state of surfaces) {
    refreshSurfaceRect(state);
    const visible = isRectVisible(state.rect);
    const sweepLive = state.sweepEnabled && pageSweepHasVisiblePass(now);
    const idleClear = visible && state.painted && !pointerAnimating && !sweepLive;
    const needsDraw =
      state.dirty ||
      idleClear ||
      (visible && (pointerAnimating || sweepLive)) ||
      (!visible && state.painted);

    if (needsDraw) {
      drawSurfaceGrid(state, now);
      state.dirty = false;
    }
  }

  if (animating) {
    scheduleFrame();
  } else {
    running = false;
  }
}

function scheduleFrame(): void {
  if (rafId !== 0) return;
  rafId = window.requestAnimationFrame(frame);
}

function ensureRunning(): void {
  if (running || disabled) return;
  running = true;
  scheduleFrame();
}

function isPointOverAnySurface(clientX: number, clientY: number): boolean {
  for (const state of surfaces) {
    const rect = state.rect.width ? state.rect : refreshSurfaceRect(state);
    if (
      clientX >= rect.left &&
      clientX <= rect.right &&
      clientY >= rect.top &&
      clientY <= rect.bottom
    ) {
      return true;
    }
  }
  return false;
}

function onPointerMove(event: PointerEvent): void {
  if (disabled || surfaces.size === 0 || !pointerEnabled) return;
  globalPointer.clientX = event.clientX;
  globalPointer.clientY = event.clientY;
  const wasActive = globalPointer.active;
  globalPointer.active = isPointOverAnySurface(event.clientX, event.clientY);
  if (globalPointer.active && !wasActive) {
    globalPointer.smoothX = event.clientX;
    globalPointer.smoothY = event.clientY;
  }
  markVisibleDirty();
}

function onPointerLeave(): void {
  if (!pointerEnabled) return;
  globalPointer.active = false;
  markVisibleDirty();
}

function readOpaqueBackground(el: HTMLElement): Rgba | null {
  let node: HTMLElement | null = el;
  while (node) {
    const bg = parseCssColor(getComputedStyle(node).backgroundColor);
    if (bg.a >= 0.6) return bg;
    node = node.parentElement;
  }
  return parseCssColor(getComputedStyle(document.body).backgroundColor);
}

function surfaceUsesMultiplyBlend(el: HTMLElement): boolean {
  if (document.documentElement.classList.contains("dark")) return false;
  const bg = readOpaqueBackground(el);
  if (!bg) return false;
  const luminance = (0.2126 * bg.r + 0.7152 * bg.g + 0.0722 * bg.b) / 255;
  return luminance >= 0.55;
}

function syncCanvasBlend(state: GridSurfaceState): void {
  state.canvas.style.mixBlendMode = surfaceUsesMultiplyBlend(state.el)
    ? "multiply"
    : "normal";
}

function syncThemeMetrics(state: GridSurfaceState): void {
  const metrics = readRevealMetrics();
  state.cellW = metrics.cellW;
  state.cellH = metrics.cellH;
  state.accentRgba = metrics.accentRgba;
  state.revealRadius = metrics.revealRadius;
  state.revealPeak = metrics.revealPeak;
  syncCanvasBlend(state);
  state.dirty = true;
}

function attachSurface(el: HTMLElement): void {
  if (el.querySelector(`.${CANVAS_CLASS}`)) return;

  const metrics = readRevealMetrics();
  const canvas = document.createElement("canvas");
  canvas.className = CANVAS_CLASS;
  canvas.setAttribute("aria-hidden", "true");
  el.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  el.classList.add(ACTIVE_CLASS);

  const sweepEnabled = surfaceUsesPageSweep(el);
  canvas.style.mixBlendMode = surfaceUsesMultiplyBlend(el) ? "multiply" : "normal";

  const state: GridSurfaceState = {
    el,
    canvas,
    ctx,
    cellW: metrics.cellW,
    cellH: metrics.cellH,
    accentRgba: metrics.accentRgba,
    revealRadius: metrics.revealRadius,
    revealPeak: metrics.revealPeak,
    width: 0,
    height: 0,
    dpr: 1,
    dirty: true,
    painted: false,
    rect: el.getBoundingClientRect(),
    sweepEnabled,
  };

  surfaces.add(state);
  resizeSurface(state);
  drawSurfaceGrid(state, performance.now());

  if (!resizeObserver) {
    resizeObserver = new ResizeObserver(() => {
      for (const surface of surfaces) {
        resizeSurface(surface);
      }
      markVisibleDirty();
    });
  }
  resizeObserver.observe(el);

  if (sweepEnabled) {
    ensureRunning();
  }
}

function detachSurface(el: HTMLElement): void {
  for (const state of surfaces) {
    if (state.el !== el) continue;
    surfaces.delete(state);
    resizeObserver?.unobserve(el);
    state.canvas.remove();
    el.classList.remove(ACTIVE_CLASS);
    break;
  }
}

function syncSurfaces(): void {
  if (disabled) return;
  const found = new Set(
    Array.from(document.querySelectorAll<HTMLElement>(SURFACE_SELECTOR)),
  );
  for (const el of found) attachSurface(el);
  for (const state of [...surfaces]) {
    if (!found.has(state.el)) detachSurface(state.el);
  }
}

function enablePointerListeners(): void {
  document.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave);
}

function disablePointerListeners(): void {
  document.removeEventListener("pointermove", onPointerMove);
  document.removeEventListener("pointerleave", onPointerLeave);
  globalPointer.active = false;
}

function onScrollOrResize(): void {
  if (scrollRafId !== 0) return;
  scrollRafId = window.requestAnimationFrame(() => {
    scrollRafId = 0;
    const pointerLive = pointerEnabled && globalPointer.influence > 0.001;
    let sweepLive = false;
    const now = performance.now();
    for (const state of surfaces) {
      refreshSurfaceRect(state);
      if (state.sweepEnabled && pageSweepHasVisiblePass(now) && isRectVisible(state.rect)) {
        sweepLive = true;
        state.dirty = true;
      } else if (!isRectVisible(state.rect) && state.painted) {
        state.dirty = true;
      } else if (pointerLive && isRectVisible(state.rect)) {
        state.dirty = true;
      }
    }
    if (pointerLive || sweepLive || running) {
      ensureRunning();
    } else {
      for (const state of surfaces) {
        if (state.dirty) {
          drawSurfaceGrid(state, now);
          state.dirty = false;
        }
      }
    }
  });
}

function enableInteractiveGrid(): void {
  if (disabled) return;
  syncSurfaces();
  if (pointerEnabled) {
    enablePointerListeners();
  }
  scrollHandler = onScrollOrResize;
  window.addEventListener("scroll", scrollHandler, { passive: true });
  window.addEventListener("resize", scrollHandler, { passive: true });
}

function disableInteractiveGrid(): void {
  disabled = true;
  disablePointerListeners();
  if (scrollHandler) {
    window.removeEventListener("scroll", scrollHandler);
    window.removeEventListener("resize", scrollHandler);
    scrollHandler = null;
  }
  if (scrollRafId) {
    cancelAnimationFrame(scrollRafId);
    scrollRafId = 0;
  }
  for (const state of [...surfaces]) {
    detachSurface(state.el);
  }
  resetPageSweep();
  running = false;
  if (rafId) {
    cancelAnimationFrame(rafId);
    rafId = 0;
  }
}

function refreshThemeColors(): void {
  for (const state of surfaces) {
    syncThemeMetrics(state);
  }
  ensureRunning();
}

function updatePointerCapability(): void {
  const next = !isPointerInteractionDisabled();
  if (next === pointerEnabled) return;
  pointerEnabled = next;
  if (pointerEnabled) {
    enablePointerListeners();
  } else {
    disablePointerListeners();
  }
  markVisibleDirty();
}

export function initEditorialGridMagnetic(): () => void {
  if (typeof window === "undefined") return () => {};

  if (isReducedMotion()) {
    return () => {};
  }

  disabled = false;
  pointerEnabled = !isPointerInteractionDisabled();

  enableInteractiveGrid();
  requestAnimationFrame(syncSurfaces);

  mutationObserver = new MutationObserver(() => {
    syncSurfaces();
  });
  mutationObserver.observe(document.body, { childList: true, subtree: true });

  const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarseMq = window.matchMedia("(pointer: coarse)");
  const fineHoverMq = window.matchMedia("(hover: hover) and (pointer: fine)");

  const onMqChange = (): void => {
    if (isReducedMotion()) {
      disableInteractiveGrid();
    } else if (disabled) {
      disabled = false;
      pointerEnabled = !isPointerInteractionDisabled();
      enableInteractiveGrid();
    } else {
      updatePointerCapability();
    }
  };

  motionMq.addEventListener("change", onMqChange);
  coarseMq.addEventListener("change", onMqChange);
  fineHoverMq.addEventListener("change", onMqChange);

  const themeObserver = new MutationObserver(refreshThemeColors);
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "data-theme"],
  });

  return () => {
    mutationObserver?.disconnect();
    mutationObserver = null;
    themeObserver.disconnect();
    motionMq.removeEventListener("change", onMqChange);
    coarseMq.removeEventListener("change", onMqChange);
    fineHoverMq.removeEventListener("change", onMqChange);
    resizeObserver?.disconnect();
    resizeObserver = null;
    disableInteractiveGrid();
    colorProbe?.remove();
    colorProbe = null;
    sizeProbe = null;
  };
}
