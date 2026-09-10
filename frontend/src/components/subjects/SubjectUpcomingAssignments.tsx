import Link from "next/link";
import { ArrowRight, ClipboardList, PartyPopper } from "lucide-react";

import type { Assignment } from "@/lib/assignment-api";
import { formatDueIn, formatShortDate } from "@/lib/format";
import styles from "./subjects.module.css";

const VISIBLE_LIMIT = 3;

function isDueSoon(dueDate: string): boolean {
  const diffDays = Math.round((new Date(dueDate).getTime() - Date.now()) / 86_400_000);
  return diffDays <= 2;
}

interface SubjectUpcomingAssignmentsProps {
  subjectId: number;
  assignments: Assignment[];
}

export function SubjectUpcomingAssignments({ subjectId, assignments }: SubjectUpcomingAssignmentsProps) {
  const upcoming = assignments
    .filter((a) => a.status !== "completed")
    .sort((a, b) => {
      if (a.due_date === null && b.due_date === null) return 0;
      if (a.due_date === null) return 1;
      if (b.due_date === null) return -1;
      return new Date(a.due_date).getTime() - new Date(b.due_date).getTime();
    })
    .slice(0, VISIBLE_LIMIT);

  return (
    <div className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Upcoming assignments</h2>
        {assignments.length > 0 && (
          <Link href={`/subjects/${subjectId}/assignments`} className={styles.sectionLink}>
            View all
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className={`card ${styles.card}`}>
        {upcoming.length === 0 ? (
          <div className={styles.emptyState} style={{ padding: 0 }}>
            <PartyPopper size={18} color="var(--color-success)" aria-hidden="true" />
            <strong>You&apos;re all caught up</strong>
            <p>No outstanding assignments for this subject.</p>
          </div>
        ) : (
          <div className={styles.list}>
            {upcoming.map((assignment) => (
              <div key={assignment.id} className={styles.listRow}>
                <span className={styles.listIcon}>
                  <ClipboardList size={16} aria-hidden="true" />
                </span>
                <div className={styles.listBody}>
                  <span className={styles.listTitle}>{assignment.title}</span>
                  {assignment.due_date && (
                    <span className={styles.listMeta}>
                      <span
                        className={`${styles.tag} ${isDueSoon(assignment.due_date) ? styles.tagWarning : styles.tagNeutral}`}
                        title={formatShortDate(assignment.due_date)}
                      >
                        {formatDueIn(assignment.due_date)}
                      </span>
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
