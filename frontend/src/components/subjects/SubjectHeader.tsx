import Link from "next/link";
import { ArrowLeft, BookOpen, Feather, Trash2 } from "lucide-react";

import type { Subject, SubjectProgress } from "@/lib/subject-api";
import styles from "./subjects.module.css";

interface SubjectHeaderProps {
  subject: Subject;
  progress: SubjectProgress;
  onDeleteClick: () => void;
}

export function SubjectHeader({ subject, progress, onDeleteClick }: SubjectHeaderProps) {
  const hasTopics = progress.total_topics > 0;

  return (
    <div className={styles.headerWrap}>
      <Link href="/subjects" className={styles.backLink}>
        <ArrowLeft size={14} aria-hidden="true" />
        All subjects
      </Link>

      <div className={`card ${styles.headerCard}`}>
        <div className={styles.headerTop}>
          <span className={styles.headerIcon}>
            <BookOpen size={22} aria-hidden="true" />
          </span>
          <div className={styles.headerText}>
            <h1 className={styles.title}>{subject.name}</h1>
            {subject.description && <p className={styles.description}>{subject.description}</p>}
          </div>
          <div className={styles.headerActions}>
            <Link href={`/assistant?subjectId=${subject.id}`} className="btn btn-secondary">
              <Feather size={15} aria-hidden="true" />
              Ask Edith
            </Link>
            <button
              type="button"
              className={styles.deleteSubjectButton}
              onClick={onDeleteClick}
              aria-label={`Delete ${subject.name}`}
              title="Delete subject"
            >
              <Trash2 size={16} aria-hidden="true" />
            </button>
          </div>
        </div>

        {hasTopics && (
          <div className={styles.headerPill}>
            <span className={styles.headerPillDot} />
            {progress.completion_percentage.toFixed(0)}% complete · {progress.completed_topics}/
            {progress.total_topics} topics
          </div>
        )}
      </div>
    </div>
  );
}
