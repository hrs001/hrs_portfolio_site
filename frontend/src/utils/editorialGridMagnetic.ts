/**
 * Terracotta cursor glow + line illumination for `.editorialGridSurface` decorative grids.
 * Vanilla rAF driver — no React re-renders on pointer move.
 */

import "@/styles/editorialGrid.module.css";

/** Composed CSS-module surfaces export hashed classes like `_editorialGridSurface_*`. */
const SURFACE_SELECTOR = '[class*="editorialGridSurface"]';
const CANVAS_CLASS = "editorialGridMagneticCanvas";
const MAGNETIC_CLASS = "editorialGridSurface--magnetic";

const CELL_W_VAR = "--editorial-grid-cell-width";
const CELL_H_VAR = "--editorial-grid-cell-height";
const GRID_COLOR_VAR = "--editorial-grid-color";
const GRID_OPACITY_VAR = "--editorial-grid-opacity";
const GLOW_COLOR_VAR = "--editorial-grid-glow-color";
const GLOW_RADIUS_VAR = "--editorial-grid-glow-radius";
const GLOW_PEAK_VAR = "--editorial-grid-glow-peak";
const LINE_GLOW_RADIUS_VAR = "--editorial-grid-line-glow-radius";
const LINE_GLOW_BOOST_VAR = "--editorial-grid-line-glow-boost";

const MAX_INFLUENCE = 1;
const LINE_STEP = 8;
const POINTER_SMOOTH = 0.26;
const INFLUENCE_SMOOTH = 0.16;

let running = false;
let disabled = false;
let rafId = 0;
let colorProbe: HTMLDivElement | null = null;

type Rgba = { r: number; g: number; b: number; a: number };

type PointerState = {
  x: number;
  y: number;
  active: boolean;
};

type GridSurfaceState = {
  el: HTMLElement;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  pointer: PointerState;
  smoothX: number;
  smoothY: number;
  influence: number;
  lineColor: string;
  lineRgba: Rgba;
  glowRgba: Rgba;
  glowRadius: number;
  glowPeak: number;
  lineGlowRadius: number;
  lineGlowBoost: number;
  cellW: number;
  cellH: number;
  width: number;
  height: number;
  dpr: number;
  dirty: boolean;
};

const surfaces = new Set<GridSurfaceState>();
let resizeObserver: ResizeObserver | null = null;
let mutationObserver: MutationObserver | null = null;

function isInteractionDisabled(): boolean {
  return (
    window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
    window.matchMedia("(pointer: coarse)").matches ||
    !window.matchMedia("(hover: hover) and (pointer: fine)").matches
  );
}

function ensureColorProbe(): HTMLDivElement {
  if (!colorProbe) {
    colorProbe = document.createElement("div");
    colorProbe.style.position = "absolute";
    colorProbe.style.pointerEvents = "none";
    colorProbe.style.visibility = "hidden";
    document.body.appendChild(colorProbe);
  }
  return colorProbe;
}

function parseCssColor(cssColor: string): Rgba {
  const probe = ensureColorProbe();
  probe.style.color = cssColor;
  const computed = getComputedStyle(probe).color;
  const match = computed.match(
    /rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/,
  );
  if (!match) {
    return { r: 217, g: 119, b: 87, a: 1 };
  }
  return {
    r: Number(match[1]),
    g: Number(match[2]),
    b: Number(match[3]),
    a: match[4] !== undefined ? Number(match[4]) : 1,
  };
}

function rgbaToCss({ r, g, b, a }: Rgba): string {
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${a})`;
}

function mixRgba(base: Rgba, accent: Rgba, t: number): Rgba {
  const clamped = Math.max(0, Math.min(1, t));
  return {
    r: base.r + (accent.r - base.r) * clamped,
    g: base.g + (accent.g - base.g) * clamped,
    b: base.b + (accent.b - base.b) * clamped,
    a: base.a + (accent.a - base.a) * clamped,
  };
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

function resolveLineColor(el: HTMLElement): string {
  const styles = getComputedStyle(el);
  const gridColor = styles.getPropertyValue(GRID_COLOR_VAR).trim() || "currentColor";
  const gridOpacity = styles.getPropertyValue(GRID_OPACITY_VAR).trim() || "11%";
  const probe = ensureColorProbe();
  probe.style.color = `color-mix(in srgb, ${gridColor} ${gridOpacity}, transparent)`;
  const resolved = getComputedStyle(probe).color;
  if (!resolved || resolved === "rgba(0, 0, 0, 0)") {
    return getComputedStyle(el).color;
  }
  return resolved;
}

function resolveGlowColor(): string {
  const root = getComputedStyle(document.documentElement);
  const glowColor = root.getPropertyValue(GLOW_COLOR_VAR).trim() || "var(--primitive-terracotta)";
  const peak = root.getPropertyValue(GLOW_PEAK_VAR).trim() || "11%";
  const probe = ensureColorProbe();
  probe.style.color = `color-mix(in srgb, ${glowColor} ${peak}, transparent)`;
  return getComputedStyle(probe).color;
}

function readGridMetrics(el: HTMLElement): {
  cellW: number;
  cellH: number;
  lineColor: string;
  glowRadius: number;
  glowPeak: number;
  lineGlowRadius: number;
  lineGlowBoost: number;
} {
  const root = getComputedStyle(document.documentElement);
  const cellW = parseLengthPx(root.getPropertyValue(CELL_W_VAR), 40);
  const cellH = parseLengthPx(root.getPropertyValue(CELL_H_VAR), 75);
  const glowRadius = parseLengthPx(root.getPropertyValue(GLOW_RADIUS_VAR), 240);
  const glowPeak = parsePercent(root.getPropertyValue(GLOW_PEAK_VAR), 0.11);
  const lineGlowRadius = parseLengthPx(root.getPropertyValue(LINE_GLOW_RADIUS_VAR), 200);
  const lineGlowBoost = parsePercent(root.getPropertyValue(LINE_GLOW_BOOST_VAR), 0.72);
  return {
    cellW,
    cellH,
    lineColor: resolveLineColor(el),
    glowRadius,
    glowPeak,
    lineGlowRadius,
    lineGlowBoost,
  };
}

function resizeSurface(state: GridSurfaceState): void {
  const rect = state.el.getBoundingClientRect();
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
}

function lineGlowFalloff(
  px: number,
  py: number,
  cx: number,
  cy: number,
  radius: number,
  influence: number,
): number {
  if (influence <= 0.001) return 0;
  const distance = Math.hypot(cx - px, cy - py);
  if (distance >= radius) return 0;
  const t = 1 - distance / radius;
  return t * t * influence;
}

function drawBaseGrid(state: GridSurfaceState, cx: number, cy: number, influence: number): void {
  const { ctx, width, height, cellW, cellH, lineColor, lineRgba, glowRgba, lineGlowRadius, lineGlowBoost } =
    state;

  ctx.lineWidth = 1;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const centerX = width / 2;
  const startX = centerX - Math.ceil(width / 2 / cellW) * cellW;

  const strokeSegment = (x1: number, y1: number, x2: number, y2: number): void => {
    const midX = (x1 + x2) / 2;
    const midY = (y1 + y2) / 2;
    const falloff = lineGlowFalloff(midX, midY, cx, cy, lineGlowRadius, influence);
    const boost = falloff * lineGlowBoost;
    if (boost > 0.004) {
      const mixed = mixRgba(lineRgba, glowRgba, boost);
      ctx.strokeStyle = rgbaToCss(mixed);
    } else {
      ctx.strokeStyle = lineColor;
    }
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  };

  for (let x = startX; x <= width + cellW; x += cellW) {
    for (let y = 0; y < height; y += LINE_STEP) {
      const y2 = Math.min(y + LINE_STEP, height);
      strokeSegment(x, y, x, y2);
    }
    if (height > 0) {
      strokeSegment(x, height - 1, x, height);
    }
  }

  for (let y = 0; y <= height + cellH; y += cellH) {
    for (let x = 0; x < width; x += LINE_STEP) {
      const x2 = Math.min(x + LINE_STEP, width);
      strokeSegment(x, y, x2, y);
    }
    if (width > 0) {
      strokeSegment(width - 1, y, width, y);
    }
  }
}

function drawTerracottaGlow(state: GridSurfaceState): void {
  const { ctx, width, height, smoothX: cx, smoothY: cy, influence, glowRgba, glowRadius, glowPeak } =
    state;
  if (influence <= 0.02) return;

  const peakAlpha = glowRgba.a > 0 ? glowRgba.a : glowPeak;
  const { r, g, b } = glowRgba;

  const gradient = ctx.createRadialGradient(cx, cy, 0, cx, cy, glowRadius);
  gradient.addColorStop(0, `rgba(${r}, ${g}, ${b}, ${peakAlpha * 0.95 * influence})`);
  gradient.addColorStop(0.28, `rgba(${r}, ${g}, ${b}, ${peakAlpha * 0.42 * influence})`);
  gradient.addColorStop(0.58, `rgba(${r}, ${g}, ${b}, ${peakAlpha * 0.12 * influence})`);
  gradient.addColorStop(1, `rgba(${r}, ${g}, ${b}, 0)`);

  ctx.save();
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, width, height);
  ctx.restore();
}

function drawGrid(state: GridSurfaceState): void {
  const { ctx, width, height } = state;
  const cx = state.smoothX;
  const cy = state.smoothY;
  const influence = state.influence;

  ctx.clearRect(0, 0, width, height);

  if (influence > 0.02 && state.pointer.active) {
    drawTerracottaGlow(state);
  }

  drawBaseGrid(state, cx, cy, influence);
}

function stepSurface(state: GridSurfaceState): boolean {
  const targetActive = state.pointer.active ? MAX_INFLUENCE : 0;
  state.influence += (targetActive - state.influence) * INFLUENCE_SMOOTH;

  if (state.pointer.active) {
    state.smoothX += (state.pointer.x - state.smoothX) * POINTER_SMOOTH;
    state.smoothY += (state.pointer.y - state.smoothY) * POINTER_SMOOTH;
    state.dirty = true;
  } else if (state.influence > 0.005) {
    state.dirty = true;
  } else if (state.influence > 0) {
    state.influence = 0;
    state.dirty = true;
  }

  const animating = state.dirty || state.influence > 0.008 || state.pointer.active;
  if (state.dirty) {
    drawGrid(state);
    state.dirty = false;
  }
  return animating;
}

function frame(): void {
  rafId = 0;
  if (disabled || surfaces.size === 0) {
    running = false;
    return;
  }

  let anyAnimating = false;
  for (const state of surfaces) {
    if (stepSurface(state)) anyAnimating = true;
  }

  if (anyAnimating) {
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

function onPointerMove(event: PointerEvent): void {
  if (disabled || surfaces.size === 0) return;
  let anyActive = false;
  for (const state of surfaces) {
    const rect = state.el.getBoundingClientRect();
    const inside =
      event.clientX >= rect.left &&
      event.clientX <= rect.right &&
      event.clientY >= rect.top &&
      event.clientY <= rect.bottom;
    if (inside) {
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (!state.pointer.active) {
        state.smoothX = x;
        state.smoothY = y;
      }
      state.pointer = { x, y, active: true };
      anyActive = true;
    } else {
      state.pointer.active = false;
    }
  }
  if (anyActive) ensureRunning();
}

function onPointerLeave(): void {
  for (const state of surfaces) {
    state.pointer.active = false;
  }
  ensureRunning();
}

function syncThemeMetrics(state: GridSurfaceState): void {
  const metrics = readGridMetrics(state.el);
  state.cellW = metrics.cellW;
  state.cellH = metrics.cellH;
  state.lineColor = metrics.lineColor;
  state.lineRgba = parseCssColor(metrics.lineColor);
  state.glowRgba = parseCssColor(resolveGlowColor());
  state.glowRadius = metrics.glowRadius;
  state.glowPeak = metrics.glowPeak;
  state.lineGlowRadius = metrics.lineGlowRadius;
  state.lineGlowBoost = metrics.lineGlowBoost;
  state.dirty = true;
}

function attachSurface(el: HTMLElement): void {
  if (el.querySelector(`.${CANVAS_CLASS}`)) return;

  const metrics = readGridMetrics(el);
  const canvas = document.createElement("canvas");
  canvas.className = CANVAS_CLASS;
  canvas.setAttribute("aria-hidden", "true");
  Object.assign(canvas.style, {
    position: "absolute",
    inset: "0",
    width: "100%",
    height: "100%",
    zIndex: "-1",
    pointerEvents: "none",
    display: "block",
  });
  el.appendChild(canvas);

  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  el.classList.add(MAGNETIC_CLASS);

  const state: GridSurfaceState = {
    el,
    canvas,
    ctx,
    pointer: { x: 0, y: 0, active: false },
    smoothX: 0,
    smoothY: 0,
    influence: 0,
    lineColor: metrics.lineColor,
    lineRgba: parseCssColor(metrics.lineColor),
    glowRgba: parseCssColor(resolveGlowColor()),
    glowRadius: metrics.glowRadius,
    glowPeak: metrics.glowPeak,
    lineGlowRadius: metrics.lineGlowRadius,
    lineGlowBoost: metrics.lineGlowBoost,
    cellW: metrics.cellW,
    cellH: metrics.cellH,
    width: 0,
    height: 0,
    dpr: 1,
    dirty: true,
  };

  surfaces.add(state);
  resizeSurface(state);
  drawGrid(state);

  if (!resizeObserver) {
    resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        for (const surface of surfaces) {
          if (surface.el === entry.target) {
            syncThemeMetrics(surface);
            resizeSurface(surface);
            ensureRunning();
          }
        }
      }
    });
  }
  resizeObserver.observe(el);
}

function detachSurface(el: HTMLElement): void {
  for (const state of surfaces) {
    if (state.el !== el) continue;
    surfaces.delete(state);
    resizeObserver?.unobserve(el);
    state.canvas.remove();
    el.classList.remove(MAGNETIC_CLASS);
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

function enableMagnetic(): void {
  if (disabled) return;
  if (isInteractionDisabled()) return;
  syncSurfaces();
  document.addEventListener("pointermove", onPointerMove, { passive: true });
  document.addEventListener("pointerleave", onPointerLeave);
}

function disableMagnetic(): void {
  disabled = true;
  document.removeEventListener("pointermove", onPointerMove);
  document.removeEventListener("pointerleave", onPointerLeave);
  for (const state of [...surfaces]) {
    detachSurface(state.el);
  }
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

export function initEditorialGridMagnetic(): () => void {
  if (typeof window === "undefined") return () => {};

  disabled = false;

  if (isInteractionDisabled()) {
    return () => {};
  }

  enableMagnetic();
  requestAnimationFrame(() => {
    syncSurfaces();
  });

  mutationObserver = new MutationObserver(() => {
    syncSurfaces();
  });
  mutationObserver.observe(document.body, { childList: true, subtree: true });

  const motionMq = window.matchMedia("(prefers-reduced-motion: reduce)");
  const coarseMq = window.matchMedia("(pointer: coarse)");
  const fineHoverMq = window.matchMedia("(hover: hover) and (pointer: fine)");

  const onMqChange = (): void => {
    if (isInteractionDisabled()) {
      disableMagnetic();
    } else if (disabled) {
      disabled = false;
      enableMagnetic();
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
    disableMagnetic();
    colorProbe?.remove();
    colorProbe = null;
  };
}