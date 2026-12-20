import { type InputHTMLAttributes, useId } from "react";
import { cn } from "@/utils/cn";
import { Label } from "@/components/ui/Label";
import styles from "./Input.module.css";

type InputProps = InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hint?: string;
  error?: string;
};

export function Input({ label, hint, error, className, id, ...rest }: InputProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;

  return (
    <div className={cn("field", styles.field)}>
      <Label htmlFor={inputId}>{label}</Label>
      <input
        id={inputId}
        className={cn("input", styles.input, error && styles.inputInvalid, className)}
        aria-invalid={error ? true : undefined}
        aria-describedby={[hintId, errorId].filter(Boolean).join(" ") || undefined}
        {...rest}
      />
      {hint && !error ? (
        <p id={hintId} className={cn("hint", styles.hint)}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} className={cn("hint", "error", styles.hint, styles.error)} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}