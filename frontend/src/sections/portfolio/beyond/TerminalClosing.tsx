import type { TerminalClosing as TerminalClosingContent } from "@/types/beyond";
import { TerminalWindow } from "@/components/shared/TerminalWindow";
import styles from "./TerminalClosing.module.css";

type TerminalClosingProps = {
  content: TerminalClosingContent;
};

export function TerminalClosing({ content }: TerminalClosingProps) {
  return (
    <div className={styles.wrap} aria-label="Closing note">
      <TerminalWindow
        title="session"
        decorative
        terminalVariant="brand"
        frameClassName={styles.terminalFrame}
      >
        <p className={styles.signOff}>{content.sign_off}</p>
        <p className={styles.command} aria-hidden>
          {content.command_line}
        </p>
      </TerminalWindow>
    </div>
  );
}