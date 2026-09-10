import Link from "next/link";
import { AlertTriangle, SearchX } from "lucide-react";

import { Button } from "@/components/ui/Button";
import styles from "./subjects.module.css";
import errorStyles from "./SubjectWorkspaceError.module.css";

interface SubjectWorkspaceErrorProps {
  variant: "not-found" | "error";
  onRetry?: () => void;
  isRetrying?: boolean;
}

export function SubjectWorkspaceError({ variant, onRetry, isRetrying }: SubjectWorkspaceErrorProps) {
  const isNotFound = variant === "not-found";

  return (
    <div className={styles.page}>
      <div className={`card ${errorStyles.card}`}>
        {isNotFound ? (
          <SearchX size={22} color="var(--color-text-muted)" aria-hidden="true" />
        ) : (
          <AlertTriangle size={22} color="var(--color-danger)" aria-hidden="true" />
        )}

        <h2 className={errorStyles.title}>
          {isNotFound ? "This subject isn't available" : "Couldn't load this subject"}
        </h2>

        <p className={errorStyles.message}>
          {isNotFound
            ? "It may have been removed, or it doesn't belong to your account."
            : "Something went wrong on our end. Please try again in a moment."}
        </p>

        <div className={errorStyles.actions}>
          <Link href="/subjects" className="btn btn-primary">
            Back to subjects
          </Link>
          {!isNotFound && onRetry && (
            <Button onClick={onRetry} isLoading={isRetrying} loadingLabel="Retrying...">
              Try again
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
