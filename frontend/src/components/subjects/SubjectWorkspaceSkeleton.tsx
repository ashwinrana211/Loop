import styles from "./subjects.module.css";
import skeletonStyles from "./SubjectWorkspaceSkeleton.module.css";

export function SubjectWorkspaceSkeleton() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Loading subject">
      <div className={skeletonStyles.headerBlock}>
        <div className={`skeleton ${skeletonStyles.backLink}`} />
        <div className={`skeleton ${skeletonStyles.title}`} />
        <div className={`skeleton ${skeletonStyles.progressLine}`} />
      </div>

      <div className={`skeleton ${skeletonStyles.navBar}`} />

      <div className={styles.overviewGrid}>
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className={`card skeleton ${skeletonStyles.statCard}`} />
        ))}
      </div>

      <div className={`card skeleton ${skeletonStyles.treeCard}`} />
    </div>
  );
}
