"use client";

import { useEffect, useState, type FormEvent, type MouseEvent } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Check, Trash2 } from "lucide-react";

import { ApiError } from "@/lib/api-client";
import { createNote, updateNote, type Note, type NoteUpdateInput } from "@/lib/note-api";
import type { Topic } from "@/lib/subject-api";
import { buildTopicTree, flattenTopicOptions } from "@/lib/topic-tree";
import { formatRelativeTime } from "@/lib/format";
import { Button } from "@/components/ui/Button";
import { DeleteNoteDialog } from "./DeleteNoteDialog";
import styles from "./notes.module.css";

const NO_TOPIC = "";

interface NoteEditorProps {
  subjectId: number;
  subjectName: string;
  topics: Topic[];
  mode: "create" | "edit";
  note?: Note;
  /** Pre-selects a topic when creating a note from another feature (e.g. a finished study session). Ignored in edit mode. */
  initialTopicId?: number | null;
}

export function NoteEditor({ subjectId, subjectName, topics, mode, note, initialTopicId }: NoteEditorProps) {
  const router = useRouter();

  const [title, setTitle] = useState(note?.title ?? "");
  const [content, setContent] = useState(note?.content ?? "");
  const [topicSelection, setTopicSelection] = useState(() => {
    if (note?.topic_id !== undefined && note?.topic_id !== null) return String(note.topic_id);
    if (initialTopicId !== undefined && initialTopicId !== null && topics.some((t) => t.id === initialTopicId)) {
      return String(initialTopicId);
    }
    return NO_TOPIC;
  });
  const [savedNote, setSavedNote] = useState(note ?? null);

  const [touched, setTouched] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [justSaved, setJustSaved] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);

  const baselineTitle = savedNote?.title ?? "";
  const baselineContent = savedNote?.content ?? "";
  const baselineTopic =
    savedNote?.topic_id !== undefined && savedNote?.topic_id !== null
      ? String(savedNote.topic_id)
      : NO_TOPIC;

  const hasUnsavedChanges =
    title !== baselineTitle || content !== baselineContent || topicSelection !== baselineTopic;

  const titleError = touched && !title.trim() ? "Give this note a title." : null;
  const contentError = touched && !content.trim() ? "This note needs some content." : null;

  const topicOptions = flattenTopicOptions(buildTopicTree(topics));

  // Warn on tab close/refresh if there's unsaved writing - native browser
  // guard, no in-app routing changes required.
  useEffect(() => {
    function handleBeforeUnload(event: BeforeUnloadEvent) {
      if (!hasUnsavedChanges) return;
      event.preventDefault();
    }
    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [hasUnsavedChanges]);

  useEffect(() => {
    if (!justSaved) return;
    const timeout = setTimeout(() => setJustSaved(false), 2500);
    return () => clearTimeout(timeout);
  }, [justSaved]);

  function confirmDiscardIfNeeded(): boolean {
    if (!hasUnsavedChanges) return true;
    return window.confirm("You have unsaved changes. Leave without saving?");
  }

  function handleBackClick(event: MouseEvent) {
    if (!confirmDiscardIfNeeded()) {
      event.preventDefault();
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setTouched(true);
    setFormError(null);

    if (!title.trim() || !content.trim()) return;

    setIsSubmitting(true);
    try {
      if (mode === "create") {
        const created = await createNote(subjectId, {
          title: title.trim(),
          content: content.trim(),
          topic_id: topicSelection === NO_TOPIC ? undefined : Number(topicSelection),
        });
        router.replace(`/subjects/${subjectId}/notes/${created.id}`);
        return;
      }

      if (!savedNote) return;
      const updates: NoteUpdateInput = {};
      if (title.trim() !== savedNote.title) updates.title = title.trim();
      if (content.trim() !== savedNote.content) updates.content = content.trim();
      if (topicSelection !== baselineTopic) {
        updates.topic_id = topicSelection === NO_TOPIC ? null : Number(topicSelection);
      }

      const updated = await updateNote(subjectId, savedNote.id, updates);
      setSavedNote(updated);
      setTitle(updated.title);
      setContent(updated.content);
      setTopicSelection(updated.topic_id !== null ? String(updated.topic_id) : NO_TOPIC);
      setJustSaved(true);
      setIsSubmitting(false);
    } catch (error) {
      setFormError(
        error instanceof ApiError ? error.message : "Something went wrong. Please try again."
      );
      setIsSubmitting(false);
    }
  }

  function handleDeleted() {
    router.push(`/subjects/${subjectId}/notes`);
  }

  return (
    <div className={styles.page}>
      <div>
        <Link
          href={`/subjects/${subjectId}/notes`}
          className={styles.backLink}
          onClick={handleBackClick}
        >
          <ArrowLeft size={14} aria-hidden="true" />
          Notes
        </Link>

        <div className={styles.editorHeader} style={{ marginTop: "0.75rem" }}>
          <p className={styles.editorMeta}>
            {subjectName}
            {mode === "edit" && savedNote && ` · Updated ${formatRelativeTime(savedNote.updated_at)}`}
          </p>
        </div>
      </div>

      <form className={`card ${styles.editorCard}`} onSubmit={handleSubmit} noValidate>
        <div className={styles.fieldGroup}>
          <label htmlFor="note-title" className="label">
            Title
          </label>
          <input
            id="note-title"
            type="text"
            className={`input ${styles.titleInput}`}
            placeholder="Untitled note"
            value={title}
            disabled={isSubmitting}
            onChange={(e) => setTitle(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={Boolean(titleError)}
            aria-describedby={titleError ? "note-title-error" : undefined}
          />
          {titleError && (
            <p id="note-title-error" className="error-text" role="alert">
              {titleError}
            </p>
          )}
        </div>

        <div className={styles.fieldGroup}>
          <label htmlFor="note-content" className="label">
            Content
          </label>
          <textarea
            id="note-content"
            className={styles.contentTextarea}
            placeholder="Start writing..."
            value={content}
            disabled={isSubmitting}
            onChange={(e) => setContent(e.target.value)}
            onBlur={() => setTouched(true)}
            aria-invalid={Boolean(contentError)}
            aria-describedby={contentError ? "note-content-error" : undefined}
          />
          {contentError && (
            <p id="note-content-error" className="error-text" role="alert">
              {contentError}
            </p>
          )}
        </div>

        <div className={styles.fieldGroup} style={{ maxWidth: "320px" }}>
          <label htmlFor="note-topic" className="label">
            Topic
          </label>
          <select
            id="note-topic"
            className={styles.select}
            value={topicSelection}
            disabled={isSubmitting}
            onChange={(e) => setTopicSelection(e.target.value)}
          >
            <option value={NO_TOPIC}>No topic (general note)</option>
            {topicOptions.map((option) => (
              <option key={option.id} value={option.id}>
                {"— ".repeat(option.depth)}
                {option.name}
              </option>
            ))}
          </select>
        </div>

        {formError && (
          <p className="form-error" role="alert">
            {formError}
          </p>
        )}

        <div className={styles.editorFooter}>
          <div className={styles.editorFooterLeft}>
            {hasUnsavedChanges && !isSubmitting && (
              <span className={styles.unsavedHint}>Unsaved changes</span>
            )}
            {justSaved && !hasUnsavedChanges && (
              <span className={styles.savedHint}>
                <Check size={14} aria-hidden="true" />
                Saved
              </span>
            )}
          </div>

          <div className={styles.editorActions}>
            {mode === "edit" && (
              <div className={styles.deleteButtonWrap}>
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => setDeleteDialogOpen(true)}
                  disabled={isSubmitting}
                >
                  <Trash2 size={14} aria-hidden="true" />
                  Delete
                </Button>
              </div>
            )}
            <Button type="submit" isLoading={isSubmitting} loadingLabel="Saving...">
              {mode === "create" ? "Save Note" : "Save Changes"}
            </Button>
          </div>
        </div>
      </form>

      {mode === "edit" && savedNote && (
        <DeleteNoteDialog
          isOpen={deleteDialogOpen}
          onClose={() => setDeleteDialogOpen(false)}
          subjectId={subjectId}
          note={savedNote}
          onDeleted={handleDeleted}
        />
      )}
    </div>
  );
}
