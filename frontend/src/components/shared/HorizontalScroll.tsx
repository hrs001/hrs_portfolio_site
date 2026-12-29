import { forwardRef, type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import styles from "./HorizontalScroll.module.css";

type HorizontalScrollProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  label: string;
};

/** Foundation for featured project carousel (Phase 4+). */
export const HorizontalScroll = forwardRef<HTMLDivElement, HorizontalScrollProps>(
  function HorizontalScroll({ children, label, className, ...rest }, ref) {
    return (
      <div
        ref={ref}
        className={cn(styles.strip, className)}
        role="region"
        aria-label={label}
        tabIndex={0}
        {...rest}
      >
        {children}
      </div>
    );
  },
);

HorizontalScroll.displayName = "HorizontalScroll";