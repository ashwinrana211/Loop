import { Target, CheckCircle2 } from "lucide-react";

import type { DashboardWeakTopic } from "@/lib/dashboard-api";
import { formatDifficultyLabel, formatUnderstandingLabel } from "@/lib/format";
import styles from "./dashboard.module.css";

function RatingTag({ label, text }: { label: string; text: string | null }) {
  if (text === null) return null;
  return (
    <span className={`${styles.tag} ${styles.tagWarning}`}>
      {label}: {text}
    </span>
  );
}

export function WeakTopicsSection({ items }: { items: DashboardWeakTopic[] }) {
  return (
    <div className={`card ${styles.card} ${styles.section}`}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Worth revisiting</h2>
      </div>

      {items.length === 0 ? (
        <div className={styles.emptyState}>
          <CheckCircle2 size={18} color="var(--color-success)" aria-hidden="true" />
          <strong>Nothing needs extra attention right now</strong>
          <p>Keep studying and we&apos;ll flag topics here if they could use another look.</p>
        </div>
      ) : (
        <div className={styles.list}>
          {items.map((topic) => (
            <div key={topic.topic_id} className={styles.listRow}>
              <span className={styles.listIcon}>
                <Target size={16} aria-hidden="true" />
              </span>
              <div className={styles.listBody}>
                <span className={styles.listTitle}>{topic.topic_name}</span>
                <span className={styles.listMeta}>
                  <span>{topic.subject_name}</span>
                  <RatingTag
                    label="Understanding"
                    text={
                      topic.average_understanding_rating === null
                        ? null
                        : formatUnderstandingLabel(topic.average_understanding_rating)
                    }
                  />
                  <RatingTag
                    label="Difficulty"
                    text={
                      topic.average_difficulty_rating === null
                        ? null
                        : formatDifficultyLabel(topic.average_difficulty_rating)
                    }
                  />
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
