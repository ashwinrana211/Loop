import dashboardStyles from "./dashboard.module.css";
import styles from "./DashboardSkeleton.module.css";

export function DashboardSkeleton() {
  return (
    <div className={dashboardStyles.page} aria-busy="true" aria-label="Loading dashboard">
      <div className={`card skeleton ${styles.headerCard}`}>
        <div className={`skeleton ${styles.title}`} />
        <div className={`skeleton ${styles.subtitle}`} />
      </div>

      <div className={styles.quickActionsGrid}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={`card skeleton ${styles.actionCard}`} />
        ))}
      </div>

      <div className={`card skeleton ${styles.continueCard}`} />

      <div className={dashboardStyles.mainGrid}>
        <div className={dashboardStyles.stackColumn}>
          <div className={`card skeleton ${styles.listCard}`} />
          <div className={`card skeleton ${styles.listCard}`} />
        </div>
        <div className={`card skeleton ${styles.listCard}`} />
      </div>

      <div className={styles.subjectsGrid}>
        {Array.from({ length: 3 }).map((_, i) => (
          <div key={i} className={`card skeleton ${styles.subjectCard}`} />
        ))}
      </div>
    </div>
  );
}
