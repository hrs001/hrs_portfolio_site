import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FocusEvent,
  type KeyboardEvent,
  type MouseEvent,
  type PointerEvent,
  type ReactNode,
} from "react";
import { HorizontalScroll } from "@/components/shared/HorizontalScroll";
import { useMediaQuery } from "@/hooks/useMediaQuery";
import {
  balancedWidth,
  computeRailGeometry,
  estimateEm,
  fitIdentifier,
  harmonizeSizes,
  isHorizontalRailGeometry,
  CERTIFICATION_RAIL_HEIGHT_LAPTOP,
  RAIL_GAP,
  RAIL_HEIGHT,
  type MeasureEm,
  type TileIdentifier,
} from "@/utils/featuredWorkTiles";
import styles from "./ExpandableTileRail.module.css";

export type ExpandableTileItem = {
  id: string;
  accessibleName: string;
  identifier: TileIdentifier;
  title?: string | null;
  details: ReactNode | null;
};

type ExpandableTileRailProps = {
  items: ExpandableTileItem[];
  label: string;
  variant: "achievement" | "certification";
};

const HOVER_QUERY = "(hover: hover) and (pointer: fine)";
const LAPTOP_QUERY = "(min-width: 1024px)";
const BORDER = 2;

const useIsomorphicLayoutEffect = typeof window !== "undefined" ? useLayoutEffect : useEffect;

const px = (value: number) => `${Math.round(value)}px`;

function isFocusVisible(element: Element): boolean {
  try {
    return element.matches(":focus-visible");
  } catch {
    return true;
  }
}

function createMeasurer(): MeasureEm {
  const context = document.createElement("canvas").getContext("2d");
  if (!context) return estimateEm;
  context.font = '600 100px "Playfair Display", ui-serif, serif';
  const cache = new Map<string, number>();
  return (text) => {
    let em = cache.get(text);
    if (em === undefined) {
      // Small allowance for lining figures, which canvas does not apply.
      em = (context.measureText(text).width / 100) * (/\d/.test(text) ? 1.08 : 1.02);
      cache.set(text, em);
    }
    return em;
  };
}

function useDisplayMeasurer(): MeasureEm {
  const [measure, setMeasure] = useState<MeasureEm>(() => estimateEm);
  useEffect(() => {
    let cancelled = false;
    const ready = document.fonts?.load('600 100px "Playfair Display"') ?? Promise.resolve();
    ready
      .catch(() => undefined)
      .then(() => {
        if (!cancelled) setMeasure(() => createMeasurer());
      });
    return () => {
      cancelled = true;
    };
  }, []);
  return measure;
}

function DetailsScroller({
  active,
  labelledBy,
  children,
}: {
  active: boolean;
  labelledBy: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [scrollable, setScrollable] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || !active) return;
    const measure = () => setScrollable(element.scrollHeight > element.clientHeight + 1);
    measure();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [active]);

  const focusable = active && scrollable;
  return (
    <div
      ref={ref}
      className={styles.scroller}
      tabIndex={focusable ? 0 : undefined}
      role={focusable ? "group" : undefined}
      aria-labelledby={focusable ? labelledBy : undefined}
    >
      <div className={styles.detailsInner}>{children}</div>
    </div>
  );
}

export function ExpandableTileRail({ items, label, variant }: ExpandableTileRailProps) {
  const reactId = useId();
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollHostRef = useRef<HTMLDivElement>(null);
  const railRef = useRef<HTMLUListElement>(null);
  const triggers = useRef(new Map<string, HTMLButtonElement>());
  const tileRefs = useRef(new Map<string, HTMLLIElement>());

  const [width, setWidth] = useState(() =>
    typeof window !== "undefined" ? Math.min(window.innerWidth - 48, 1184) : 1184,
  );
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const hoverCapable = useMediaQuery(HOVER_QUERY, true);
  const laptopUp = useMediaQuery(LAPTOP_QUERY, false);
  const railHeight =
    variant === "certification" && laptopUp ? CERTIFICATION_RAIL_HEIGHT_LAPTOP : RAIL_HEIGHT;

  /** Tile that currently holds keyboard focus. */
  const keyboardId = useRef<string | null>(null);
  /** Tile currently under a mouse pointer. */
  const hoverId = useRef<string | null>(null);
  /** Tile dismissed with Escape while hovered; stays shut until the pointer moves on. */
  const dismissedId = useRef<string | null>(null);
  const pointerDown = useRef(false);
  const pointerType = useRef<string>("mouse");
  const suppressFocus = useRef(false);
  /** When focus last opened a tile; guards against an activation that follows focus at once. */
  const focusOpenedAt = useRef(Number.NEGATIVE_INFINITY);

  useIsomorphicLayoutEffect(() => {
    const root = rootRef.current;
    if (!root) return;
    const measure = () => {
      const next = root.getBoundingClientRect().width;
      if (next > 0) setWidth(Math.floor(next));
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  const geometry = useMemo(() => computeRailGeometry(width, items.length), [width, items.length]);
  const isHorizontal = isHorizontalRailGeometry(geometry);
  const isScroll = geometry.mode === "scroll";
  const hoverMode = hoverCapable && isHorizontal;
  const activeId = items.some((item) => item.id === expandedId) ? expandedId : null;

  const scrollTileIntoView = useCallback(
    (id: string) => {
      if (!isScroll) return;
      const tile = tileRefs.current.get(id);
      const host = scrollHostRef.current;
      if (!tile || !host) return;
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      tile.scrollIntoView({
        behavior: reduced ? "auto" : "smooth",
        block: "nearest",
        inline: "nearest",
      });
    },
    [isScroll],
  );

  useIsomorphicLayoutEffect(() => {
    if (!activeId) return;
    scrollTileIntoView(activeId);
  }, [activeId, scrollTileIntoView]);

  const focusTriggerQuietly = useCallback((id: string) => {
    suppressFocus.current = true;
    triggers.current.get(id)?.focus({ preventScroll: true });
    suppressFocus.current = false;
  }, []);

  const collapse = useCallback(() => {
    const focused = document.activeElement;
    const id = keyboardId.current;
    if (id && focused && railRef.current?.contains(focused) && focused !== triggers.current.get(id)) {
      focusTriggerQuietly(id);
    }
    setExpandedId(null);
  }, [focusTriggerQuietly]);

  useEffect(() => {
    if (!activeId) return;
    const onKeyDown = (event: globalThis.KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      // Ignore Escape pressed inside unrelated controls elsewhere on the page.
      const target = event.target;
      const railRoot = scrollHostRef.current ?? railRef.current;
      if (
        target instanceof Element &&
        target !== document.body &&
        !railRef.current?.contains(target) &&
        !railRoot?.contains(target) &&
        !hoverId.current
      ) {
        return;
      }
      dismissedId.current = hoverId.current;
      collapse();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [activeId, collapse]);

  useEffect(() => {
    const release = () => {
      // Focus arrives between pointerdown and pointerup; clear after click handling.
      window.setTimeout(() => {
        pointerDown.current = false;
      }, 0);
    };
    window.addEventListener("pointerup", release);
    window.addEventListener("pointercancel", release);
    return () => {
      window.removeEventListener("pointerup", release);
      window.removeEventListener("pointercancel", release);
    };
  }, []);

  const handleHover = (id: string, event: PointerEvent<HTMLElement>) => {
    if (!hoverMode || event.pointerType !== "mouse") return;
    if (dismissedId.current && dismissedId.current !== id) dismissedId.current = null;
    hoverId.current = id;
    if (dismissedId.current === id) return;
    setExpandedId(id);
  };

  const handleRailLeave = (event: PointerEvent<HTMLElement>) => {
    if (!hoverMode || event.pointerType !== "mouse") return;
    hoverId.current = null;
    dismissedId.current = null;
    setExpandedId((current) => (current ? keyboardId.current : null));
  };

  const handleFocus = (id: string, event: FocusEvent<HTMLElement>) => {
    if (suppressFocus.current) {
      keyboardId.current = id;
      return;
    }
    if (pointerDown.current || !isFocusVisible(event.target)) return;
    keyboardId.current = id;
    if (activeId !== id) focusOpenedAt.current = performance.now();
    setExpandedId(id);
  };

  const handleRailBlur = (event: FocusEvent<HTMLElement>) => {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return;
    if (!keyboardId.current) return;
    keyboardId.current = null;
    setExpandedId(hoverMode ? hoverId.current : null);
  };

  const handleClick = (id: string, event: MouseEvent<HTMLButtonElement>) => {
    const fromKeyboard = event.detail === 0;
    pointerDown.current = false;
    dismissedId.current = null;
    if (fromKeyboard) {
      if (document.activeElement === event.currentTarget && isFocusVisible(event.currentTarget)) {
        keyboardId.current = id;
      }
      const justOpened = performance.now() - focusOpenedAt.current < 400;
      focusOpenedAt.current = Number.NEGATIVE_INFINITY;
      setExpandedId((current) => (current === id && !justOpened ? null : id));
      return;
    }
    if (hoverMode && pointerType.current === "mouse") {
      hoverId.current = id;
      setExpandedId(id);
      return;
    }
    setExpandedId((current) => (current === id ? null : id));
  };

  const handleScrollKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (!isScroll) return;
    const host = scrollHostRef.current;
    if (!host || event.target !== host) return;
    const step = Math.max(120, Math.floor(host.clientWidth * 0.55));
    if (event.key === "ArrowRight") {
      host.scrollBy({ left: step, behavior: event.repeat ? "auto" : "smooth" });
      event.preventDefault();
    } else if (event.key === "ArrowLeft") {
      host.scrollBy({ left: -step, behavior: event.repeat ? "auto" : "smooth" });
      event.preventDefault();
    }
  };

  const measure = useDisplayMeasurer();

  const type = useMemo(() => {
    const ids = items.map((item) => item.identifier);
    const anyQualifier = ids.some((id) => id.qualifier);
    const railHasCompanion = anyQualifier || items.some((item) => item.title);
    const fit = (id: TileIdentifier, box: Parameters<typeof fitIdentifier>[1]) =>
      fitIdentifier(id, box, measure);
    const maxFor = (id: TileIdentifier, figure: number, words: number) =>
      id.kind === "figure" ? figure : words;

    if (geometry.mode === "stack") {
      const figureColumn = width < 340 ? 96 : 112;
      const resting = harmonizeSizes(
        ids,
        ids.map((id) =>
          id.kind === "figure"
            ? fit(id, { width: figureColumn, height: 60, max: 54, min: 22 })
            : fit(id, { width: width - 76, height: 66, max: 30, min: 18, maxLines: 2 }),
        ),
      );
      return {
        pad: 20,
        compressedPad: 20,
        figureColumn,
        anyQualifier,
        resting,
        compressed: resting,
        expanded: resting.map((size, index) =>
          Math.round(Math.min(maxFor(ids[index], 38, 24), Math.max(18, size * 0.78))),
        ),
        vertical: false,
      };
    }

    const pad = geometry.resting < 280 ? 20 : 24;
    const compressedPad = geometry.compressed < 160 ? 12 : geometry.compressed < 240 ? 16 : 24;
    const innerH = railHeight - BORDER - pad * 2;
    const companionH = railHasCompanion ? (anyQualifier ? 112 : 90) : 0;
    const restW = geometry.resting - BORDER - pad * 2;
    const tightW = geometry.compressed - BORDER - compressedPad * 2;
    const leadW = geometry.lead - pad - 28;
    const showTightTitle = tightW >= 120;

    const resting = harmonizeSizes(
      ids,
      ids.map((id) =>
        fit(id, {
          width: restW,
          height: innerH - companionH - (railHasCompanion && restW < 280 ? 16 : 0),
          max: maxFor(id, 132, 64),
          min: 18,
          maxLines: 4,
        }),
      ),
    );
    const vertical = !showTightTitle;
    const compressed = harmonizeSizes(
      ids,
      ids.map((id, index) =>
        Math.min(
          resting[index],
          id.kind === "words" && vertical
            ? fit({ ...id, kind: "figure" }, {
                width: innerH * 1.8,
                height: 40,
                max: Math.min(24, Math.max(16, Math.floor(tightW / 2.4))),
                min: 16,
              })
            : fit(id, {
                width: tightW,
                height: innerH - (showTightTitle ? companionH + (railHasCompanion ? 10 : 0) : 0),
                max: maxFor(id, 84, 44),
                maxLines: 5,
                min: 16,
              }),
        ),
      ),
    );
    const opened = ids.map((id, index) => {
      const fitted = fit(id, {
        width: leadW,
        height: items[index].title ? 100 : innerH - 56,
        max: maxFor(id, 56, 32),
        min: 16,
        maxLines: 6,
      });
      // Always land visibly below the resting size.
      const ratio = id.kind === "figure" || resting[index] > 40 ? 0.7 : 0.82;
      return Math.max(15, Math.min(fitted, Math.round(resting[index] * ratio)));
    });
    const sharedFigure = Math.min(...opened.filter((_, i) => ids[i].kind === "figure"));
    const expanded = opened.map((size, i) => (ids[i].kind === "figure" ? sharedFigure : size));

    return { pad, compressedPad, figureColumn: 0, anyQualifier, railHasCompanion, resting, compressed, expanded, vertical };
  }, [geometry, items, width, measure, railHeight]);

  const rootStyle: Record<string, string> = isHorizontal
    ? {
        "--rail-gap": px(RAIL_GAP),
        "--rail-height": px(railHeight),
        "--expanded-width": px(geometry.expanded),
        "--lead-width": px(geometry.lead),
        ...(isScroll ? { "--track-width": px(geometry.trackWidth) } : {}),
      }
    : { "--figure-column": px(type.figureColumn) };

  const railList = (
    <ul
      ref={railRef}
      className={styles.rail}
      role="list"
      aria-label={isScroll ? undefined : label}
      onPointerLeave={handleRailLeave}
      onBlur={handleRailBlur}
      onPointerDownCapture={(event) => {
        pointerDown.current = true;
        pointerType.current = event.pointerType;
      }}
    >
      {items.map((item, index) => {
          const expanded = activeId === item.id;
          const compressed = isHorizontal && activeId !== null && !expanded;
          const state = expanded ? "expanded" : compressed ? "compressed" : "resting";
          const { identifier } = item;
          const detailsId = `${reactId}-${index}-details`;
          const buttonId = `${reactId}-${index}-button`;
          const hasDetails = Boolean(item.details);
          const showClose = expanded && !hoverMode;
          const isFigure = identifier.kind === "figure";
          const vertical = compressed && !isFigure && type.vertical;

          const size = expanded ? type.expanded[index] : compressed ? type.compressed[index] : type.resting[index];
          const style: Record<string, string> = { "--id-size": px(size) };
          let titleVisible = Boolean(item.title);
          let companionsVisible = true;

          if (isHorizontal) {
            const tileWidth = expanded ? geometry.expanded : compressed ? geometry.compressed : geometry.resting;
            const inner = tileWidth - BORDER;
            const pad = compressed ? type.compressedPad : type.pad;
            const avail = expanded
              ? hasDetails
                ? geometry.lead - pad - 28
                : inner - pad * 2
              : inner - pad * 2;
            const narrow = !expanded && avail < 200;
            companionsVisible = avail >= 120 || expanded;
            if (!companionsVisible) titleVisible = false;

            let idW = avail;
            if (!isFigure) idW = balancedWidth(identifier.figure, size, avail, measure);

            // Figures in a rail share one top edge so their baselines line up.
            const sizes = compressed ? type.compressed : type.resting;
            const railFigure = Math.max(
              0,
              ...sizes.filter((_, i) => items[i].identifier.kind === "figure"),
            );
            const blockH =
              railFigure +
              (companionsVisible
                ? (type.anyQualifier ? 26 : 0) + 76
                : 0);
            if (narrow) style["--title-size"] = "17px";

            style.width = `${tileWidth}px`;
            style["--track-x"] = px(pad);
            style["--track-w"] = px(avail);
            style["--id-w"] = px(idW);
            style["--tile-pad"] = px(type.pad);
            if (isFigure && !expanded) {
              style["--track-y"] = px(Math.max(pad - 4, (railHeight - 2 - blockH) / 2));
            }
          }

          return (
            <li
              key={item.id}
              ref={(node) => {
                if (node) tileRefs.current.set(item.id, node);
                else tileRefs.current.delete(item.id);
              }}
              className={styles.tile}
              style={style as CSSProperties}
              data-state={state}
              data-expanded={expanded ? "true" : "false"}
              data-kind={identifier.kind}
              data-vertical={vertical ? "true" : undefined}
              data-has-details={hasDetails ? "true" : "false"}
              onPointerEnter={(event) => handleHover(item.id, event)}
              onPointerMove={(event) => handleHover(item.id, event)}
              onFocus={(event) => handleFocus(item.id, event)}
            >
              <button
                ref={(node) => {
                  if (node) triggers.current.set(item.id, node);
                  else triggers.current.delete(item.id);
                }}
                type="button"
                id={buttonId}
                className={styles.trigger}
                aria-expanded={expanded}
                aria-controls={detailsId}
                aria-label={item.accessibleName}
                onClick={(event) => handleClick(item.id, event)}
              >
                <span
                  className={styles.lead}
                  data-reserve={isHorizontal && isFigure && type.anyQualifier && companionsVisible ? "true" : undefined}
                >
                  <span className={styles.identifier}>
                    {identifier.prefix ? <span className={styles.prefix}>{identifier.prefix}</span> : null}
                    {identifier.figure}
                    {identifier.suffix ? <sup className={styles.suffix}>{identifier.suffix}</sup> : null}
                  </span>
                  {identifier.qualifier ? (
                    <span className={styles.qualifier} data-hidden={companionsVisible ? undefined : "true"}>
                      {identifier.qualifier}
                    </span>
                  ) : null}
                  {item.title ? (
                    <span className={styles.title} data-hidden={titleVisible ? undefined : "true"}>
                      {item.title}
                    </span>
                  ) : null}
                </span>
                {!isHorizontal ? <span className={styles.indicator} aria-hidden="true" /> : null}
              </button>
              <div
                id={detailsId}
                className={styles.details}
                role={hasDetails ? "region" : undefined}
                aria-labelledby={hasDetails ? buttonId : undefined}
                aria-hidden={!expanded}
                {...(!expanded ? { inert: "" } : {})}
              >
                <div className={styles.detailsFrame}>
                  {hasDetails ? (
                    <DetailsScroller active={expanded} labelledBy={buttonId}>
                      {item.details}
                    </DetailsScroller>
                  ) : null}
                  {showClose ? (
                    <button
                      type="button"
                      className={styles.close}
                      aria-label={`Close ${item.accessibleName}`}
                      onClick={(event) => {
                        dismissedId.current = null;
                        if (event.detail === 0 && keyboardId.current) focusTriggerQuietly(item.id);
                        setExpandedId(null);
                      }}
                    >
                      Close
                    </button>
                  ) : null}
                </div>
              </div>
            </li>
          );
        })}
    </ul>
  );

  return (
    <div
      ref={rootRef}
      className={styles.root}
      style={rootStyle as CSSProperties}
      data-layout={geometry.mode}
      data-variant={variant}
      data-interaction={hoverMode ? "hover" : "tap"}
    >
      <p className={styles.hint}>Tap to explore</p>
      {isScroll ? (
        <HorizontalScroll
          ref={scrollHostRef}
          className={styles.scrollStrip}
          label={label}
          onKeyDown={handleScrollKeyDown}
          onPointerLeave={handleRailLeave}
        >
          {railList}
        </HorizontalScroll>
      ) : (
        railList
      )}
    </div>
  );
}
