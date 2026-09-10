import { BookOpen, ClipboardCheck, Dumbbell, History, RotateCcw } from "lucide-react";

import type { RecentActivityItem } from "@/lib/subject-api";
import type { ActivityType } from "@/lib/dashboard-api";
import { formatActivityLabel, formatMinutes, formatRelativeTime } from "@/lib/format";
import styles from "./subjects.module.css";

const VISIBLE_LIMIT = 4;

const ACTIVITY_ICONS: Record<ActivityType, typeof BookOpen> = {
  study: BookOpen,
  revision: RotateCcw,
  practice: Dumbbell,
  assignment: ClipboardCheck,
};

export function SubjectRecentActivity({ items }: { items: RecentActivityItem[] }) {
  const visible = items.slice(0, VISIBLE_LIMIT);

  return (
    <div className={styles.section}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.sectionTitle}>Recent activity</h2>
      </div>

      <div className={`card ${styles.card}`}>
        {visible.length === 0 ? (
          <div className={styles.emptyState} style={{ padding: 0 }}>
            <History size={18} aria-hidden="true" />
            <strong>No activity yet</strong>
            <p>Once you study something in this subject, it&apos;ll show up here.</p>
          </div>
        ) : (
          <div className={styles.list}>
            {visible.map((item) => {
              const Icon = ACTIVITY_ICONS[item.activity_type];
              return (
                <div key={item.session_id} className={styles.listRow}>
                  <span className={styles.listIcon}>
                    <Icon size={16} aria-hidden="true" />
                  </span>
                  <div className={styles.listBody}>
                    <span className={styles.listTitle}>{item.topic_name ?? "General study"}</span>
                    <span className={styles.listMeta}>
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
    </div>
  );
}
