import styles from "./assistant.module.css";

export function AssistantPageSkeleton() {
  return (
    <div className={styles.page} aria-busy="true" aria-label="Loading Edith">
      <div className={styles.topBar}>
        <div className="skeleton" style={{ width: 130, height: "1.4rem", borderRadius: "var(--radius-sm)" }} />
        <div style={{ display: "flex", gap: "0.5rem" }}>
          <div className="skeleton" style={{ width: 72, height: "2.2rem", borderRadius: "var(--radius-sm)" }} />
          <div className="skeleton" style={{ width: 60, height: "2.2rem", borderRadius: "var(--radius-sm)" }} />
        </div>
      </div>

      <div className={`card ${styles.chatPanel}`}>
        <div className={styles.skeletonChat}>
          <div className={`skeleton ${styles.skeletonBubbleAssistant}`} />
          <div className={`skeleton ${styles.skeletonBubbleUser}`} />
          <div className={`skeleton ${styles.skeletonBubbleAssistant}`} />
        </div>
      </div>
    </div>
  );
}
