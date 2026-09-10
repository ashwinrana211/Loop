import { BookOpen, Flame, Gauge, Clock } from "lucide-react";

import type { LibrarySubject } from "@/lib/subject-library";
import { formatMinutes } from "@/lib/format";
import styles from "./SubjectsLibrary.module.css";

interface SubjectsSummaryBarProps {
  subjects: LibrarySubject[];
  activeSubjects: number;
  totalStudyMinutes: number;
}

export function SubjectsSummaryBar({ subjects, activeSubjects, totalStudyMinutes }: SubjectsSummaryBarProps) {
  const totalTopics = subjects.reduce((sum, s) => sum + s.topic_count, 0);
  const completedTopics = subjects.reduce((sum, s) => sum + s.completed_topic_count, 0);
  const overallPercentage = totalTopics > 0 ? (completedTopics / totalTopics) * 100 : 0;

  return (
    <div className={styles.summaryGrid}>
      <div className={`card ${styles.summaryCard}`}>
        <BookOpen size={16} color="var(--color-text-muted)" aria-hidden="true" />
        <span className={styles.summaryValue}>{subjects.length}</span>
        <span className={styles.summaryLabel}>total subjects</span>
      </div>

      <div className={`card ${styles.summaryCard}`}>
        <Flame size={16} color="var(--color-text-muted)" aria-hidden="true" />
        <span className={styles.summaryValue}>{activeSubjects}</span>
        <span className={styles.summaryLabel}>active subjects</span>
      </div>

      <div className={`card ${styles.summaryCard}`}>
        <Gauge size={16} color="var(--color-text-muted)" aria-hidden="true" />
        <span className={styles.summaryValue}>
          {totalTopics > 0 ? `${overallPercentage.toFixed(0)}%` : "—"}
        </span>
        <span className={styles.summaryLabel}>overall progress</span>
      </div>

      <div className={`card ${styles.summaryCard}`}>
        <Clock size={16} color="var(--color-text-muted)" aria-hidden="true" />
        <span className={styles.summaryValue}>{formatMinutes(totalStudyMinutes)}</span>
        <span className={styles.summaryLabel}>total study time</span>
      </div>
    </div>
  );
}
