import Link from "next/link";
import { BookOpen, Clock, ListChecks, SearchX, Sparkles } from "lucide-react";

import type { LibrarySubject } from "@/lib/subject-library";
import { formatMinutes, formatRelativeTime, formatStatusLabel } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import styles from "./SubjectsLibrary.module.css";

const LEARNING_STATE_TAG_CLASS = {
  not_started: "tagNeutral",
  in_progress: "tagPrimary",
  completed: "tagSuccess",
} as const;

function SubjectCard({ subject }: { subject: LibrarySubject }) {
  const hasTopics = subject.topic_count > 0;

  return (
    <Link href={`/subjects/${subject.id}`} className={`card ${styles.card}`}>
      <div className={styles.cardHeader}>
        <span className={styles.subjectIcon}>
          <BookOpen size={16} aria-hidden="true" />
        </span>
        <h3 className={styles.subjectName}>{subject.name}</h3>
        <span className={`${styles.tag} ${styles[LEARNING_STATE_TAG_CLASS[subject.learning_state]]}`}>
          {formatStatusLabel(subject.learning_state)}
        </span>
      </div>

      {subject.description && <p className={styles.description}>{subject.description}</p>}

      {hasTopics ? (
        <>
          <span className={styles.topicSummary}>
            {subject.topic_count} {subject.topic_count === 1 ? "Topic" : "Topics"} ·{" "}
            {subject.completed_topic_count} Completed
          </span>
          <div className={styles.progressTrack}>
            <div
              className={styles.progressFill}
              style={{ width: `${Math.min(100, Math.max(0, subject.completion_percentage))}%` }}
            />
          </div>
          <span className={styles.progressLabel}>{subject.completion_percentage.toFixed(0)}% complete</span>
        </>
      ) : (
        <span className={styles.topicSummary}>No topics yet</span>
      )}

      <div className={styles.cardFooter}>
        <span className={styles.footerStat}>
          <Clock size={13} aria-hidden="true" />
          {subject.total_study_minutes > 0 ? formatMinutes(subject.total_study_minutes) : "No study time yet"}
        </span>
        <span className={styles.footerStat}>
          <ListChecks size={13} aria-hidden="true" />
          {subject.last_studied_at ? `Studied ${formatRelativeTime(subject.last_studied_at)}` : "Not studied yet"}
        </span>
      </div>
    </Link>
  );
}

interface SubjectLibraryGridProps {
  subjects: LibrarySubject[];
  hasAnySubjects: boolean;
  searchActive: boolean;
  onClearSearch: () => void;
  onCreateFirst: () => void;
}

export function SubjectLibraryGrid({
  subjects,
  hasAnySubjects,
  searchActive,
  onClearSearch,
  onCreateFirst,
}: SubjectLibraryGridProps) {
  if (!hasAnySubjects) {
    return (
      <div className={`card ${styles.stateCard}`}>
        <span className={styles.stateIcon}>
          <Sparkles size={22} aria-hidden="true" />
        </span>
        <strong className={styles.stateTitle}>You haven&apos;t added any subjects yet</strong>
        <p className={styles.stateMessage}>Start by adding a subject you&apos;re currently studying.</p>
        <div className={styles.stateActions}>
          <Button onClick={onCreateFirst}>Create your first subject</Button>
        </div>
      </div>
    );
  }

  if (subjects.length === 0 && searchActive) {
    return (
      <div className={`card ${styles.stateCard}`}>
        <span className={styles.stateIcon}>
          <SearchX size={22} aria-hidden="true" />
        </span>
        <strong className={styles.stateTitle}>No subjects found</strong>
        <p className={styles.stateMessage}>Try a different search term, or clear the search.</p>
        <div className={styles.stateActions}>
          <Button variant="secondary" onClick={onClearSearch}>
            Clear search
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.grid}>
      {subjects.map((subject) => (
        <SubjectCard key={subject.id} subject={subject} />
      ))}
    </div>
  );
}
