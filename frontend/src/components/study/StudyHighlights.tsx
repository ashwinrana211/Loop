import { Flame, Target } from "lucide-react";

import type { DashboardWeakTopic } from "@/lib/dashboard-api";
import styles from "./study.module.css";

interface StudyHighlightsProps {
  streakDays: number;
  weakTopics: DashboardWeakTopic[];
  isStarting: boolean;
  onStudyTopic: (subjectId: number, topicId: number) => void;
}

export function StudyHighlights({ streakDays, weakTopics, isStarting, onStudyTopic }: StudyHighlightsProps) {
  if (streakDays === 0 && weakTopics.length === 0) {
    return null;
  }

  return (
    <div className={styles.highlightsRow}>
      {streakDays > 0 && (
        <div className={`card ${styles.streakBanner}`}>
          <span className={styles.streakIcon} aria-hidden="true">
            🔥
          </span>
          <span className={styles.streakText}>
            <span className={styles.streakCount}>{streakDays}-day streak</span> — keep it going!
          </span>
        </div>
      )}

      {weakTopics.length > 0 && (
        <div className={`card ${styles.weakTopicsCard}`}>
          <span className={styles.weakTopicsHeading}>
            <Target size={15} className={styles.weakTopicsHeadingIcon} aria-hidden="true" />
            Could use some attention
          </span>
          <div className={styles.weakTopicChips}>
            {weakTopics.map((topic) => (
              <div key={`${topic.subject_id}-${topic.topic_id}`} className={styles.weakTopicChip}>
                <div className={styles.weakTopicChipBody}>
                  <span className={styles.weakTopicChipName}>{topic.topic_name}</span>
                  <span className={styles.weakTopicChipSubject}>{topic.subject_name}</span>
                </div>
                <button
                  type="button"
                  className={styles.weakTopicChipButton}
                  disabled={isStarting}
                  onClick={() => onStudyTopic(topic.subject_id, topic.topic_id)}
                >
                  <Flame size={12} aria-hidden="true" />
                  Study now
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
