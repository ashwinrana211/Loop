"use client";

import { useState } from "react";

import { ApiError } from "@/lib/api-client";
import { deleteNote, type Note } from "@/lib/note-api";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import styles from "./notes.module.css";

interface DeleteNoteDialogProps {
  isOpen: boolean;
  onClose: () => void;
  subjectId: number;
  note: Note | null;
  onDeleted: (noteId: number) => void;
}

export function DeleteNoteDialog({ isOpen, onClose, subjectId, note, onDeleted }: DeleteNoteDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleClose() {
    if (isDeleting) return;
    setError(null);
    onClose();
  }

  async function handleConfirm() {
    if (!note) return;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteNote(subjectId, note.id);
      onDeleted(note.id);
      setIsDeleting(false);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setIsDeleting(false);
    }
  }

  if (!note) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Delete note">
      <div className={styles.dialogForm}>
        <p>
          Delete <strong>{note.title || "this note"}</strong>? This can&apos;t be undone.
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
            Delete note
          </Button>
        </div>
      </div>
    </Modal>
  );
}
