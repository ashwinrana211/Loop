import libraryStyles from "./SubjectsLibrary.module.css";
import styles from "./SubjectsPageSkeleton.module.css";

export function SubjectsPageSkeleton() {
  return (
    <div className={libraryStyles.page} aria-busy="true" aria-label="Loading subjects">
      <div className={styles.headerRow}>
        <div className={`skeleton ${styles.title}`} />
        <div className={`skeleton ${styles.newButton}`} />
      </div>

      <div className={libraryStyles.summaryGrid}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={`card skeleton ${styles.summaryCard}`} />
        ))}
      </div>

      <div className={styles.controlsRow}>
        <div className={`skeleton ${styles.search}`} />
        <div className={`skeleton ${styles.sort}`} />
      </div>

      <div className={libraryStyles.grid}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={`card skeleton ${styles.card}`} />
        ))}
      </div>
    </div>
  );
}
