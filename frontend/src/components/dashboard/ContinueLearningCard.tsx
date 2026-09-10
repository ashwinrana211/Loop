import Link from "next/link";
import { Play, Sparkles } from "lucide-react";

import type { ContinueLearning, LearningStart, SubjectSummary } from "@/lib/dashboard-api";
import { formatActivityLabel, formatMinutes, formatRelativeTime } from "@/lib/format";
import dashboardStyles from "./dashboard.module.css";
import styles from "./ContinueLearningCard.module.css";

interface ContinueLearningCardProps {
  data: ContinueLearning | null;
  learningStart?: LearningStart | null;
  subjects?: SubjectSummary[];
}

export function ContinueLearningCard({ data, learningStart, subjects = [] }: ContinueLearningCardProps) {
  if (!data) {
    const firstSubject = subjects[0];
    const href = learningStart
      ? learningStart.conversation_id
        ? `/assistant?conversationId=${learningStart.conversation_id}&start=1`
        : `/assistant?subjectId=${learningStart.subject_id}&topicId=${learningStart.topic_id}`
      : firstSubject ? `/subjects/${firstSubject.subject_id}/topics` : "/get-started";
    return (
      <div className={`card ${dashboardStyles.card} ${styles.card}`}>
        <div className={dashboardStyles.emptyState}>
          <strong>{learningStart ? learningStart.topic_name : firstSubject ? `Choose a topic in ${firstSubject.subject_name}` : "Choose something to learn"}</strong>
          <p>{learningStart
            ? `${learningStart.subject_name} · ${learningStart.conversation_id ? "Your most recent topic conversation. Pick up with Edith." : "An unfinished topic to start with. Ask Edith for a short explanation and an example."}`
            : firstSubject ? "Open your topics to choose what to learn or review next." : "Tell Edith your goal and review a small starting outline. You can edit everything before saving."}</p>
          <Link href={href} className="btn btn-primary">{learningStart ? learningStart.conversation_id ? "Continue learning" : "Start learning" : firstSubject ? "Choose a topic" : "Find my starting point"}</Link>
          {!firstSubject && <Link href="/assistant?skipSetup=1">Just chat with Edith</Link>}
        </div>
      </div>
    );
  }

  const lastTouched = data.ended_at ?? data.started_at;

  const href = `/study?subjectId=${data.subject_id}&topicId=${data.topic_id}`;

  return (
    <div className={`card ${dashboardStyles.card} ${styles.card}`}>
      <div className={styles.eyebrow}>
        <Sparkles size={15} aria-hidden="true" />
        Continue learning
      </div>

      <div className={styles.body}>
        <div className={styles.info}>
          <h3 className={styles.topic}>{data.topic_name}</h3>
          <p className={styles.subject}>{data.subject_name}</p>

          <div className={styles.meta}>
            <span className={`${dashboardStyles.tag} ${dashboardStyles.tagPrimary}`}>
              {formatActivityLabel(data.activity_type)}
            </span>
            <span>{formatRelativeTime(lastTouched)}</span>
            {data.duration_minutes !== null && <span>{formatMinutes(data.duration_minutes)} session</span>}
          </div>
        </div>

        <Link href={href} className={`btn btn-primary ${styles.action}`}>
          <Play size={16} aria-hidden="true" />
          Continue
        </Link>
      </div>
    </div>
  );
}
