import { type HTMLAttributes, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import styles from "./Container.module.css";

export type ContainerWidth = "reading" | "standard" | "wide";

type ContainerProps = HTMLAttributes<HTMLDivElement> & {
  children: ReactNode;
  width?: ContainerWidth;
};

export function Container({
  children,
  width = "standard",
  className,
  ...rest
}: ContainerProps) {
  return (
    <div className={cn(styles.container, styles[width], className)} {...rest}>
      {children}
    </div>
  );
}