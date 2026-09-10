import Link from "next/link";
import { CheckCircle2, Play, Sparkles } from "lucide-react";

import { formatRelativeTime } from "@/lib/format";
import styles from "./subjects.module.css";

export interface ContinueLearningTarget {
  topicId: number;
  topicName: string;
  lastStudiedAt: string | null;
  reason: "recent" | "in_progress" | "not_started";
}

interface ContinueLearningCardProps {
  subjectId: number;
  target: ContinueLearningTarget | null;
  hasTopics: boolean;
  allTopicsCompleted: boolean;
}

export function ContinueLearningCard({
  subjectId,
  target,
  hasTopics,
  allTopicsCompleted,
}: ContinueLearningCardProps) {
  if (!hasTopics) {
    return (
      <div className={`card ${styles.card} ${styles.continueCard}`}>
        <span className={styles.continueEyebrow}>
          <Sparkles size={14} aria-hidden="true" />
          Continue learning
        </span>
        <div className={styles.continueBody}>
          <div className={styles.continueInfo}>
            <h2 className={styles.continueTopic}>Add your first topic to get started</h2>
            <p className={styles.continueMeta}>
              Break this subject into topics so you know exactly what to study.
            </p>
          </div>
          <Link href={`/subjects/${subjectId}/topics`} className={`btn btn-primary ${styles.continueAction}`}>
            Add a topic
          </Link>
        </div>
      </div>
    );
  }

  if (!target) {
    return (
      <div className={`card ${styles.card} ${styles.continueCard}`}>
        <span className={styles.continueEyebrow}>
          <CheckCircle2 size={14} aria-hidden="true" />
          Continue learning
        </span>
        <div className={styles.continueBody}>
          <div className={styles.continueInfo}>
            <h2 className={styles.continueTopic}>Every topic here is complete</h2>
            <p className={styles.continueMeta}>
              {allTopicsCompleted
                ? "Nice work. You can still revisit any topic for revision."
                : "You can still revisit any topic for revision."}
            </p>
          </div>
          <Link href={`/study?subjectId=${subjectId}`} className={`btn btn-secondary ${styles.continueAction}`}>
            <Play size={16} aria-hidden="true" />
            Study anyway
          </Link>
        </div>
      </div>
    );
  }

  const metaText =
    target.reason === "recent" && target.lastStudiedAt
      ? `Last studied ${formatRelativeTime(target.lastStudiedAt)}`
      : target.reason === "in_progress"
        ? "In progress"
        : "Not started yet";

  return (
    <div className={`card ${styles.card} ${styles.continueCard}`}>
      <span className={styles.continueEyebrow}>
        <Sparkles size={14} aria-hidden="true" />
        Continue learning
      </span>
      <div className={styles.continueBody}>
        <div className={styles.continueInfo}>
          <h2 className={styles.continueTopic}>{target.topicName}</h2>
          <p className={styles.continueMeta}>{metaText}</p>
        </div>
        <Link
          href={`/study?subjectId=${subjectId}&topicId=${target.topicId}`}
          className={`btn btn-primary ${styles.continueAction}`}
        >
          <Play size={16} aria-hidden="true" />
          Study Now
        </Link>
      </div>
    </div>
  );
}
