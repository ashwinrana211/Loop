"use client";

import Link from "next/link";
import { GraduationCap, Play, Target } from "lucide-react";

import type { Subject, SubjectProgress, Topic, TopicProgress } from "@/lib/subject-api";
import { buildTopicTree, flattenTopicOptions } from "@/lib/topic-tree";
import { Button } from "@/components/ui/Button";
import { StudyStats } from "./StudyStats";
import styles from "./study.module.css";

const NO_TOPIC = "";
export const GOAL_OPTIONS = [15, 25, 45, 60] as const;

interface StudySetupProps {
  subjects: Subject[];
  topics: Topic[];
  selectedSubjectId: number | null;
  onSubjectChange: (subjectId: number) => void;
  selectedTopicId: number | null;
  onTopicChange: (topicId: number | null) => void;
  subjectProgress: SubjectProgress | null;
  topicProgress: TopicProgress | null;
  goalMinutes: number | null;
  onGoalChange: (goalMinutes: number | null) => void;
  isStarting: boolean;
  startError: string | null;
  onStart: (subjectId: number, topicId: number | null, goalMinutes: number | null) => void;
}

export function StudySetup({
  subjects,
  topics,
  selectedSubjectId,
  onSubjectChange,
  selectedTopicId,
  onTopicChange,
  subjectProgress,
  topicProgress,
  goalMinutes,
  onGoalChange,
  isStarting,
  startError,
  onStart,
}: StudySetupProps) {
  const topicOptions = flattenTopicOptions(buildTopicTree(topics));

  function handleStart() {
    if (selectedSubjectId === null) return;
    onStart(selectedSubjectId, selectedTopicId, goalMinutes);
  }

  if (subjects.length === 0) {
    return (
      <div className={`card ${styles.stateCard}`}>
        <strong className={styles.stateTitle}>Create a subject to start studying</strong>
        <p className={styles.stateMessage}>
          Study sessions belong to a subject. Add one first, then come back here.
        </p>
        <div className={styles.stateActions}>
          <Link href="/subjects" className="btn btn-primary">
            Go to Subjects
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className={`card ${styles.setupCard}`}>
      <div className={styles.setupHeader}>
        <span className={styles.eyebrow}>Study</span>
        <h1 className={styles.title}>What would you like to study today?</h1>
        <p className={styles.subtitle}>Pick a subject and optionally a topic to start your study session.</p>
      </div>

      <div className={styles.selectorGrid}>
        <div className={styles.selectorCard}>
          <span className={styles.selectorIcon}>
            <GraduationCap size={18} aria-hidden="true" />
          </span>
          <div className={styles.selectorBody}>
            <label htmlFor="study-subject" className={styles.selectorLabel}>
              Subject
            </label>
            <select
              id="study-subject"
              className={styles.select}
              value={selectedSubjectId ?? ""}
              disabled={isStarting}
              onChange={(e) => onSubjectChange(Number(e.target.value))}
            >
              {subjects.map((subject) => (
                <option key={subject.id} value={subject.id}>
                  {subject.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.selectorCard}>
          <span className={styles.selectorIcon}>
            <Target size={18} aria-hidden="true" />
          </span>
          <div className={styles.selectorBody}>
            <label htmlFor="study-topic" className={styles.selectorLabel}>
              Topic (optional)
            </label>
            <select
              id="study-topic"
              className={styles.select}
              value={selectedTopicId ?? NO_TOPIC}
              disabled={isStarting || topicOptions.length === 0}
              onChange={(e) => onTopicChange(e.target.value === NO_TOPIC ? null : Number(e.target.value))}
            >
              <option value={NO_TOPIC}>
                {topicOptions.length === 0 ? "No topics yet" : "No specific topic"}
              </option>
              {topicOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {"— ".repeat(option.depth)}
                  {option.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <StudyStats topicProgress={topicProgress} subjectProgress={subjectProgress} />

      <div className={styles.fieldGroup}>
        <span className="label">Goal (optional)</span>
        <div className={styles.goalRow}>
          <button
            type="button"
            className={`${styles.goalChip} ${goalMinutes === null ? styles.goalChipActive : ""}`}
            onClick={() => onGoalChange(null)}
            disabled={isStarting}
          >
            No goal
          </button>
          {GOAL_OPTIONS.map((minutes) => (
            <button
              key={minutes}
              type="button"
              className={`${styles.goalChip} ${goalMinutes === minutes ? styles.goalChipActive : ""}`}
              onClick={() => onGoalChange(minutes)}
              disabled={isStarting}
            >
              {minutes} min
            </button>
          ))}
        </div>
      </div>

      {startError && (
        <p className="form-error" role="alert">
          {startError}
        </p>
      )}

      <Button
        className={styles.startButton}
        onClick={handleStart}
        disabled={selectedSubjectId === null}
        isLoading={isStarting}
        loadingLabel="Starting..."
      >
        <Play size={16} aria-hidden="true" />
        Start Studying
      </Button>
    </div>
  );
}
