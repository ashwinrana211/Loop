"use client";

import { useState } from "react";
import { Check, Sparkles, X } from "lucide-react";

import { ApiError } from "@/lib/api-client";
import type { ContextSuggestion } from "@/lib/ai-api";
import { saveSubjectContext, type SubjectContext } from "@/lib/subject-api";
import styles from "./assistant.module.css";

const FIELD_LABELS: Record<ContextSuggestion["field"], string> = {
  teaching_style: "Teaching style",
  teacher_preferences: "Teacher preferences",
  assignment_guidelines: "Assignment guidelines",
  additional_context: "Additional context",
};

interface ContextSuggestionBannerProps {
  suggestion: ContextSuggestion;
  subjectId: number;
  subjectName: string;
  currentContext: SubjectContext | null;
  onSaved: (context: SubjectContext) => void;
  onDismiss: () => void;
}

export function ContextSuggestionBanner({
  suggestion,
  subjectId,
  subjectName,
  currentContext,
  onSaved,
  onDismiss,
}: ContextSuggestionBannerProps) {
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSave() {
    setIsSaving(true);
    setError(null);
    try {
      const saved = await saveSubjectContext(subjectId, {
        teaching_style: currentContext?.teaching_style ?? null,
        teacher_preferences: currentContext?.teacher_preferences ?? null,
        assignment_guidelines: currentContext?.assignment_guidelines ?? null,
        additional_context: currentContext?.additional_context ?? null,
        [suggestion.field]: suggestion.value,
      });
      onSaved(saved);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't save that. Please try again.");
      setIsSaving(false);
    }
  }

  return (
    <div className={styles.suggestionBanner} role="status">
      <div className={styles.suggestionBannerIcon}>
        <Sparkles size={15} aria-hidden="true" />
      </div>

      <div className={styles.suggestionBannerBody}>
        <p className={styles.suggestionBannerTitle}>
          Save to {subjectName}&apos;s <strong>{FIELD_LABELS[suggestion.field]}</strong>?
        </p>
        <p className={styles.suggestionBannerValue}>{suggestion.value}</p>
        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}
      </div>

      <div className={styles.suggestionBannerActions}>
        <button
          type="button"
          className={styles.suggestionDismissButton}
          onClick={onDismiss}
          disabled={isSaving}
          aria-label="Dismiss suggestion"
        >
          <X size={15} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.suggestionSaveButton}
          onClick={handleSave}
          disabled={isSaving}
        >
          <Check size={14} aria-hidden="true" />
          {isSaving ? "Saving..." : "Save"}
        </button>
      </div>
    </div>
  );
}
