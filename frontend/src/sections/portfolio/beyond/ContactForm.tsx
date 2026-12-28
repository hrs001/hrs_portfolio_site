import { useEffect, useRef, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useBackendStatus } from "@/app/BackendActivationContext";
import { TerminalWindow } from "@/components/shared/TerminalWindow";
import { Input } from "@/components/ui/Input";
import {
  generateContactIdempotencyKey,
  submitContactMessage,
} from "@/services/contactApi";
import type { ContactMessagePayload } from "@/types/beyond";
import styles from "./ContactForm.module.css";

type FieldErrors = {
  name?: string;
  email?: string;
  message?: string;
};

function validate(name: string, email: string, message: string): FieldErrors {
  const errors: FieldErrors = {};
  if (!name.trim()) errors.name = "Name is required.";
  if (!email.trim()) errors.email = "Email is required.";
  else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) errors.email = "Enter a valid email.";
  if (!message.trim()) errors.message = "Message is required.";
  else if (message.length > 5000) errors.message = "Message is too long.";
  return errors;
}

export function ContactForm() {
  const backendStatus = useBackendStatus();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [success, setSuccess] = useState<string | null>(null);
  const [wakingNotice, setWakingNotice] = useState(false);

  // Stable idempotency key per draft so retries never create duplicate messages.
  const idempotencyKeyRef = useRef<string | null>(null);

  const resetDraftIdempotencyKey = () => {
    idempotencyKeyRef.current = null;
  };

  const mutation = useMutation({
    mutationFn: (payload: ContactMessagePayload) => {
      if (!idempotencyKeyRef.current) {
        idempotencyKeyRef.current = generateContactIdempotencyKey();
      }
      return submitContactMessage(payload, {
        idempotencyKey: idempotencyKeyRef.current,
        onColdStartRetry: () => setWakingNotice(true),
      });
    },
    onSuccess: (data) => {
      idempotencyKeyRef.current = null;
      setWakingNotice(false);
      setSuccess(data.message);
      setName("");
      setEmail("");
      setMessage("");
      setErrors({});
    },
    onError: () => {
      setWakingNotice(false);
    },
  });

  useEffect(() => {
    if (!mutation.isPending) {
      return;
    }
    if (backendStatus === "activating") {
      setWakingNotice(true);
      return;
    }
    const timer = window.setTimeout(() => {
      setWakingNotice(true);
    }, 2_500);
    return () => window.clearTimeout(timer);
  }, [mutation.isPending, backendStatus]);

  const onSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setSuccess(null);
    const nextErrors = validate(name, email, message);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    mutation.mutate({
      name: name.trim(),
      email: email.trim(),
      message: message.trim(),
      website: honeypot || undefined,
    });
  };

  return (
    <TerminalWindow
      title="contact.sh"
      terminalVariant="brand"
      frameClassName={styles.terminalFrame}
      bodyClassName={styles.terminalBody}
    >
      <form className={styles.form} onSubmit={onSubmit} noValidate>
        <div className={styles.honeypot} aria-hidden>
          <label htmlFor="website">Website</label>
          <input
            id="website"
            name="website"
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(e) => setHoneypot(e.target.value)}
          />
        </div>

        <Input
          label="name"
          placeholder="Ada Lovelace"
          value={name}
          onChange={(e) => {
            resetDraftIdempotencyKey();
            setName(e.target.value);
          }}
          error={errors.name}
          autoComplete="name"
          required
        />
        <Input
          label="email"
          type="email"
          placeholder="ada@domain.com"
          value={email}
          onChange={(e) => {
            resetDraftIdempotencyKey();
            setEmail(e.target.value);
          }}
          error={errors.email}
          autoComplete="email"
          required
        />
        <div className={styles.textareaField}>
          <label className={styles.fieldLabel} htmlFor="contact-message">
            message
          </label>
          <textarea
            id="contact-message"
            className={styles.textarea}
            rows={5}
            placeholder="Share a project idea, role, or collaboration…"
            value={message}
            onChange={(e) => {
              resetDraftIdempotencyKey();
              setMessage(e.target.value);
            }}
            aria-invalid={errors.message ? true : undefined}
            required
          />
          {errors.message ? (
            <p className={styles.fieldError} role="alert">
              {errors.message}
            </p>
          ) : null}
        </div>

        {mutation.isPending && wakingNotice ? (
          <p className={styles.wakingStatus} role="status" aria-live="polite">
            Server is waking up — holding your message safely until ready…
          </p>
        ) : null}

        {mutation.isError ? (
          <p className={styles.fieldError} role="alert">
            {mutation.error instanceof Error
              ? mutation.error.message
              : "Could not send message. Please try again."}
          </p>
        ) : null}
        {success ? (
          <p className={styles.success} role="status">
            {success}
          </p>
        ) : null}

        <button
          type="submit"
          className={styles.submit}
          disabled={mutation.isPending}
        >
          {mutation.isPending
            ? wakingNotice
              ? "$ waking server…"
              : "$ sending…"
            : "$ send --message"}
        </button>
      </form>
    </TerminalWindow>
  );
}
