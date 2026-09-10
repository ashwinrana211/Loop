"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { SearchX } from "lucide-react";

import { ApiError } from "@/lib/api-client";
import { fetchSubject, fetchTopics, type Subject, type Topic } from "@/lib/subject-api";
import { fetchNote, type Note } from "@/lib/note-api";
import { NoteEditor } from "@/components/notes/NoteEditor";
import { NotesPageSkeleton } from "@/components/notes/NotesPageSkeleton";
import { NotesPageError } from "@/components/notes/NotesPageError";
import styles from "@/components/notes/notes.module.css";

type Status = "loading" | "not-found" | "error" | "success";

export default function EditNotePage() {
  const params = useParams<{ subjectId: string; noteId: string }>();
  const subjectId = Number(params.subjectId);
  const noteId = Number(params.noteId);

  const [status, setStatus] = useState<Status>("loading");
  const [subject, setSubject] = useState<Subject | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [note, setNote] = useState<Note | null>(null);

  const load = useCallback(() => {
    return Promise.resolve()
      .then(() => {
        if (!Number.isFinite(subjectId) || !Number.isFinite(noteId)) {
          throw new ApiError("Note not found", 404, null);
        }
        return Promise.all([fetchSubject(subjectId), fetchTopics(subjectId), fetchNote(subjectId, noteId)]);
      })
      .then(([subjectData, topicList, noteData]) => {
        setSubject(subjectData);
        setTopics(topicList);
        setNote(noteData);
        setStatus("success");
      })
      .catch((error) => {
        if (error instanceof ApiError && error.status === 404) {
          setStatus("not-found");
        } else {
          setStatus("error");
        }
      });
  }, [subjectId, noteId]);

  useEffect(() => {
    load();
  }, [load]);

  function handleRetry() {
    setStatus("loading");
    load();
  }

  if (status === "loading") {
    return <NotesPageSkeleton />;
  }

  if (status === "not-found") {
    return (
      <div className={styles.page}>
        <div className={`card ${styles.stateCard}`}>
          <span className={styles.stateIcon}>
            <SearchX size={22} aria-hidden="true" />
          </span>
          <strong className={styles.stateTitle}>This note isn&apos;t available</strong>
          <p className={styles.stateMessage}>
            It may have been removed, or it doesn&apos;t belong to your account.
          </p>
          <div className={styles.stateActions}>
            <Link href={`/subjects/${subjectId}/notes`} className="btn btn-primary">
              Back to notes
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (status === "error" || !subject || !note) {
    return <NotesPageError onRetry={handleRetry} />;
  }

  return (
    <NoteEditor subjectId={subjectId} subjectName={subject.name} topics={topics} mode="edit" note={note} />
  );
}
