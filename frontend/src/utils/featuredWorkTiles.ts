/**
 * Pure helpers for the Achievements & Certifications expandable tile rails:
 * rank parsing from CMS strings and rail geometry.
 */

export type TileIdentifier = {
  /** Dominant figure or word(s), e.g. "50", "Winner", "Summer Analytics". */
  figure: string;
  /** Ordinal suffix set smaller beside the figure, e.g. "th". */
  suffix?: string;
  /** Small leading qualifier, e.g. "Top". */
  prefix?: string;
  /** Trailing qualifier from the CMS string, e.g. "/ 1000+ Teams". */
  qualifier?: string;
  /** "figure" stays on one line; "words" may wrap. */
  kind: "figure" | "words";
};

export function cleanText(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

const RANK_PATTERN =
  /^(?:(rank(?:ed)?|position|pos\.?|place|top)\s*[:#-]?\s*|#\s*|no\.?\s*#?\s*(?=\d))?(\d[\d,]*(?:\.\d+)?%?)(st|nd|rd|th)?(?=$|[\s/,(:–—-])(.*)$/i;

export function parseRank(rank: string | null | undefined): TileIdentifier | null {
  const text = cleanText(rank);
  if (!text) return null;

  const match = RANK_PATTERN.exec(text);
  if (!match) return { figure: text, kind: "words" };

  const [, lead, figure, suffix, rest] = match;
  // Ranges such as "1-10" read better whole.
  if (/^[-–]\d/.test(rest)) return { figure: text, kind: "words" };

  const isTop = lead?.toLowerCase() === "top";
  let qualifier = rest.replace(/^[\s,:–—-]+/, "").trim();
  // "3rd Rank" says nothing more than "3rd"; the full string stays in the accessible name.
  if (/^(rank|place|position)$/i.test(qualifier)) qualifier = "";

  return {
    figure,
    kind: "figure",
    ...(suffix ? { suffix } : {}),
    ...(isTop ? { prefix: lead } : {}),
    ...(qualifier ? { qualifier } : {}),
  };
}

/* ------------------------------------------------------------------ */
/* Geometry                                                            */
/* ------------------------------------------------------------------ */

export const RAIL_GAP = 12;
export const RAIL_HEIGHT = 288;
/** Certification tiles on desktop row layout (half of default rail height). */
export const CERTIFICATION_RAIL_HEIGHT_LAPTOP = RAIL_HEIGHT / 2;
export const MIN_RAIL_WIDTH = 600;
export const MIN_RESTING = 150;
export const MIN_COMPRESSED = 64;
export const MIN_EXPANDED = 460;

type HorizontalLayout = {
  resting: number;
  expanded: number;
  compressed: number;
  lead: number;
};

export type RailGeometry =
  | { mode: "stack" }
  | ({ mode: "row" } & HorizontalLayout)
  | ({ mode: "scroll" } & HorizontalLayout & { trackWidth: number });

const clamp = (value: number, min: number, max: number) => Math.min(Math.max(value, min), max);

function leadColumn(expanded: number): number {
  return Math.round(clamp(expanded * 0.38, 184, 300));
}

/** Expanded width is sized to the visible rail viewport, not the full tile track. */
function expandedWidth(viewportWidth: number): number {
  const maxExpanded = Math.min(840, viewportWidth - 24);
  return Math.floor(clamp(Math.max(MIN_EXPANDED, viewportWidth * 0.58), MIN_EXPANDED, maxExpanded));
}

export function isHorizontalRailGeometry(
  geometry: RailGeometry,
): geometry is Extract<RailGeometry, { mode: "row" } | { mode: "scroll" }> {
  return geometry.mode === "row" || geometry.mode === "scroll";
}

export function computeRailGeometry(width: number, count: number): RailGeometry {
  if (count < 1 || width < MIN_RAIL_WIDTH) return { mode: "stack" };

  const gaps = RAIL_GAP * Math.max(0, count - 1);
  const available = width - gaps;

  if (count === 1) {
    const resting = Math.round(available * 0.4);
    const expanded = Math.min(available, 860);
    return {
      mode: "row",
      resting,
      expanded,
      compressed: resting,
      lead: leadColumn(expanded),
    };
  }

  const restingShare = available / count;
  const maxExpandedInViewport = available - MIN_COMPRESSED * (count - 1);
  const fitsComfortably =
    restingShare >= MIN_RESTING && maxExpandedInViewport >= MIN_EXPANDED;

  const expanded = expandedWidth(width);
  const lead = leadColumn(expanded);

  if (fitsComfortably) {
    const target = clamp(restingShare * 1.9, available * 0.52, Math.min(available * 0.7, 840));
    const expandedInRow = Math.floor(
      clamp(Math.max(target, MIN_EXPANDED), MIN_EXPANDED, maxExpandedInViewport),
    );
    const compressed = (available - expandedInRow) / (count - 1);
    return {
      mode: "row",
      resting: restingShare,
      expanded: expandedInRow,
      compressed,
      lead: leadColumn(expandedInRow),
    };
  }

  const trackWidth = count * MIN_RESTING + gaps;
  return {
    mode: "scroll",
    resting: MIN_RESTING,
    expanded,
    compressed: MIN_COMPRESSED,
    lead,
    trackWidth,
  };
}

/* ------------------------------------------------------------------ */
/* Type fitting                                                        */
/* ------------------------------------------------------------------ */

/** Advance width of text set in the display serif, in em. */
export type MeasureEm = (text: string) => number;

function charWidth(char: string): number {
  if (/[0-9]/.test(char)) return 0.6;
  if (/[iljI.,'|!:;]/.test(char)) return 0.32;
  if (/[tfr ()/-]/.test(char)) return 0.38;
  if (/[mwMW%@]/.test(char)) return 0.92;
  if (/[A-Z&]/.test(char)) return 0.76;
  return 0.56;
}

export const estimateEm: MeasureEm = (text) => {
  let total = 0;
  for (const char of text) total += charWidth(char);
  return total;
};

function identifierEm(identifier: TileIdentifier, measure: MeasureEm = estimateEm): number {
  let em = measure(identifier.figure);
  if (identifier.suffix) em += measure(identifier.suffix) * 0.4 + 0.04;
  if (identifier.prefix) em += measure(identifier.prefix) * 0.4 + 0.08;
  return em;
}

function wrap(words: number[], space: number, maxEm: number) {
  let lines = 1;
  let current = 0;
  let widest = 0;
  for (const word of words) {
    const next = current ? current + space + word : word;
    if (current && next > maxEm) {
      widest = Math.max(widest, current);
      lines += 1;
      current = word;
    } else {
      current = next;
    }
  }
  return { lines, widest: Math.max(widest, current) };
}

const splitWords = (text: string, measure: MeasureEm) => text.split(/\s+/).map(measure);

/** Largest font size (px) at which the identifier fits the given box. */
export function fitIdentifier(
  identifier: TileIdentifier,
  box: { width: number; height: number; max: number; min?: number; maxLines?: number },
  measure: MeasureEm = estimateEm,
): number {
  const { width, height, max, min = 14, maxLines = 3 } = box;
  if (identifier.kind === "figure") {
    return Math.floor(clamp(Math.min(width / identifierEm(identifier, measure), height), min, max));
  }

  const words = splitWords(identifier.figure, measure);
  const space = measure(" ");
  let size = Math.floor(Math.min(max, width / Math.max(...words, 1), height / 1.1));
  while (size > min) {
    const { lines } = wrap(words, space, width / size);
    if (lines <= maxLines && lines * size * 1.1 <= height) break;
    size -= 1;
  }
  return Math.max(size, min);
}

/** Width in px of the tightest balanced wrap of a phrase at a font size. */
export function balancedWidth(
  text: string,
  size: number,
  maxWidth: number,
  measure: MeasureEm = estimateEm,
): number {
  const words = splitWords(text, measure);
  const space = measure(" ");
  let high = maxWidth / size;
  const { lines } = wrap(words, space, high);
  let low = Math.max(...words);
  if (low >= high) return maxWidth;
  for (let i = 0; i < 12; i += 1) {
    const mid = (low + high) / 2;
    if (wrap(words, space, mid).lines > lines) low = mid;
    else high = mid;
  }
  return Math.min(maxWidth, Math.ceil(high * size) + 4);
}

/** Identifiers of the same kind share one size so the rail reads evenly. */
export function harmonizeSizes(identifiers: TileIdentifier[], sizes: number[]): number[] {
  return sizes.map((size, index) => {
    const peers = sizes.filter((_, i) => identifiers[i].kind === identifiers[index].kind);
    return Math.floor(Math.min(size, Math.min(...peers) * 1.2));
  });
}
