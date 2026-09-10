import type { Topic } from "@/lib/subject-api";
import styles from "./topics.module.css";

export function TopicsOverviewBar({ topics }: { topics: Topic[] }) {
  const total = topics.length;
  const roots = topics.filter((t) => t.parent_topic_id === null).length;
  const inProgress = topics.filter((t) => t.status === "in_progress").length;
  const completed = topics.filter((t) => t.status === "completed").length;

  return (
    <div className={styles.overviewGrid}>
      <div className={`card ${styles.overviewCard}`}>
        <span className={styles.overviewValue}>{total}</span>
        <span className={styles.overviewLabel}>total topics</span>
      </div>
      <div className={`card ${styles.overviewCard}`}>
        <span className={styles.overviewValue}>{roots}</span>
        <span className={styles.overviewLabel}>root topics</span>
      </div>
      <div className={`card ${styles.overviewCard}`}>
        <span className={styles.overviewValue}>{inProgress}</span>
        <span className={styles.overviewLabel}>in progress</span>
      </div>
      <div className={`card ${styles.overviewCard}`}>
        <span className={styles.overviewValue}>{completed}</span>
        <span className={styles.overviewLabel}>completed</span>
      </div>
    </div>
  );
}
