import { AlertTriangle } from "lucide-react";

import { Button } from "@/components/ui/Button";
import styles from "./DashboardError.module.css";

interface DashboardErrorProps {
  onRetry: () => void;
  isRetrying?: boolean;
}

export function DashboardError({ onRetry, isRetrying }: DashboardErrorProps) {
  return (
    <div className={`card ${styles.card}`}>
      <AlertTriangle size={22} color="var(--color-danger)" aria-hidden="true" />
      <h2 className={styles.title}>Couldn&apos;t load your dashboard</h2>
      <p className={styles.message}>
        Something went wrong on our end. Please try again in a moment.
      </p>
      <Button onClick={onRetry} isLoading={isRetrying} loadingLabel="Retrying...">
        Try again
      </Button>
    </div>
  );
}
