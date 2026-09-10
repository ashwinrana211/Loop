import type { SubjectProgress, TopicProgress } from "@/lib/subject-api";
import { formatMinutes, formatUnderstandingLabel } from "@/lib/format";
import styles from "./study.module.css";

interface StudyStatsProps {
  topicProgress: TopicProgress | null;
  subjectProgress: SubjectProgress | null;
}

export function StudyStats({ topicProgress, subjectProgress }: StudyStatsProps) {
  const stats = topicProgress
    ? {
        minutes: topicProgress.direct_study_minutes,
        sessions: topicProgress.direct_study_session_count,
        understanding: topicProgress.average_understanding_rating,
      }
    : subjectProgress
      ? {
          minutes: subjectProgress.total_study_minutes,
          sessions: subjectProgress.total_study_sessions,
          understanding: subjectProgress.average_understanding_rating,
        }
      : null;

  if (!stats || stats.sessions === 0) {
    return null;
  }

  return (
    <div className={styles.statsRow}>
      <div className={styles.statChip}>
        <span className={styles.statValue}>{formatMinutes(stats.minutes)}</span>
        <span className={styles.statLabel}>time studied</span>
      </div>
      <div className={styles.statChip}>
        <span className={styles.statValue}>{stats.sessions}</span>
        <span className={styles.statLabel}>{stats.sessions === 1 ? "session" : "sessions"}</span>
      </div>
      <div className={styles.statChip}>
        <span className={styles.statValue}>
          {stats.understanding !== null ? formatUnderstandingLabel(stats.understanding) : "—"}
        </span>
        <span className={styles.statLabel}>avg. understanding</span>
      </div>
    </div>
  );
}
