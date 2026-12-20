import { cn } from "@/utils/cn";
import styles from "./Skeleton.module.css";

type SkeletonProps = {
  variant?: "text" | "block";
  className?: string;
};

export function Skeleton({ variant = "text", className }: SkeletonProps) {
  return (
    <div
      className={cn(styles.skeleton, variant === "text" ? styles.text : styles.block, className)}
      aria-hidden
    />
  );
}