import { CheckCircle2, Target } from "lucide-react";

import type { WeakTopic } from "@/lib/subject-api";
import { formatDifficultyLabel, formatUnderstandingLabel } from "@/lib/format";
import styles from "./subjects.module.css";

const VISIBLE_LIMIT = 3;

function RatingTag({ label, text }: { label: string; text: string | null }) {
  if (text === null) return null;
  return (
    <span className={`${styles.tag} ${styles.tagWarning}`}>
      {label}: {text}
    </span>
  );
}

export function NeedsAttentionSection({ topics }: { topics: WeakTopic[] }) {
  const visible = topics.slice(0, VISIBLE_LIMIT);

  return (
    <div className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Needs attention</h2>
      </div>

      <div className={`card ${styles.card}`}>
        {visible.length === 0 ? (
          <div className={styles.emptyState} style={{ padding: 0 }}>
            <CheckCircle2 size={18} color="var(--color-success)" aria-hidden="true" />
            <strong>No topics need extra attention right now</strong>
            <p>Keep studying and we&apos;ll flag topics here if they could use another look.</p>
          </div>
        ) : (
          <div className={styles.list}>
            {visible.map((topic) => (
              <div key={topic.topic_id} className={styles.listRow}>
                <span className={styles.listIcon}>
                  <Target size={16} aria-hidden="true" />
                </span>
                <div className={styles.listBody}>
                  <span className={styles.listTitle}>{topic.topic_name}</span>
                  <span className={styles.listMeta}>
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
    </div>
  );
}
