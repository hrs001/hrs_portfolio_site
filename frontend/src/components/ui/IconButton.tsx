import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from "react";
import { cn } from "@/utils/cn";
import styles from "./IconButton.module.css";

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string;
  children: ReactNode;
  tooltip?: string;
};

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  function IconButton({ label, tooltip, className, children, ...rest }, ref) {
    return (
      <button
        ref={ref}
        type="button"
        className={cn(styles.button, className)}
        aria-label={label}
        title={tooltip ?? label}
        {...rest}
      >
        {children}
      </button>
    );
  },
);