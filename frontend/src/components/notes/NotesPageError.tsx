import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/Button";
import styles from "./notes.module.css";

interface NotesPageErrorProps {
  onRetry: () => void;
  isRetrying?: boolean;
}

export function NotesPageError({ onRetry, isRetrying }: NotesPageErrorProps) {
  return (
    <div className={`card ${styles.stateCard}`}>
      <span
        className={styles.stateIcon}
        style={{ background: "var(--color-danger-bg)", color: "var(--color-danger)" }}
      >
        <AlertTriangle size={22} aria-hidden="true" />
      </span>
      <strong className={styles.stateTitle}>Couldn&apos;t load your notes</strong>
      <p className={styles.stateMessage}>Something went wrong on our end. Please try again in a moment.</p>
      <div className={styles.stateActions}>
        <Button onClick={onRetry} isLoading={isRetrying} loadingLabel="Retrying...">
          Try again
        </Button>
      </div>
    </div>
  );
}
