import Link from "next/link";
import { ArrowRight, BookOpen, RotateCcw, Dumbbell, ClipboardCheck, History } from "lucide-react";

import type { ActivityType, DashboardActivityItem } from "@/lib/dashboard-api";
import { formatActivityLabel, formatMinutes, formatRelativeTime } from "@/lib/format";
import styles from "./dashboard.module.css";

const ACTIVITY_ICONS: Record<ActivityType, typeof BookOpen> = {
  study: BookOpen,
  revision: RotateCcw,
  practice: Dumbbell,
  assignment: ClipboardCheck,
};

export function RecentActivitySection({ items }: { items: DashboardActivityItem[] }) {
  return (
    <div className={`card ${styles.card} ${styles.section}`}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Recent activity</h2>
        {items.length > 0 && (
          // No dedicated activity history page yet - links to Subjects for
          // now; the natural future destination is a full activity log.
          <Link href="/subjects" className={styles.sectionLink}>
            View all
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>

      {items.length === 0 ? (
        <div className={styles.emptyState}>
          <History size={18} aria-hidden="true" />
          <strong>No activity yet</strong>
          <p>Once you start a study session, it&apos;ll show up here.</p>
        </div>
      ) : (
        <div className={styles.list}>
          {items.map((item) => {
            const Icon = ACTIVITY_ICONS[item.activity_type];
            return (
              <div key={item.session_id} className={styles.listRow}>
                <span className={styles.listIcon}>
                  <Icon size={16} aria-hidden="true" />
                </span>
                <div className={styles.listBody}>
                  <span className={styles.listTitle}>{item.topic_name ?? item.subject_name}</span>
                  <span className={styles.listMeta}>
                    {item.topic_name && <span>{item.subject_name}</span>}
                    <span className={`${styles.tag} ${styles.tagNeutral}`}>
                      {formatActivityLabel(item.activity_type)}
                    </span>
                    {item.duration_minutes !== null && <span>{formatMinutes(item.duration_minutes)}</span>}
                  </span>
                </div>
                <span className={styles.listTrailing}>{formatRelativeTime(item.started_at)}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
