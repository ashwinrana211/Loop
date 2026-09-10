"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { ApiError } from "@/lib/api-client";
import { createSubject, type Subject } from "@/lib/subject-api";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import styles from "./SubjectsLibrary.module.css";

interface CreateSubjectDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (subject: Subject) => void;
}

export function CreateSubjectDialog({ isOpen, onClose, onCreated }: CreateSubjectDialogProps) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [touched, setTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const nameError = touched && !name.trim() ? "Give your subject a name." : null;

  function handleClose() {
    if (isSubmitting) return;
    setName("");
    setDescription("");
    setTouched(false);
    setFormError(null);
    onClose();
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    setFormError(null);

    if (!name.trim()) return;

    setIsSubmitting(true);
    try {
      const subject = await createSubject({
        name: name.trim(),
        description: description.trim() || undefined,
      });
      onCreated(subject);
      handleClose();
      router.push(`/subjects/${subject.id}`);
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again."
      );
      setIsSubmitting(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="New subject">
      <form className={styles.dialogForm} onSubmit={handleSubmit} noValidate>
        <FormField
          id="subject-name"
          label="Name"
          type="text"
          placeholder="e.g. Organic Chemistry"
          value={name}
          disabled={isSubmitting}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => setTouched(true)}
          error={nameError}
          autoFocus
        />

        <div className={styles.textareaField}>
          <label htmlFor="subject-description" className="label">
            Description <span className={styles.optionalTag}>optional</span>
          </label>
          <textarea
            id="subject-description"
            className={`input ${styles.textarea}`}
            placeholder="What's this subject about?"
            value={description}
            disabled={isSubmitting}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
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
          <Button type="submit" isLoading={isSubmitting} loadingLabel="Creating...">
            Create subject
          </Button>
        </div>
      </form>
    </Modal>
  );
}
