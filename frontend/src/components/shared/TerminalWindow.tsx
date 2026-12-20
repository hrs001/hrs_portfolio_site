import type { ReactNode } from "react";
import { cn } from "@/utils/cn";
import styles from "./TerminalWindow.module.css";

type TerminalWindowProps = {
  title?: string;
  children: ReactNode;
  decorative?: boolean;
  frameClassName?: string;
  titleBarClassName?: string;
  bodyClassName?: string;
  /** Orange portfolio terminal bar (#F97316) — used in Beyond contact. */
  terminalVariant?: "default" | "brand";
};

export function TerminalWindow({
  title = "terminal",
  children,
  decorative = false,
  frameClassName,
  titleBarClassName,
  bodyClassName,
  terminalVariant = "default",
}: TerminalWindowProps) {
  return (
    <div
      className={cn(styles.frame, frameClassName)}
      data-decorative={decorative ? "true" : undefined}
      data-terminal-variant={terminalVariant !== "default" ? terminalVariant : undefined}
    >
      <div
        className={cn(
          styles.titleBar,
          terminalVariant === "brand" && styles.titleBarBrand,
          titleBarClassName,
        )}
        aria-hidden={decorative ? true : undefined}
      >
        <span className={styles.dots}>
          <span />
          <span />
          <span />
        </span>
        <span className={styles.title}>{title}</span>
      </div>
      <div className={cn(styles.body, bodyClassName)}>{children}</div>
    </div>
  );
}