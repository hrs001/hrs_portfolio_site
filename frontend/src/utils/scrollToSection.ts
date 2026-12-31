const DEFAULT_HEADER_HEIGHT_PX = 64;
const DEFAULT_SCROLL_GAP_PX = 8;
const WAIT_FOR_SECTION_TIMEOUT_MS = 10_000;
const SCROLL_SETTLE_TIMEOUT_MS = 1_200;
const SCROLL_SETTLE_POLL_MS = 32;
const ALIGN_TOLERANCE_PX = 2;
const SCROLL_KEYS = new Set([
  "ArrowUp",
  "ArrowDown",
  "PageUp",
  "PageDown",
  "Home",
  "End",
  " ",
  "Spacebar",
]);

type ProgrammaticListener = () => void;

let scrollGeneration = 0;
let programmaticAnchor: string | null = null;
const programmaticListeners = new Set<ProgrammaticListener>();

export function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

export function parseCssPx(value: string, fallback: number): number {
  const parsed = Number.parseFloat(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

export function hashToSectionId(hash: string): string {
  return hash.replace(/^#/, "").trim();
}

export function portfolioSectionHref(sectionId: string): string {
  return `/#${sectionId}`;
}

export function getProgrammaticScrollAnchor(): string | null {
  return programmaticAnchor;
}

export function subscribeProgrammaticScroll(listener: ProgrammaticListener): () => void {
  programmaticListeners.add(listener);
  return () => {
    programmaticListeners.delete(listener);
  };
}

function setProgrammaticScrollAnchor(anchor: string | null): void {
  if (programmaticAnchor === anchor) return;
  programmaticAnchor = anchor;
  programmaticListeners.forEach((listener) => listener());
}

export function getNavbarScrollOffset(): number {
  if (typeof window === "undefined" || typeof document === "undefined") {
    return DEFAULT_HEADER_HEIGHT_PX + DEFAULT_SCROLL_GAP_PX;
  }

  const header = document.querySelector("header");
  const headerHeight =
    header?.getBoundingClientRect().height ||
    parseCssPx(
      getComputedStyle(document.documentElement).getPropertyValue("--header-height"),
      DEFAULT_HEADER_HEIGHT_PX,
    );
  const gap = parseCssPx(
    getComputedStyle(document.documentElement).getPropertyValue("--space-2"),
    DEFAULT_SCROLL_GAP_PX,
  );
  return headerHeight + gap;
}

export function getTargetScrollTop(element: HTMLElement, offset = getNavbarScrollOffset()): number {
  const top = element.getBoundingClientRect().top + window.scrollY - offset;
  return Math.max(0, Math.round(top));
}

function waitForElementById(
  sectionId: string,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<HTMLElement | null> {
  const existing = document.getElementById(sectionId);
  if (existing) return Promise.resolve(existing);

  return new Promise((resolve) => {
    let settled = false;

    const finish = (element: HTMLElement | null) => {
      if (settled) return;
      settled = true;
      observer.disconnect();
      window.clearTimeout(timeoutId);
      signal?.removeEventListener("abort", onAbort);
      resolve(element);
    };

    const onAbort = () => finish(null);

    const observer = new MutationObserver(() => {
      const element = document.getElementById(sectionId);
      if (element) finish(element);
    });

    observer.observe(document.documentElement, { childList: true, subtree: true });

    const timeoutId = window.setTimeout(() => {
      finish(document.getElementById(sectionId));
    }, timeoutMs);

    if (signal?.aborted) {
      finish(null);
      return;
    }
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

async function waitForScrollSettle(
  generation: number,
  getTargetTop: () => number,
  signal?: AbortSignal,
): Promise<"settled" | "interrupted" | "timeout"> {
  const started = performance.now();
  let stableFrames = 0;
  let interrupted = false;

  const onUserInterrupt = (event: Event) => {
    if (event instanceof KeyboardEvent && !SCROLL_KEYS.has(event.key)) {
      return;
    }
    interrupted = true;
  };

  const attachId = window.setTimeout(() => {
    window.addEventListener("wheel", onUserInterrupt, { passive: true });
    window.addEventListener("touchstart", onUserInterrupt, { passive: true });
    window.addEventListener("keydown", onUserInterrupt);
  }, 80);

  try {
    while (
      generation === scrollGeneration &&
      !signal?.aborted &&
      !interrupted &&
      performance.now() - started < SCROLL_SETTLE_TIMEOUT_MS
    ) {
      await delay(SCROLL_SETTLE_POLL_MS);
      const currentY = window.scrollY;
      const target = getTargetTop();
      if (Math.abs(currentY - target) <= ALIGN_TOLERANCE_PX) {
        stableFrames += 1;
        if (stableFrames >= 2) return "settled";
      } else {
        stableFrames = 0;
      }
    }
  } finally {
    window.clearTimeout(attachId);
    window.removeEventListener("wheel", onUserInterrupt);
    window.removeEventListener("touchstart", onUserInterrupt);
    window.removeEventListener("keydown", onUserInterrupt);
  }

  if (interrupted || generation !== scrollGeneration || signal?.aborted) {
    return "interrupted";
  }
  return "timeout";
}

function jumpWindowScroll(top: number): void {
  window.scrollTo({ top, left: 0, behavior: "auto" });
}

async function animateWindowScroll(
  generation: number,
  getTargetTop: () => number,
  instant: boolean,
  signal?: AbortSignal,
): Promise<void> {
  const reduceMotion = instant || prefersReducedMotion();
  const target = getTargetTop();

  if (Math.abs(window.scrollY - target) <= ALIGN_TOLERANCE_PX) {
    jumpWindowScroll(target);
    return;
  }

  window.scrollTo({
    top: target,
    left: 0,
    behavior: reduceMotion ? "auto" : "smooth",
  });

  let settleResult: "settled" | "interrupted" | "timeout" = "settled";
  if (!reduceMotion) {
    settleResult = await waitForScrollSettle(generation, getTargetTop, signal);
  }

  if (generation !== scrollGeneration || signal?.aborted || settleResult === "interrupted") {
    return;
  }

  const settledTarget = getTargetTop();
  if (Math.abs(window.scrollY - settledTarget) > ALIGN_TOLERANCE_PX) {
    jumpWindowScroll(settledTarget);
  }
}

export async function scrollToSection(
  sectionId: string,
  signal?: AbortSignal,
): Promise<boolean> {
  if (typeof document === "undefined") return false;

  const lockAnchor = sectionId === "main-content" ? "hero" : sectionId;
  const generation = ++scrollGeneration;
  setProgrammaticScrollAnchor(lockAnchor);

  const element = await waitForElementById(sectionId, WAIT_FOR_SECTION_TIMEOUT_MS, signal);
  if (!element || signal?.aborted || generation !== scrollGeneration) {
    if (generation === scrollGeneration) {
      setProgrammaticScrollAnchor(null);
    }
    return false;
  }

  await animateWindowScroll(
    generation,
    () => {
      const current = document.getElementById(sectionId);
      return current ? getTargetScrollTop(current) : window.scrollY;
    },
    false,
    signal,
  );

  if (generation === scrollGeneration) {
    setProgrammaticScrollAnchor(null);
  }
  return !signal?.aborted;
}

export async function scrollToTop(instant = false, signal?: AbortSignal): Promise<void> {
  if (typeof window === "undefined") return;

  const generation = ++scrollGeneration;
  setProgrammaticScrollAnchor("hero");

  await animateWindowScroll(generation, () => 0, instant, signal);

  if (generation === scrollGeneration) {
    setProgrammaticScrollAnchor(null);
  }
}
