import Link from "next/link";
import { NotebookPen, SearchX } from "lucide-react";

import type { Note } from "@/lib/note-api";
import type { Topic } from "@/lib/subject-api";
import { NoteCard } from "./NoteCard";
import styles from "./notes.module.css";

interface NotesListProps {
  notes: Note[];
  hasAnyNotes: boolean;
  filtersActive: boolean;
  subjectId: number;
  topics: Topic[];
  onClearFilters: () => void;
}

export function NotesList({
  notes,
  hasAnyNotes,
  filtersActive,
  subjectId,
  topics,
  onClearFilters,
}: NotesListProps) {
  if (!hasAnyNotes) {
    return (
      <div className={`card ${styles.stateCard}`}>
        <span className={styles.stateIcon}>
          <NotebookPen size={22} aria-hidden="true" />
        </span>
        <strong className={styles.stateTitle}>Your study notes start here</strong>
        <p className={styles.stateMessage}>
          Capture important concepts as you learn, and organize them under topics later if you
          want to.
        </p>
        <div className={styles.stateActions}>
          <Link href={`/subjects/${subjectId}/notes/new`} className="btn btn-primary">
            Create your first note
          </Link>
        </div>
      </div>
    );
  }

  if (notes.length === 0 && filtersActive) {
    return (
      <div className={`card ${styles.stateCard}`}>
        <span className={styles.stateIcon}>
          <SearchX size={22} aria-hidden="true" />
        </span>
        <strong className={styles.stateTitle}>No notes found</strong>
        <p className={styles.stateMessage}>Try a different search term, or clear the filters.</p>
        <div className={styles.stateActions}>
          <button type="button" className="btn btn-secondary" onClick={onClearFilters}>
            Clear filters
          </button>
        </div>
      </div>
    );
  }

  const topicsById = new Map(topics.map((t) => [t.id, t]));

  return (
    <div className={styles.grid}>
      {notes.map((note) => (
        <NoteCard
          key={note.id}
          note={note}
          subjectId={subjectId}
          topicName={note.topic_id !== null ? topicsById.get(note.topic_id)?.name ?? null : null}
        />
      ))}
    </div>
  );
}
