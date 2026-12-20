import { type ButtonHTMLAttributes } from "react";
import { cn } from "@/utils/cn";
import styles from "./FilterChip.module.css";

type FilterChipProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  selected?: boolean;
};

export function FilterChip({
  selected = false,
  className,
  type = "button",
  ...rest
}: FilterChipProps) {
  return (
    <button
      type={type}
      className={cn(styles.chip, className)}
      aria-pressed={selected}
      {...rest}
    />
  );
}