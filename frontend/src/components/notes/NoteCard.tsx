import Link from "next/link";

import type { Note } from "@/lib/note-api";
import { formatRelativeTime, truncateText } from "@/lib/format";
import styles from "./notes.module.css";

interface NoteCardProps {
  note: Note;
  subjectId: number;
  topicName: string | null;
}

export function NoteCard({ note, subjectId, topicName }: NoteCardProps) {
  const preview = note.content.trim() ? truncateText(note.content, 150) : null;

  return (
    <Link href={`/subjects/${subjectId}/notes/${note.id}`} className={`card ${styles.card}`}>
      <div className={styles.cardHeader}>
        <h3 className={styles.cardTitle}>{note.title}</h3>
      </div>

      <p className={`${styles.cardPreview} ${preview ? "" : styles.cardPreviewEmpty}`}>
        {preview ?? "No content yet"}
      </p>

      <div className={styles.cardFooter}>
        <span className={`${styles.tag} ${topicName ? styles.tagPrimary : styles.tagNeutral}`}>
          {topicName ?? "General"}
        </span>
        <span>Updated {formatRelativeTime(note.updated_at)}</span>
      </div>
    </Link>
  );
}
