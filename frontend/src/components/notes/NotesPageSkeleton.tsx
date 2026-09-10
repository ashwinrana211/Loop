import notesStyles from "./notes.module.css";
import styles from "./NotesPageSkeleton.module.css";

export function NotesPageSkeleton() {
  return (
    <div className={notesStyles.page} aria-busy="true" aria-label="Loading notes">
      <div className={styles.headerRow}>
        <div className={`skeleton ${styles.title}`} />
        <div className={`skeleton ${styles.button}`} />
      </div>

      <div className={styles.controlsRow}>
        <div className={`skeleton ${styles.search}`} />
        <div className={`skeleton ${styles.select}`} />
      </div>

      <div className={notesStyles.grid}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className={`card skeleton ${styles.card}`} />
        ))}
      </div>
    </div>
  );
}
