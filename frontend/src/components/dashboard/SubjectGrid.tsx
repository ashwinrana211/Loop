import Link from "next/link";
import { ArrowRight, BookOpen, Clock, ListChecks } from "lucide-react";

import type { SubjectSummary } from "@/lib/dashboard-api";
import { formatMinutes, formatRelativeTime, formatStatusLabel } from "@/lib/format";
import dashboardStyles from "./dashboard.module.css";
import styles from "./SubjectGrid.module.css";

const LEARNING_STATE_TAG_CLASS = {
  not_started: "tagNeutral",
  in_progress: "tagPrimary",
  completed: "tagSuccess",
} as const;

function SubjectCard({ subject }: { subject: SubjectSummary }) {
  return (
    <Link href={`/subjects/${subject.subject_id}`} className={`card ${styles.card}`}>
      <div className={styles.cardHeader}>
        <span className={styles.subjectIcon}>
          <BookOpen size={16} aria-hidden="true" />
        </span>
        <h3 className={styles.subjectName}>{subject.subject_name}</h3>
        <span className={`${styles.tag} ${styles[LEARNING_STATE_TAG_CLASS[subject.learning_state]]}`}>
          {formatStatusLabel(subject.learning_state)}
        </span>
      </div>

      <div className={styles.progressTrack}>
        <div
          className={styles.progressFill}
          style={{ width: `${Math.min(100, Math.max(0, subject.completion_percentage))}%` }}
        />
      </div>
      <span className={styles.progressLabel}>{subject.completion_percentage.toFixed(0)}% complete</span>

      <div className={styles.statsRow}>
        <span className={styles.statItem}>
          <ListChecks size={14} aria-hidden="true" />
          {subject.completed_topic_count}/{subject.topic_count} topics
        </span>
        <span className={styles.statItem}>
          <Clock size={14} aria-hidden="true" />
          {formatMinutes(subject.total_study_minutes)}
        </span>
      </div>

      <span className={styles.lastStudied}>
        {subject.last_studied_at
          ? `Studied ${formatRelativeTime(subject.last_studied_at)}`
          : "Not studied yet"}
      </span>
    </Link>
  );
}

// The dashboard shows a highlights snapshot, not the full list - cap it so
// the page stays scannable no matter how many subjects a user has. Subjects
// already arrive sorted most-recently-studied first.
const DASHBOARD_SUBJECT_LIMIT = 6;

export function SubjectGrid({ subjects }: { subjects: SubjectSummary[] }) {
  const visibleSubjects = subjects.slice(0, DASHBOARD_SUBJECT_LIMIT);
  const hasMore = subjects.length > DASHBOARD_SUBJECT_LIMIT;

  return (
    <div className={dashboardStyles.section}>
      <div className={dashboardStyles.sectionHeader}>
        <h2 className={dashboardStyles.sectionTitle}>My subjects</h2>
        {subjects.length > 0 && (
          <Link href="/subjects" className={dashboardStyles.sectionLink}>
            View all
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>

      {subjects.length === 0 ? (
        <div className={`card ${dashboardStyles.card}`}>
          <div className={dashboardStyles.emptyState}>
            <strong>No subjects yet</strong>
            <p>Add your first subject to start tracking topics, notes, and progress.</p>
            <Link href="/subjects" className="btn btn-primary">
              Get started
            </Link>
          </div>
        </div>
      ) : (
        <>
          <div className={styles.grid}>
            {visibleSubjects.map((subject) => (
              <SubjectCard key={subject.subject_id} subject={subject} />
            ))}
          </div>
          {hasMore && (
            <p className={dashboardStyles.sectionHint}>
              Showing {DASHBOARD_SUBJECT_LIMIT} of {subjects.length} subjects.
            </p>
          )}
        </>
      )}
    </div>
  );
}
