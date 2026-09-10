"use client";

import { useState } from "react";

import { ApiError } from "@/lib/api-client";
import { deleteAssignment, type Assignment } from "@/lib/assignment-api";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import styles from "./assignments.module.css";

interface DeleteAssignmentDialogProps {
  isOpen: boolean;
  onClose: () => void;
  subjectId: number;
  assignment: Assignment | null;
  onDeleted: (assignmentId: number) => void;
}

export function DeleteAssignmentDialog({
  isOpen,
  onClose,
  subjectId,
  assignment,
  onDeleted,
}: DeleteAssignmentDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleClose() {
    if (isDeleting) return;
    setError(null);
    onClose();
  }

  async function handleConfirm() {
    if (!assignment) return;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteAssignment(subjectId, assignment.id);
      onDeleted(assignment.id);
      setIsDeleting(false);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setIsDeleting(false);
    }
  }

  if (!assignment) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Delete assignment">
      <div className={styles.dialogForm}>
        <p>
          Delete <strong>{assignment.title || "this assignment"}</strong>? This can&apos;t be undone.
        </p>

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
          >
            Delete assignment
          </Button>
        </div>
      </div>
    </Modal>
  );
}
