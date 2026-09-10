import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/Button";
import styles from "./assistant.module.css";

interface AIErrorStateProps {
  title: string;
  message: string;
  onRetry?: () => void;
  isRetrying?: boolean;
}

export function AIErrorState({ title, message, onRetry, isRetrying }: AIErrorStateProps) {
  return (
    <div className={`card ${styles.stateCard}`} role="alert">
      <span className={`${styles.stateIcon} ${styles.stateIconDanger}`}>
        <AlertTriangle size={20} aria-hidden="true" />
      </span>
      <strong className={styles.stateTitle}>{title}</strong>
      <p className={styles.stateMessage}>{message}</p>
      {onRetry && (
        <div className={styles.stateActions}>
          <Button onClick={onRetry} isLoading={isRetrying} loadingLabel="Retrying...">
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
