import studyStyles from "./study.module.css";
import styles from "./StudyPageSkeleton.module.css";

export function StudyPageSkeleton() {
  return (
    <div className={studyStyles.page} aria-busy="true" aria-label="Loading study section">
      <div className={`card skeleton ${styles.setup}`} />
      <div className={`skeleton ${styles.heading}`} />
      <div className={`card skeleton ${styles.row}`} />
      <div className={`card skeleton ${styles.row}`} />
    </div>
  );
}
