"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { SearchX } from "lucide-react";

import { ApiError } from "@/lib/api-client";
import { fetchSubject, fetchTopics, type Subject, type Topic } from "@/lib/subject-api";
import { fetchNotes, type Note } from "@/lib/note-api";
import { NotesPageHeader } from "@/components/notes/NotesPageHeader";
import { NoteFilters, type TopicFilterValue } from "@/components/notes/NoteFilters";
import { NotesList } from "@/components/notes/NotesList";
import { NotesPageSkeleton } from "@/components/notes/NotesPageSkeleton";
import { NotesPageError } from "@/components/notes/NotesPageError";
import styles from "@/components/notes/notes.module.css";

type Status = "loading" | "not-found" | "error" | "success";

export default function NotesLibraryPage() {
  const params = useParams<{ subjectId: string }>();
  const subjectId = Number(params.subjectId);

  const [status, setStatus] = useState<Status>("loading");
  const [subject, setSubject] = useState<Subject | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [notes, setNotes] = useState<Note[]>([]);

  const [query, setQuery] = useState("");
  const [topicFilter, setTopicFilter] = useState<TopicFilterValue>("all");

  const load = useCallback(() => {
    return Promise.resolve()
      .then(() => {
        if (!Number.isFinite(subjectId)) {
          throw new ApiError("Subject not found", 404, null);
        }
        return Promise.all([fetchSubject(subjectId), fetchTopics(subjectId), fetchNotes(subjectId)]);
      })
      .then(([subjectData, topicList, noteList]) => {
        setSubject(subjectData);
        setTopics(topicList);
        setNotes(noteList);
        setStatus("success");
      })
      .catch((error) => {
        if (error instanceof ApiError && error.status === 404) {
          setStatus("not-found");
        } else {
          setStatus("error");
        }
      });
  }, [subjectId]);

  useEffect(() => {
    load();
  }, [load]);

  function handleRetry() {
    setStatus("loading");
    load();
  }

  function clearFilters() {
    setQuery("");
    setTopicFilter("all");
  }

  const visibleNotes = useMemo(() => {
    let result = notes;

    if (topicFilter === "general") {
      result = result.filter((n) => n.topic_id === null);
    } else if (topicFilter !== "all") {
      result = result.filter((n) => n.topic_id === topicFilter);
    }

    const trimmed = query.trim().toLowerCase();
    if (trimmed) {
      result = result.filter(
        (n) => n.title.toLowerCase().includes(trimmed) || n.content.toLowerCase().includes(trimmed)
      );
    }

    return result;
  }, [notes, query, topicFilter]);

  const filtersActive = query.trim().length > 0 || topicFilter !== "all";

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
          <strong className={styles.stateTitle}>This subject isn&apos;t available</strong>
          <p className={styles.stateMessage}>
            It may have been removed, or it doesn&apos;t belong to your account.
          </p>
          <div className={styles.stateActions}>
            <Link href="/subjects" className="btn btn-primary">
              Back to subjects
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (status === "error" || !subject) {
    return <NotesPageError onRetry={handleRetry} />;
  }

  return (
    <div className={styles.page}>
      <NotesPageHeader subjectId={subjectId} subjectName={subject.name} />

      {notes.length > 0 && (
        <NoteFilters
          query={query}
          onQueryChange={setQuery}
          topics={topics}
          topicFilter={topicFilter}
          onTopicFilterChange={setTopicFilter}
        />
      )}

      {filtersActive && (
        <p className={styles.resultHint}>
          {visibleNotes.length} {visibleNotes.length === 1 ? "note" : "notes"} match the current
          filters.
        </p>
      )}

      <NotesList
        notes={visibleNotes}
        hasAnyNotes={notes.length > 0}
        filtersActive={filtersActive}
        subjectId={subjectId}
        topics={topics}
        onClearFilters={clearFilters}
      />
    </div>
  );
}
