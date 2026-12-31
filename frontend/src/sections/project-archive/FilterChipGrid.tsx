import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
} from "react";
import { cn } from "@/utils/cn";
import {
  getMobileFilterChipColumnCount,
  getMobileFilterChipRowCount,
} from "./filterChipGridLayout";
import styles from "./FilterChipGrid.module.css";

const DRAG_THRESHOLD_PX = 8;

type FilterChipGridProps = {
  labelledBy: string;
  itemCount: number;
  children: ReactNode;
  className?: string;
  desktopScrollable?: boolean;
};

export function FilterChipGrid({
  labelledBy,
  itemCount,
  children,
  className,
  desktopScrollable = false,
}: FilterChipGridProps) {
  const scrollerRef = useRef<HTMLDivElement>(null);
  const pointerRef = useRef({ x: 0, y: 0, dragged: false, pointerId: -1 });
  const suppressClickRef = useRef(false);
  const [overflow, setOverflow] = useState({ start: false, end: false });

  const rowCount = getMobileFilterChipRowCount(itemCount);
  const columnCount = getMobileFilterChipColumnCount(itemCount, rowCount);

  const updateOverflow = useCallback(() => {
    const node = scrollerRef.current;
    if (!node) return;
    const maxScroll = node.scrollWidth - node.clientWidth;
    setOverflow({
      start: node.scrollLeft > 2,
      end: maxScroll > 2 && node.scrollLeft < maxScroll - 2,
    });
  }, []);

  useEffect(() => {
    const node = scrollerRef.current;
    if (!node) return;

    updateOverflow();

    const onScroll = () => updateOverflow();
    node.addEventListener("scroll", onScroll, { passive: true });

    const resizeObserver =
      typeof ResizeObserver === "function" ? new ResizeObserver(() => updateOverflow()) : null;
    resizeObserver?.observe(node);
    if (node.firstElementChild) resizeObserver?.observe(node.firstElementChild);

    const onWheel = (event: WheelEvent) => {
      if (node.scrollWidth <= node.clientWidth + 1) return;
      const mostlyVertical = Math.abs(event.deltaY) > Math.abs(event.deltaX);
      if (!mostlyVertical) return;

      const nextLeft = node.scrollLeft + event.deltaY;
      const maxScroll = node.scrollWidth - node.clientWidth;
      const atStart = node.scrollLeft <= 0 && event.deltaY < 0;
      const atEnd = node.scrollLeft >= maxScroll - 1 && event.deltaY > 0;
      if (atStart || atEnd) return;

      node.scrollLeft = Math.max(0, Math.min(maxScroll, nextLeft));
      event.preventDefault();
    };

    node.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      node.removeEventListener("scroll", onScroll);
      node.removeEventListener("wheel", onWheel);
      resizeObserver?.disconnect();
    };
  }, [itemCount, updateOverflow]);

  const handlePointerDown = (event: ReactPointerEvent<HTMLDivElement>) => {
    pointerRef.current = {
      x: event.clientX,
      y: event.clientY,
      dragged: false,
      pointerId: event.pointerId,
    };
    suppressClickRef.current = false;
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLDivElement>) => {
    const pointer = pointerRef.current;
    if (event.pointerId !== pointer.pointerId) return;
    const distance = Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y);
    if (distance > DRAG_THRESHOLD_PX) {
      pointer.dragged = true;
      suppressClickRef.current = true;
    }
  };

  const handlePointerUp = (event: ReactPointerEvent<HTMLDivElement>) => {
    if (event.pointerId !== pointerRef.current.pointerId) return;
    if (pointerRef.current.dragged) {
      suppressClickRef.current = true;
    }
    pointerRef.current.pointerId = -1;
  };

  const gridStyle = {
    "--chip-grid-rows": String(rowCount),
    "--chip-grid-columns": String(columnCount),
  } as CSSProperties;

  return (
    <div
      className={cn(
        styles.frame,
        overflow.start && styles.frameOverflowStart,
        overflow.end && styles.frameOverflowEnd,
        className,
      )}
    >
      <div
        ref={scrollerRef}
        className={cn(styles.scroller, desktopScrollable && styles.scrollerDesktopScroll)}
        role="group"
        aria-labelledby={labelledBy}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onClickCapture={(event) => {
          if (!suppressClickRef.current) return;
          event.preventDefault();
          event.stopPropagation();
          suppressClickRef.current = false;
        }}
      >
        <div className={styles.grid} style={gridStyle}>
          {children}
        </div>
      </div>
    </div>
  );
}
