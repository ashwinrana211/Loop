"use client";

import { useState, type FormEvent } from "react";

import { ApiError } from "@/lib/api-client";
import { saveSubjectContext, type SubjectContext } from "@/lib/subject-api";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import styles from "./subjects.module.css";

interface SubjectContextFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  subjectId: number;
  context: SubjectContext | null;
  onSaved: (context: SubjectContext) => void;
}

export function SubjectContextFormDialog({
  isOpen,
  onClose,
  subjectId,
  context,
  onSaved,
}: SubjectContextFormDialogProps) {
  const [teachingStyle, setTeachingStyle] = useState(() => context?.teaching_style ?? "");
  const [teacherPreferences, setTeacherPreferences] = useState(
    () => context?.teacher_preferences ?? ""
  );
  const [assignmentGuidelines, setAssignmentGuidelines] = useState(
    () => context?.assignment_guidelines ?? ""
  );
  const [additionalContext, setAdditionalContext] = useState(
    () => context?.additional_context ?? ""
  );

  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  function handleClose() {
    if (isSubmitting) return;
    setFormError(null);
    onClose();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setFormError(null);
    setIsSubmitting(true);

    try {
      const saved = await saveSubjectContext(subjectId, {
        teaching_style: teachingStyle.trim() || null,
        teacher_preferences: teacherPreferences.trim() || null,
        assignment_guidelines: assignmentGuidelines.trim() || null,
        additional_context: additionalContext.trim() || null,
      });
      onSaved(saved);
      setIsSubmitting(false);
      onClose();
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again."
      );
      setIsSubmitting(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Edith's context for this subject">
      <p className={styles.contextFormIntro}>
        This helps Edith match how this subject is actually taught - it&apos;s shared with Edith on
        every conversation scoped to this subject, but never shown to anyone else.
      </p>

      <form className={styles.dialogForm} onSubmit={handleSubmit} noValidate>
        <div className={styles.fieldGroup}>
          <label htmlFor="context-teaching-style" className="label">
            Teaching style <span className={styles.optionalTag}>(optional)</span>
          </label>
          <textarea
            id="context-teaching-style"
            className={`input ${styles.textarea}`}
            placeholder="e.g. Socratic - asks guiding questions instead of giving direct answers"
            value={teachingStyle}
            disabled={isSubmitting}
            onChange={(e) => setTeachingStyle(e.target.value)}
          />
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="context-teacher-preferences" className="label">
            Teacher preferences <span className={styles.optionalTag}>(optional)</span>
          </label>
          <textarea
            id="context-teacher-preferences"
            className={`input ${styles.textarea}`}
            placeholder="e.g. Wants work shown step by step, prefers metric units"
            value={teacherPreferences}
            disabled={isSubmitting}
            onChange={(e) => setTeacherPreferences(e.target.value)}
          />
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="context-assignment-guidelines" className="label">
            Assignment guidelines <span className={styles.optionalTag}>(optional)</span>
          </label>
          <textarea
            id="context-assignment-guidelines"
            className={`input ${styles.textarea}`}
            placeholder="e.g. Always cite a real-world example, cite sources in APA format"
            value={assignmentGuidelines}
            disabled={isSubmitting}
            onChange={(e) => setAssignmentGuidelines(e.target.value)}
          />
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="context-additional" className="label">
            Additional context <span className={styles.optionalTag}>(optional)</span>
          </label>
          <textarea
            id="context-additional"
            className={`input ${styles.textarea}`}
            placeholder="Anything else Edith should know about this subject"
            value={additionalContext}
            disabled={isSubmitting}
            onChange={(e) => setAdditionalContext(e.target.value)}
          />
        </div>

        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}

        <div className={styles.dialogActions}>
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            Cancel
          </Button>
          <Button type="submit" isLoading={isSubmitting} loadingLabel="Saving...">
            Save
          </Button>
        </div>
      </form>
    </Modal>
  );
}
