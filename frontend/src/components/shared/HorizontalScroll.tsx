import { type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import styles from "./HorizontalScroll.module.css";

type HorizontalScrollProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  label: string;
};

/** Foundation for featured project carousel (Phase 4+). */
export function HorizontalScroll({
  children,
  label,
  className,
  ...rest
}: HorizontalScrollProps) {
  return (
    <div
      className={cn(styles.strip, className)}
      role="region"
      aria-label={label}
      tabIndex={0}
      {...rest}
    >
      {children}
    </div>
  );
}