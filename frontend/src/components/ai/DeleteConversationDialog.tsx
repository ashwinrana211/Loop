"use client";

import { useState } from "react";

import { ApiError } from "@/lib/api-client";
import { deleteConversation, type Conversation } from "@/lib/ai-api";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import styles from "./assistant.module.css";

interface DeleteConversationDialogProps {
  isOpen: boolean;
  onClose: () => void;
  conversation: Conversation | null;
  title: string;
  onDeleted: (conversationId: number) => void;
}

export function DeleteConversationDialog({
  isOpen,
  onClose,
  conversation,
  title,
  onDeleted,
}: DeleteConversationDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleClose() {
    if (isDeleting) return;
    setError(null);
    onClose();
  }

  async function handleConfirm() {
    if (!conversation) return;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteConversation(conversation.id);
      onDeleted(conversation.id);
      setIsDeleting(false);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setIsDeleting(false);
    }
  }

  if (!conversation) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Delete conversation">
      <div className={styles.dialogForm}>
        <p>
          Delete <strong>{title}</strong>? This can&apos;t be undone.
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
            Delete
          </Button>
        </div>
      </div>
    </Modal>
  );
}
