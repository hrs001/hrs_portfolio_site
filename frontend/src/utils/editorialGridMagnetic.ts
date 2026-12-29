/**
 * Subtle magnetic cursor distortion for `.editorialGridSurface` decorative grids.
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

const ATTRACT_RADIUS = 150;
const MAX_INFLUENCE = 1;
const MAX_DISPLACE_PX = 12;
const DISPLACE_INFLUENCE = 0.38;
const LINE_STEP = 6;
const POINTER_SMOOTH = 0.28;
const INFLUENCE_SMOOTH = 0.18;
/** Accent disc at the pointer (hidden by default; displacement tracking unchanged). */
const SHOW_POINTER_ACCENT_DISC = false;

let running = false;
let disabled = false;
let rafId = 0;
let colorProbe: HTMLDivElement | null = null;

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

function resolveAccentColor(): string {
  if (!colorProbe) {
    colorProbe = document.createElement("div");
    colorProbe.style.position = "absolute";
    colorProbe.style.pointerEvents = "none";
    colorProbe.style.visibility = "hidden";
    document.body.appendChild(colorProbe);
  }
  colorProbe.style.color = "var(--color-timeline-rail)";
  return getComputedStyle(colorProbe).color || "rgb(194, 65, 12)";
}

function resolveLineColor(el: HTMLElement): string {
  const styles = getComputedStyle(el);
  const gridColor = styles.getPropertyValue(GRID_COLOR_VAR).trim() || "currentColor";
  const gridOpacity = styles.getPropertyValue(GRID_OPACITY_VAR).trim() || "11%";
  if (!colorProbe) {
    colorProbe = document.createElement("div");
    colorProbe.style.position = "absolute";
    colorProbe.style.pointerEvents = "none";
    colorProbe.style.visibility = "hidden";
    document.body.appendChild(colorProbe);
  }
  colorProbe.style.color = `color-mix(in srgb, ${gridColor} ${gridOpacity}, transparent)`;
  const resolved = getComputedStyle(colorProbe).color;
  if (!resolved || resolved === "rgba(0, 0, 0, 0)") {
    return getComputedStyle(el).color;
  }
  return resolved;
}

function readGridMetrics(el: HTMLElement): { cellW: number; cellH: number; lineColor: string } {
  const root = getComputedStyle(document.documentElement);
  const cellW = parseFloat(root.getPropertyValue(CELL_W_VAR)) || 32;
  const cellH = parseFloat(root.getPropertyValue(CELL_H_VAR)) || 60;
  return { cellW, cellH, lineColor: resolveLineColor(el) };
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

function lineDisplacement(
  px: number,
  py: number,
  cx: number,
  cy: number,
  influence: number,
  axis: "x" | "y",
): number {
  if (influence <= 0.001) return 0;
  const dx = cx - px;
  const dy = cy - py;
  const distance = Math.hypot(dx, dy);
  if (distance >= ATTRACT_RADIUS) return 0;
  const falloff = (1 - distance / ATTRACT_RADIUS) ** 2;
  const strength = falloff * influence * DISPLACE_INFLUENCE;
  const component = axis === "x" ? dx : dy;
  const raw = component * strength;
  const cap = MAX_DISPLACE_PX * falloff * influence;
  return Math.sign(raw) * Math.min(Math.abs(raw), cap);
}

function drawGrid(state: GridSurfaceState): void {
  const { ctx, width, height, cellW, cellH, lineColor } = state;
  const cx = state.smoothX;
  const cy = state.smoothY;
  const influence = state.influence;

  ctx.clearRect(0, 0, width, height);

  if (SHOW_POINTER_ACCENT_DISC && influence > 0.02 && state.pointer.active) {
    const accent = resolveAccentColor();
    ctx.save();
    ctx.globalAlpha = 0.14 * influence;
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(cx, cy, ATTRACT_RADIUS * 0.55, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  ctx.strokeStyle = lineColor;
  ctx.lineWidth = 1;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  const centerX = width / 2;
  const startX = centerX - Math.ceil(width / 2 / cellW) * cellW;
  for (let x = startX; x <= width + cellW; x += cellW) {
    ctx.beginPath();
    let moved = false;
    for (let y = 0; y <= height; y += LINE_STEP) {
      const ox = lineDisplacement(x, y, cx, cy, influence, "x");
      const drawX = x + ox;
      if (!moved) {
        ctx.moveTo(drawX, y);
        moved = true;
      } else {
        ctx.lineTo(drawX, y);
      }
    }
    ctx.stroke();
  }

  for (let y = 0; y <= height + cellH; y += cellH) {
    ctx.beginPath();
    let moved = false;
    for (let x = 0; x <= width; x += LINE_STEP) {
      const oy = lineDisplacement(x, y, cx, cy, influence, "y");
      const drawY = y + oy;
      if (!moved) {
        ctx.moveTo(x, drawY);
        moved = true;
      } else {
        ctx.lineTo(x, drawY);
      }
    }
    ctx.stroke();
  }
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

function attachSurface(el: HTMLElement): void {
  if (el.querySelector(`.${CANVAS_CLASS}`)) return;

  const { cellW, cellH, lineColor } = readGridMetrics(el);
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
    lineColor,
    cellW,
    cellH,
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
        for (const state of surfaces) {
          if (state.el === entry.target) {
            const metrics = readGridMetrics(state.el);
            state.cellW = metrics.cellW;
            state.cellH = metrics.cellH;
            state.lineColor = metrics.lineColor;
            resizeSurface(state);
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
    state.lineColor = resolveLineColor(state.el);
    state.dirty = true;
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