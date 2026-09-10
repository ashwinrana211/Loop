import topicsStyles from "./topics.module.css";
import styles from "./TopicsPageSkeleton.module.css";

export function TopicsPageSkeleton() {
  return (
    <div className={topicsStyles.page} aria-busy="true" aria-label="Loading topics">
      <div className={styles.headerRow}>
        <div className={`skeleton ${styles.title}`} />
        <div className={`skeleton ${styles.button}`} />
      </div>

      <div className={topicsStyles.overviewGrid}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={`card skeleton ${styles.overviewCard}`} />
        ))}
      </div>

      <div className={`skeleton ${styles.search}`} />

      <div className={`card skeleton ${styles.treeCard}`} />
    </div>
  );
}
