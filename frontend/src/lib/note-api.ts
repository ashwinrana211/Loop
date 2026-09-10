import { apiFetch } from "@/lib/api-client";

// Mirrors backend/app/notes/schemas.py. Keep in sync with the actual API.

export interface Note {
  id: number;
  subject_id: number;
  topic_id: number | null;
  title: string;
  content: string;
  created_at: string;
  updated_at: string;
}

export function fetchNotes(subjectId: number): Promise<Note[]> {
  return apiFetch<Note[]>(`/subjects/${subjectId}/notes`);
}

export function fetchNote(subjectId: number, noteId: number): Promise<Note> {
  return apiFetch<Note>(`/subjects/${subjectId}/notes/${noteId}`);
}

export interface NoteCreateInput {
  title: string;
  content: string;
  topic_id?: number | null;
}

export function createNote(subjectId: number, payload: NoteCreateInput): Promise<Note> {
  return apiFetch<Note>(`/subjects/${subjectId}/notes`, { method: "POST", body: payload });
}

export interface NoteUpdateInput {
  title?: string;
  content?: string;
  topic_id?: number | null;
}

/**
 * Only keys present on `payload` are sent, matching the backend's
 * exclude_unset PATCH semantics - include `topic_id: null` explicitly to
 * clear the topic association, or omit the key entirely to leave it as-is.
 */
export function updateNote(
  subjectId: number,
  noteId: number,
  payload: NoteUpdateInput
): Promise<Note> {
  return apiFetch<Note>(`/subjects/${subjectId}/notes/${noteId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteNote(subjectId: number, noteId: number): Promise<void> {
  return apiFetch<void>(`/subjects/${subjectId}/notes/${noteId}`, { method: "DELETE" });
}
