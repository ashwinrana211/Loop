import { Plus } from "lucide-react";

import { Button } from "@/components/ui/Button";
import styles from "./assignments.module.css";

interface GlobalAssignmentsPageHeaderProps {
  count: number;
  canCreate: boolean;
  onCreate: () => void;
}

export function GlobalAssignmentsPageHeader({ count, canCreate, onCreate }: GlobalAssignmentsPageHeaderProps) {
  return (
    <div className={styles.header}>
      <div className={styles.headerText}>
        <h1 className={styles.title}>Assignments</h1>
        <p className={styles.subtitle}>
          {count > 0
            ? `${count} assignment${count === 1 ? "" : "s"} across all your subjects.`
            : "Everything due, across every subject, in one place."}
        </p>
      </div>

      <Button onClick={onCreate} disabled={!canCreate} title={canCreate ? undefined : "Create a subject first"}>
        <Plus size={16} aria-hidden="true" />
        Create Assignment
      </Button>
    </div>
  );
}
