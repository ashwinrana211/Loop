import assignmentsStyles from "./assignments.module.css";
import styles from "./AssignmentsPageSkeleton.module.css";

export function AssignmentsPageSkeleton() {
  return (
    <div className={assignmentsStyles.page} aria-busy="true" aria-label="Loading assignments">
      <div className={styles.headerRow}>
        <div className={`skeleton ${styles.title}`} />
        <div className={`skeleton ${styles.button}`} />
      </div>

      <div className={styles.overviewRow}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={`card skeleton ${styles.overviewCard}`} />
        ))}
      </div>

      <div className={styles.controlsRow}>
        <div className={`skeleton ${styles.select}`} />
        <div className={`skeleton ${styles.select}`} />
      </div>

      <div className={assignmentsStyles.list}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={`card skeleton ${styles.card}`} />
        ))}
      </div>
    </div>
  );
}
