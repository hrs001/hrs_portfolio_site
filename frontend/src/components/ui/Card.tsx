import { type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import styles from "./Card.module.css";

type CardProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  interactive?: boolean;
};

export function Card({
  children,
  interactive = false,
  className,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(styles.card, interactive && styles.interactive, className)}
      {...rest}
    >
      {children}
    </div>
  );
}