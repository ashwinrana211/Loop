import type { Assignment } from "@/lib/assignment-api";
import { calendarDaysFromNow } from "@/lib/format";
import styles from "./assignments.module.css";

export function AssignmentsOverview({ assignments }: { assignments: Assignment[] }) {
  const total = assignments.length;
  const inProgress = assignments.filter((a) => a.status === "in_progress").length;
  const completed = assignments.filter((a) => a.status === "completed").length;
  const upcoming = assignments.filter(
    (a) => a.status !== "completed" && a.due_date !== null && calendarDaysFromNow(a.due_date) >= 0
  ).length;

  return (
    <div className={styles.overviewGrid}>
      <div className={`card ${styles.overviewCard}`}>
        <span className={styles.overviewValue}>{total}</span>
        <span className={styles.overviewLabel}>total assignments</span>
      </div>
      <div className={`card ${styles.overviewCard}`}>
        <span className={styles.overviewValue}>{inProgress}</span>
        <span className={styles.overviewLabel}>in progress</span>
      </div>
      <div className={`card ${styles.overviewCard}`}>
        <span className={styles.overviewValue}>{completed}</span>
        <span className={styles.overviewLabel}>completed</span>
      </div>
      <div className={`card ${styles.overviewCard}`}>
        <span className={styles.overviewValue}>{upcoming}</span>
        <span className={styles.overviewLabel}>upcoming</span>
      </div>
    </div>
  );
}
