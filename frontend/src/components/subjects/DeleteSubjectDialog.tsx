"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";

import { ApiError } from "@/lib/api-client";
import { deleteSubject, type Subject } from "@/lib/subject-api";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import styles from "./subjects.module.css";

interface DeleteSubjectDialogProps {
  isOpen: boolean;
  onClose: () => void;
  subject: Subject;
  onDeleted: () => void;
}

export function DeleteSubjectDialog({ isOpen, onClose, subject, onDeleted }: DeleteSubjectDialogProps) {
  const [confirmText, setConfirmText] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isConfirmed = confirmText.trim() === subject.name;

  function handleClose() {
    if (isDeleting) return;
    setConfirmText("");
    setError(null);
    onClose();
  }

  async function handleConfirm() {
    if (!isConfirmed) return;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteSubject(subject.id);
      onDeleted();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setIsDeleting(false);
    }
  }

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Delete subject">
      <div className={styles.dialogForm}>
        <p>
          Delete <strong>{subject.name}</strong>? This can&apos;t be undone.
        </p>

        <div className={styles.deleteWarning}>
          <AlertTriangle size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: "0.1rem" }} />
          <span>
            This deletes everything tied to this subject: its topics, notes, assignments, study
            sessions, conversations with Edith, and any saved teaching context.
          </span>
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="delete-subject-confirm" className="label">
            Type <strong>{subject.name}</strong> to confirm
          </label>
          <input
            id="delete-subject-confirm"
            type="text"
            className="input"
            value={confirmText}
            disabled={isDeleting}
            onChange={(e) => setConfirmText(e.target.value)}
            autoComplete="off"
            autoFocus
          />
        </div>

        {error && (
          <p className="form-error" role="alert">
            {error}
          </p>
        )}

        <div className={styles.dialogActions}>
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isDeleting}>
            Cancel
          </Button>
          <Button
            type="button"
            variant="danger"
            onClick={handleConfirm}
            isLoading={isDeleting}
            loadingLabel="Deleting..."
            disabled={!isConfirmed}
          >
            Delete subject
          </Button>
        </div>
      </div>
    </Modal>
  );
}
