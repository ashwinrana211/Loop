import Link from "next/link";
import { ArrowRight, BookOpen, ChevronRight, History, User } from "lucide-react";

import { formatMinutes, formatRelativeTime } from "@/lib/format";
import styles from "./study.module.css";

export interface RecentSession {
  id: string;
  subjectId: number;
  subjectName: string;
  topicName: string | null;
  durationMinutes: number | null;
  understandingRating: number | null;
  startedAt: string;
}

function ratingPillClass(rating: number): string {
  if (rating >= 4) return styles.ratingPillHigh;
  if (rating >= 3) return styles.ratingPillMid;
  return styles.ratingPillLow;
}

export function RecentSessionsList({ items }: { items: RecentSession[] }) {
  return (
    <div className={styles.recentSection}>
      <div className={styles.recentHeader}>
        <h2 className={styles.recentHeading}>Recent sessions</h2>
        {items.length > 0 && (
          <Link href="/subjects" className={styles.recentViewAll}>
            View all
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        )}
      </div>

      {items.length === 0 ? (
        <div className={`card ${styles.stateCard}`}>
          <span className={styles.stateIcon}>
            <History size={20} aria-hidden="true" />
          </span>
          <strong className={styles.stateTitle}>No study sessions yet</strong>
          <p className={styles.stateMessage}>Start your first session above and it&apos;ll show up here.</p>
        </div>
      ) : (
        <div className={styles.recentList}>
          {items.map((item) => (
            <Link
              key={item.id}
              href={`/subjects/${item.subjectId}`}
              className={`card ${styles.recentRow}`}
            >
              <span className={styles.recentIcon}>
                {item.topicName ? (
                  <BookOpen size={16} aria-hidden="true" />
                ) : (
                  <User size={16} aria-hidden="true" />
                )}
              </span>
              <div className={styles.recentBody}>
                <span className={styles.recentTitle}>{item.topicName ?? item.subjectName}</span>
                {item.topicName && (
                  <span className={styles.recentMeta}>
                    <span>{item.subjectName}</span>
                  </span>
                )}
              </div>
              <div className={styles.recentTrailing}>
                {item.durationMinutes !== null && (
                  <span className={styles.recentDuration}>{formatMinutes(item.durationMinutes)}</span>
                )}
                <span className={styles.recentDate}>{formatRelativeTime(item.startedAt)}</span>
              </div>
              {item.understandingRating !== null && (
                <span className={`${styles.ratingPill} ${ratingPillClass(item.understandingRating)}`}>
                  {item.understandingRating}/5
                </span>
              )}
              <ChevronRight size={16} className={styles.metaIcon} aria-hidden="true" />
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
