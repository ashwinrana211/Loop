import Link from "next/link";
import { ArrowRight, ClipboardList, PartyPopper } from "lucide-react";

import type { UpcomingAssignment } from "@/lib/dashboard-api";
import { formatDueIn, formatShortDate } from "@/lib/format";
import styles from "./dashboard.module.css";

function isDueSoon(dueDate: string): boolean {
  const diffDays = Math.round((new Date(dueDate).getTime() - Date.now()) / 86_400_000);
  return diffDays <= 2;
}

export function UpcomingAssignmentsSection({ items }: { items: UpcomingAssignment[] }) {
  return (
    <div className={`card ${styles.card} ${styles.section}`}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Upcoming assignments</h2>
        {items.length > 0 && (
          <Link href="/assignments" className={styles.sectionLink}>
            View all
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>

      {items.length === 0 ? (
        <div className={styles.emptyState}>
          <PartyPopper size={18} color="var(--color-success)" aria-hidden="true" />
          <strong>You&apos;re all caught up</strong>
          <p>No assignments due soon.</p>
        </div>
      ) : (
        <div className={styles.list}>
          {items.map((assignment) => {
            const dueSoon = isDueSoon(assignment.due_date);
            return (
              <div key={assignment.assignment_id} className={styles.listRow}>
                <span className={styles.listIcon}>
                  <ClipboardList size={16} aria-hidden="true" />
                </span>
                <div className={styles.listBody}>
                  <span className={styles.listTitle}>{assignment.title}</span>
                  <span className={styles.listMeta}>
                    <span>{assignment.subject_name}</span>
                    <span
                      className={`${styles.tag} ${dueSoon ? styles.tagWarning : styles.tagNeutral}`}
                      title={formatShortDate(assignment.due_date)}
                    >
                      {formatDueIn(assignment.due_date)}
                    </span>
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
