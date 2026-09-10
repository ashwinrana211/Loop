import { apiFetch } from "@/lib/api-client";
import type { ActivityType } from "@/lib/dashboard-api";

// Mirrors backend/app/study_sessions/schemas.py. Keep in sync with the actual API.
// Study sessions are subject-scoped: there is no cross-subject list endpoint.

export interface StudySession {
  id: number;
  subject_id: number;
  topic_id: number | null;
  activity_type: ActivityType;
  started_at: string;
  ended_at: string | null;
  duration_minutes: number | null;
  understanding_rating: number | null;
  difficulty_rating: number | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export function fetchStudySessions(subjectId: number): Promise<StudySession[]> {
  return apiFetch<StudySession[]>(`/subjects/${subjectId}/study-sessions`);
}

export function fetchStudySession(subjectId: number, sessionId: number): Promise<StudySession> {
  return apiFetch<StudySession>(`/subjects/${subjectId}/study-sessions/${sessionId}`);
}

export interface StudySessionCreateInput {
  topic_id?: number | null;
  activity_type: ActivityType;
  started_at: string;
  ended_at?: string | null;
  understanding_rating?: number | null;
  difficulty_rating?: number | null;
  notes?: string | null;
}

export function createStudySession(
  subjectId: number,
  payload: StudySessionCreateInput
): Promise<StudySession> {
  return apiFetch<StudySession>(`/subjects/${subjectId}/study-sessions`, {
    method: "POST",
    body: payload,
  });
}

export interface StudySessionUpdateInput {
  topic_id?: number | null;
  activity_type?: ActivityType;
  ended_at?: string | null;
  understanding_rating?: number | null;
  difficulty_rating?: number | null;
  notes?: string | null;
}

/**
 * Only keys present on `payload` are sent (exclude_unset PATCH semantics).
 * Setting `ended_at` recomputes `duration_minutes` server-side; explicitly
 * clearing `ended_at` (null) returns the session to an ongoing state.
 */
export function updateStudySession(
  subjectId: number,
  sessionId: number,
  payload: StudySessionUpdateInput
): Promise<StudySession> {
  return apiFetch<StudySession>(`/subjects/${subjectId}/study-sessions/${sessionId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteStudySession(subjectId: number, sessionId: number): Promise<void> {
  return apiFetch<void>(`/subjects/${subjectId}/study-sessions/${sessionId}`, {
    method: "DELETE",
  });
}
