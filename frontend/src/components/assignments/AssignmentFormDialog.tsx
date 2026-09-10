"use client";

import { useState, type FormEvent } from "react";

import { ApiError } from "@/lib/api-client";
import {
  createAssignment,
  updateAssignment,
  type Assignment,
  type AssignmentUpdateInput,
} from "@/lib/assignment-api";
import type { ProgressStatus } from "@/lib/dashboard-api";
import type { Topic } from "@/lib/subject-api";
import { buildTopicTree, flattenTopicOptions } from "@/lib/topic-tree";
import { fromDateInputValue, formatStatusLabel, toDateInputValue } from "@/lib/format";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import styles from "./assignments.module.css";

const NO_TOPIC = "";
const STATUS_OPTIONS: ProgressStatus[] = ["not_started", "in_progress", "completed"];

interface AssignmentFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  subjectId: number;
  topics: Topic[];
  mode: "create" | "edit";
  assignment?: Assignment | null;
  onSaved: (assignment: Assignment) => void;
}

export function AssignmentFormDialog({
  isOpen,
  onClose,
  subjectId,
  topics,
  mode,
  assignment,
  onSaved,
}: AssignmentFormDialogProps) {
  const [title, setTitle] = useState(() => assignment?.title ?? "");
  const [description, setDescription] = useState(() => assignment?.description ?? "");
  const [requirements, setRequirements] = useState(() => assignment?.requirements ?? "");
  const [status, setStatus] = useState<ProgressStatus>(() => assignment?.status ?? "not_started");
  const [topicSelection, setTopicSelection] = useState(() =>
    assignment?.topic_id !== undefined && assignment?.topic_id !== null
      ? String(assignment.topic_id)
      : NO_TOPIC
  );
  const [dueDate, setDueDate] = useState(() =>
    assignment?.due_date ? toDateInputValue(assignment.due_date) : ""
  );

  const [touched, setTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const titleError = touched && !title.trim() ? "Give this assignment a title." : null;
  const topicOptions = flattenTopicOptions(buildTopicTree(topics));

  function handleClose() {
    if (isSubmitting) return;
    setFormError(null);
    onClose();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    setFormError(null);

    if (!title.trim()) return;

    setIsSubmitting(true);
    try {
      const topicId = topicSelection === NO_TOPIC ? null : Number(topicSelection);
      const dueDateIso = dueDate ? fromDateInputValue(dueDate) : null;

      if (mode === "create") {
        const created = await createAssignment(subjectId, {
          title: title.trim(),
          description: description.trim() || undefined,
          requirements: requirements.trim() || undefined,
          status,
          topic_id: topicId,
          due_date: dueDateIso,
        });
        onSaved(created);
        onClose();
        return;
      }

      if (!assignment) return;
      const updates: AssignmentUpdateInput = {};
      if (title.trim() !== assignment.title) updates.title = title.trim();
      if (description.trim() !== (assignment.description ?? "")) {
        updates.description = description.trim() || null;
      }
      if (requirements.trim() !== (assignment.requirements ?? "")) {
        updates.requirements = requirements.trim() || null;
      }
      if (status !== assignment.status) updates.status = status;

      const baselineTopic =
        assignment.topic_id !== null ? String(assignment.topic_id) : NO_TOPIC;
      if (topicSelection !== baselineTopic) updates.topic_id = topicId;

      const baselineDueDate = assignment.due_date ? toDateInputValue(assignment.due_date) : "";
      if (dueDate !== baselineDueDate) updates.due_date = dueDateIso;

      const updated = await updateAssignment(subjectId, assignment.id, updates);
      onSaved(updated);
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
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title={mode === "create" ? "Create assignment" : "Edit assignment"}
    >
      <form className={styles.dialogForm} onSubmit={handleSubmit} noValidate>
        <div className={styles.fieldGroup}>
          <label htmlFor="assignment-title" className="label">
            Title
          </label>
          <input
            id="assignment-title"
            type="text"
            className="input"
            placeholder="e.g. Chapter 4 problem set"
            value={title}
            disabled={isSubmitting}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={Boolean(titleError)}
            aria-describedby={titleError ? "assignment-title-error" : undefined}
          />
          {titleError && (
            <p id="assignment-title-error" className="error-text" role="alert">
              {titleError}
            </p>
          )}
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="assignment-description" className="label">
            Description <span className={styles.optionalTag}>(optional)</span>
          </label>
          <textarea
            id="assignment-description"
            className={`input ${styles.textarea}`}
            placeholder="What is this assignment about?"
            value={description}
            disabled={isSubmitting}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="assignment-requirements" className="label">
            Requirements <span className={styles.optionalTag}>(optional)</span>
          </label>
          <textarea
            id="assignment-requirements"
            className={`input ${styles.textarea}`}
            placeholder="Anything specific that needs to be done?"
            value={requirements}
            disabled={isSubmitting}
            onChange={(e) => setRequirements(e.target.value)}
          />
        </div>

        <div className={styles.fieldRow}>
          <div className={styles.fieldGroup}>
            <label htmlFor="assignment-status" className="label">
              Status
            </label>
            <select
              id="assignment-status"
              className={styles.select}
              value={status}
              disabled={isSubmitting}
              onChange={(e) => setStatus(e.target.value as ProgressStatus)}
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {formatStatusLabel(option)}
                </option>
              ))}
            </select>
          </div>

          <div className={styles.fieldGroup}>
            <label htmlFor="assignment-topic" className="label">
              Topic <span className={styles.optionalTag}>(optional)</span>
            </label>
            <select
              id="assignment-topic"
              className={styles.select}
              value={topicSelection}
              disabled={isSubmitting}
              onChange={(e) => setTopicSelection(e.target.value)}
            >
              <option value={NO_TOPIC}>General (no topic)</option>
              {topicOptions.map((option) => (
                <option key={option.id} value={option.id}>
                  {"— ".repeat(option.depth)}
                  {option.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="assignment-due-date" className="label">
            Due date <span className={styles.optionalTag}>(optional)</span>
          </label>
          <input
            id="assignment-due-date"
            type="date"
            className="input"
            value={dueDate}
            disabled={isSubmitting}
            onChange={(e) => setDueDate(e.target.value)}
          />
          {dueDate && (
            <button
              type="button"
              className={styles.clearFieldButton}
              onClick={() => setDueDate("")}
              disabled={isSubmitting}
            >
              Clear due date
            </button>
          )}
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
            {mode === "create" ? "Create Assignment" : "Save Changes"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
