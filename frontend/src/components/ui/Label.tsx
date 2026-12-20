import { type LabelHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import styles from "./Label.module.css";

type LabelProps = LabelHTMLAttributes<HTMLLabelElement> & {
  children: ReactNode;
};

export function Label({ children, className, ...rest }: LabelProps) {
  return (
    <label className={cn(styles.label, className)} {...rest}>
      {children}
    </label>
  );
}