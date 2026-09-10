"use client";

import { useState } from "react";
import { AlertTriangle } from "lucide-react";

import { ApiError } from "@/lib/api-client";
import { deleteTopic, type Topic } from "@/lib/subject-api";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import styles from "./topics.module.css";

interface DeleteTopicDialogProps {
  isOpen: boolean;
  onClose: () => void;
  subjectId: number;
  topic: Topic | null;
  descendantCount: number;
  onDeleted: (topicId: number) => void;
}

export function DeleteTopicDialog({
  isOpen,
  onClose,
  subjectId,
  topic,
  descendantCount,
  onDeleted,
}: DeleteTopicDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleClose() {
    if (isDeleting) return;
    setError(null);
    onClose();
  }

  async function handleConfirm() {
    if (!topic) return;
    setIsDeleting(true);
    setError(null);
    try {
      await deleteTopic(subjectId, topic.id);
      onDeleted(topic.id);
      setIsDeleting(false);
      onClose();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Please try again.");
      setIsDeleting(false);
    }
  }

  if (!topic) return null;

  return (
    <Modal isOpen={isOpen} onClose={handleClose} title="Delete topic">
      <div className={styles.dialogForm}>
        <p>
          Delete <strong>{topic.name}</strong>? This can&apos;t be undone.
        </p>

        {descendantCount > 0 && (
          <div className={styles.deleteWarning}>
            <AlertTriangle size={16} aria-hidden="true" style={{ flexShrink: 0, marginTop: "0.1rem" }} />
            <span>
              This topic has {descendantCount} {descendantCount === 1 ? "subtopic" : "subtopics"}.
              Deleting it will also delete all of them.
            </span>
          </div>
        )}

        <p className={styles.deleteNote}>
          Any notes or assignments linked to {descendantCount > 0 ? "these topics" : "this topic"} will
          stay, but will no longer be linked to a topic.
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
          <Button type="button" variant="danger" onClick={handleConfirm} isLoading={isDeleting} loadingLabel="Deleting...">
            Delete topic
          </Button>
        </div>
      </div>
    </Modal>
  );
}
