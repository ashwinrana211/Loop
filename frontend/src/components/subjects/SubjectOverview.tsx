import { CheckCircle2, Clock, Gauge, Layers, Brain } from "lucide-react";

import type { SubjectProgress } from "@/lib/subject-api";
import { formatDifficultyLabel, formatMinutes, formatStatusLabel, formatUnderstandingLabel } from "@/lib/format";
import { ProgressRing } from "@/components/ui/ProgressRing";
import styles from "./subjects.module.css";

const LEARNING_STATE_TAG_CLASS = {
  not_started: "tagNeutral",
  in_progress: "tagPrimary",
  completed: "tagSuccess",
} as const;

export function SubjectOverview({ progress }: { progress: SubjectProgress }) {
  const hasTopics = progress.total_topics > 0;

  return (
    <div className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Overview</h2>
        <span className={`${styles.tag} ${styles[LEARNING_STATE_TAG_CLASS[progress.learning_state]]}`}>
          {formatStatusLabel(progress.learning_state)}
        </span>
      </div>

      <div className={`card ${styles.card} ${styles.heroCard}`}>
        {hasTopics ? (
          <>
            <ProgressRing value={progress.completion_percentage}>
              <span className={styles.heroPercentValue}>{progress.completion_percentage.toFixed(0)}%</span>
            </ProgressRing>
            <div className={styles.heroBody}>
              <span className={styles.heroLabel}>Topic completion</span>
              <div className={styles.heroBreakdown}>
                <span className={`${styles.breakdownDot} ${styles.dotSuccess}`} />
                {progress.completed_topics} completed
                <span className={`${styles.breakdownDot} ${styles.dotPrimary}`} />
                {progress.in_progress_topics} in progress
                <span className={`${styles.breakdownDot} ${styles.dotNeutral}`} />
                {progress.not_started_topics} not started
              </div>
            </div>
          </>
        ) : (
          <div className={styles.emptyState} style={{ padding: 0 }}>
            <strong>No topics to track yet</strong>
            <p>Once this subject has topics, your completion progress will show up here.</p>
          </div>
        )}
      </div>

      <div className={styles.overviewGrid}>
        <div className={`card ${styles.statCard}`}>
          <span className={`${styles.statIcon} ${styles.statIconNeutral}`}>
            <Layers size={17} aria-hidden="true" />
          </span>
          <div className={styles.statBody}>
            <span className={styles.statValue}>{progress.total_study_sessions}</span>
            <span className={styles.statLabel}>study sessions</span>
          </div>
        </div>

        <div className={`card ${styles.statCard}`}>
          <span className={`${styles.statIcon} ${styles.statIconNeutral}`}>
            <Clock size={17} aria-hidden="true" />
          </span>
          <div className={styles.statBody}>
            <span className={styles.statValue}>{formatMinutes(progress.total_study_minutes)}</span>
            <span className={styles.statLabel}>total study time</span>
          </div>
        </div>

        <div className={`card ${styles.statCard}`}>
          <span className={`${styles.statIcon} ${styles.statIconNeutral}`}>
            <Brain size={17} aria-hidden="true" />
          </span>
          <div className={styles.statBody}>
            <span className={styles.statValue}>
              {progress.average_understanding_rating === null
                ? "Not rated yet"
                : formatUnderstandingLabel(progress.average_understanding_rating)}
            </span>
            <span className={styles.statLabel}>avg. understanding</span>
          </div>
        </div>

        <div className={`card ${styles.statCard}`}>
          <span className={`${styles.statIcon} ${styles.statIconNeutral}`}>
            <Gauge size={17} aria-hidden="true" />
          </span>
          <div className={styles.statBody}>
            <span className={styles.statValue}>
              {progress.average_difficulty_rating === null
                ? "Not rated yet"
                : formatDifficultyLabel(progress.average_difficulty_rating)}
            </span>
            <span className={styles.statLabel}>avg. difficulty</span>
          </div>
        </div>
      </div>

      {hasTopics && progress.completion_percentage === 100 && (
        <div className={`card ${styles.card} ${styles.successBanner}`}>
          <CheckCircle2 size={18} color="var(--color-success)" aria-hidden="true" />
          <span>Every topic in this subject is complete. Nice work.</span>
        </div>
      )}
    </div>
  );
}
