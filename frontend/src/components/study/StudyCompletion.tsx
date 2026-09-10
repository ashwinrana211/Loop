"use client";

import { useState } from "react";
import { Calendar, Clock, GraduationCap, PartyPopper, Star, Target } from "lucide-react";

import { formatMinutes } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import styles from "./study.module.css";

const NOTES_MAX_LENGTH = 200;

function formatDateTime(date: Date): string {
  return date.toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function StarRating({
  value,
  onChange,
  label,
  disabled,
}: {
  value: number | null;
  onChange: (value: number | null) => void;
  label: string;
  disabled: boolean;
}) {
  return (
    <div className={styles.ratingCard}>
      <span className={styles.ratingQuestion}>{label}</span>
      <div className={styles.starRow} role="radiogroup" aria-label={label}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            className={styles.starButton}
            role="radio"
            aria-checked={value === star}
            aria-label={`${star} out of 5`}
            onClick={() => onChange(value === star ? null : star)}
            disabled={disabled}
          >
            <Star
              size={22}
              className={value !== null && star <= value ? styles.starFilled : undefined}
              fill={value !== null && star <= value ? "currentColor" : "none"}
              aria-hidden="true"
            />
          </button>
        ))}
      </div>
      <span className={styles.ratingValue}>{value !== null ? `${value}/5` : "Not rated"}</span>
    </div>
  );
}

interface StudyCompletionProps {
  subjectName: string;
  topicName: string | null;
  durationMinutes: number | null;
  completedAt: string;
  isSaving: boolean;
  saveError: string | null;
  onSave: (data: { understandingRating: number | null; difficultyRating: number | null; notes: string }) => void;
}

export function StudyCompletion({
  subjectName,
  topicName,
  durationMinutes,
  completedAt,
  isSaving,
  saveError,
  onSave,
}: StudyCompletionProps) {
  const [understanding, setUnderstanding] = useState<number | null>(null);
  const [difficulty, setDifficulty] = useState<number | null>(null);
  const [notes, setNotes] = useState("");

  function handleSubmit() {
    onSave({ understandingRating: understanding, difficultyRating: difficulty, notes });
  }

  return (
    <div className={`card ${styles.completionCard}`}>
      <div className={styles.completionSummary}>
        <span className={styles.completionIcon}>
          <PartyPopper size={24} aria-hidden="true" />
        </span>
        <h1 className={styles.completionTitle}>Session Complete!</h1>
        <p className={styles.subtitle}>
          Great job! You&apos;ve completed a{" "}
          {durationMinutes !== null ? formatMinutes(durationMinutes) : "study"} session.
        </p>
      </div>

      <div className={styles.metaGrid}>
        <div className={styles.metaCard}>
          <Clock size={16} className={styles.metaIcon} aria-hidden="true" />
          <div className={styles.metaBody}>
            <span className={styles.metaLabel}>Duration</span>
            <span className={styles.metaValue}>
              {durationMinutes !== null ? formatMinutes(durationMinutes) : "—"}
            </span>
          </div>
        </div>
        <div className={styles.metaCard}>
          <Calendar size={16} className={styles.metaIcon} aria-hidden="true" />
          <div className={styles.metaBody}>
            <span className={styles.metaLabel}>Date</span>
            <span className={styles.metaValue}>{formatDateTime(new Date(completedAt))}</span>
          </div>
        </div>
        <div className={styles.metaCard}>
          <GraduationCap size={16} className={styles.metaIcon} aria-hidden="true" />
          <div className={styles.metaBody}>
            <span className={styles.metaLabel}>Subject</span>
            <span className={styles.metaValue}>{subjectName}</span>
          </div>
        </div>
        <div className={styles.metaCard}>
          <Target size={16} className={styles.metaIcon} aria-hidden="true" />
          <div className={styles.metaBody}>
            <span className={styles.metaLabel}>Topic</span>
            <span className={styles.metaValue}>{topicName ?? "General"}</span>
          </div>
        </div>
      </div>

      <div className={styles.ratingsGrid}>
        <StarRating
          label="How well did you understand this?"
          value={understanding}
          onChange={setUnderstanding}
          disabled={isSaving}
        />
        <StarRating
          label="How difficult did you find it?"
          value={difficulty}
          onChange={setDifficulty}
          disabled={isSaving}
        />
      </div>

      <div className={styles.fieldGroup}>
        <label htmlFor="study-reflection" className="label">
          Any thoughts or reflections? <span style={{ fontWeight: 400 }}>(optional)</span>
        </label>
        <textarea
          id="study-reflection"
          className={`input ${styles.textarea}`}
          placeholder="What did you learn or struggle with?"
          value={notes}
          disabled={isSaving}
          maxLength={NOTES_MAX_LENGTH}
          onChange={(e) => setNotes(e.target.value)}
        />
        <span className={styles.charCount}>
          {notes.length}/{NOTES_MAX_LENGTH}
        </span>
      </div>

      {saveError && (
        <p className="form-error" role="alert">
          {saveError}
        </p>
      )}

      <Button className={styles.saveButton} onClick={handleSubmit} isLoading={isSaving} loadingLabel="Saving...">
        Save Session
      </Button>
    </div>
  );
}
