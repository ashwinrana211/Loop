"use client";

import { useState, type FormEvent } from "react";

import { ApiError } from "@/lib/api-client";
import type { ProgressStatus } from "@/lib/dashboard-api";
import {
  createTopic,
  updateTopic,
  type Topic,
  type TopicUpdateInput,
} from "@/lib/subject-api";
import { buildTopicTree, flattenTopicOptions } from "@/lib/topic-tree";
import { formatStatusLabel } from "@/lib/format";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import styles from "./topics.module.css";

export type TopicFormMode = "create-root" | "create-child" | "edit";

const STATUS_OPTIONS: ProgressStatus[] = ["not_started", "in_progress", "completed"];
const ROOT_VALUE = "";

interface TopicFormDialogProps {
  isOpen: boolean;
  onClose: () => void;
  subjectId: number;
  topics: Topic[];
  mode: TopicFormMode;
  parentTopic?: Topic | null;
  editingTopic?: Topic | null;
  onSaved: (topic: Topic, meta: { isNew: boolean }) => void;
}

export function TopicFormDialog({
  isOpen,
  onClose,
  subjectId,
  topics,
  mode,
  parentTopic,
  editingTopic,
  onSaved,
}: TopicFormDialogProps) {
  // The parent remounts this component (via a changing `key`) each time it's
  // opened for a new target, so these lazy initializers - not an effect -
  // are what put the right starting values in place for that instance.
  const [name, setName] = useState(() => (mode === "edit" && editingTopic ? editingTopic.name : ""));
  const [description, setDescription] = useState(() =>
    mode === "edit" && editingTopic ? editingTopic.description ?? "" : ""
  );
  const [status, setStatus] = useState<ProgressStatus>(() =>
    mode === "edit" && editingTopic ? editingTopic.status : "not_started"
  );
  const [parentSelection, setParentSelection] = useState<string>(() =>
    mode === "edit" && editingTopic
      ? editingTopic.parent_topic_id === null
        ? ROOT_VALUE
        : String(editingTopic.parent_topic_id)
      : ROOT_VALUE
  );
  const [touched, setTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nameError = touched && !name.trim() ? "Give this topic a name." : null;

  const parentOptions =
    mode === "edit" && editingTopic
      ? flattenTopicOptions(buildTopicTree(topics), editingTopic.id)
      : [];

  function handleClose() {
    if (isSubmitting) return;
    onClose();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    setFormError(null);

    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      if (mode === "edit" && editingTopic) {
        const updates: TopicUpdateInput = {};
        if (name.trim() !== editingTopic.name) updates.name = name.trim();

        const trimmedDescription = description.trim();
        const originalDescription = editingTopic.description ?? "";
        if (trimmedDescription !== originalDescription) {
          updates.description = trimmedDescription || null;
        }

        if (status !== editingTopic.status) updates.status = status;

        const originalParent =
          editingTopic.parent_topic_id === null ? ROOT_VALUE : String(editingTopic.parent_topic_id);
        if (parentSelection !== originalParent) {
          updates.parent_topic_id = parentSelection === ROOT_VALUE ? null : Number(parentSelection);
        }

        const topic = await updateTopic(subjectId, editingTopic.id, updates);
        onSaved(topic, { isNew: false });
      } else {
        const topic = await createTopic(subjectId, {
          name: name.trim(),
          description: description.trim() || undefined,
          parent_topic_id: mode === "create-child" ? parentTopic?.id ?? null : undefined,
        });
        onSaved(topic, { isNew: true });
      }
      handleClose();
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again."
      );
      setIsSubmitting(false);
    }
  }

  const title =
    mode === "edit" ? "Edit topic" : mode === "create-child" ? "New subtopic" : "New topic";

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title={title}>
      <form className={styles.dialogForm} onSubmit={handleSubmit} noValidate>
        {mode === "create-child" && parentTopic && (
          <div className={styles.parentLabel}>
            Subtopic of <strong>{parentTopic.name}</strong>
          </div>
        )}

        <FormField
          id="topic-name"
          label="Name"
          type="text"
          placeholder="e.g. Antihypertensive Drugs"
          value={name}
          disabled={isSubmitting}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => setTouched(true)}
          error={nameError}
          autoFocus
        />

        <div className={styles.fieldGroup}>
          <label htmlFor="topic-description" className="label">
            Description <span className={styles.optionalTag}>optional</span>
          </label>
          <textarea
            id="topic-description"
            className={`input ${styles.textarea}`}
            placeholder="What does this topic cover?"
            value={description}
            disabled={isSubmitting}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </div>

        {mode === "edit" && (
          <>
            <div className={styles.fieldGroup}>
              <label htmlFor="topic-status" className="label">
                Status
              </label>
              <div className={styles.statusOptions} id="topic-status">
                {STATUS_OPTIONS.map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={`${styles.statusOption} ${status === option ? styles.statusOptionActive : ""}`}
                    onClick={() => setStatus(option)}
                    disabled={isSubmitting}
                    aria-pressed={status === option}
                  >
                    {formatStatusLabel(option)}
                  </button>
                ))}
              </div>
            </div>

            <div className={styles.fieldGroup}>
              <label htmlFor="topic-parent" className="label">
                Parent topic
              </label>
              <select
                id="topic-parent"
                className={styles.select}
                value={parentSelection}
                disabled={isSubmitting}
                onChange={(e) => setParentSelection(e.target.value)}
              >
                <option value={ROOT_VALUE}>No parent (root level)</option>
                {parentOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {"— ".repeat(option.depth)}
                    {option.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        )}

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
            {mode === "edit" ? "Save changes" : "Create topic"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
