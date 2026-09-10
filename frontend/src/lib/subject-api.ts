import { apiFetch, ApiError } from "@/lib/api-client";
import type { ActivityType, ProgressStatus } from "@/lib/dashboard-api";

// Mirrors backend/app/subjects/schemas.py, app/topics/schemas.py, and
// app/progress/schemas.py. Keep in sync with the actual API responses.

export interface Subject {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface Topic {
  id: number;
  subject_id: number;
  parent_topic_id: number | null;
  name: string;
  description: string | null;
  status: ProgressStatus;
  created_at: string;
  updated_at: string;
}

export interface SubjectContext {
  id: number;
  subject_id: number;
  teaching_style: string | null;
  teacher_preferences: string | null;
  assignment_guidelines: string | null;
  additional_context: string | null;
  created_at: string;
  updated_at: string;
}

export interface SubjectProgress {
  total_topics: number;
  not_started_topics: number;
  in_progress_topics: number;
  completed_topics: number;
  completion_percentage: number;
  /** Derived from topic statuses (never a stored field) - see backend derive_subject_learning_state. */
  learning_state: ProgressStatus;
  total_study_sessions: number;
  total_study_minutes: number;
  average_understanding_rating: number | null;
  average_difficulty_rating: number | null;
  total_assignments: number;
  not_started_assignments: number;
  in_progress_assignments: number;
  completed_assignments: number;
}

export interface TopicProgress {
  topic_id: number;
  topic_name: string;
  status: ProgressStatus;
  direct_study_session_count: number;
  direct_study_minutes: number;
  average_understanding_rating: number | null;
  average_difficulty_rating: number | null;
  note_count: number;
  assignment_count: number;
}

export interface SubjectCreateInput {
  name: string;
  description?: string;
}

export function listSubjects(): Promise<Subject[]> {
  return apiFetch<Subject[]>("/subjects");
}

export function createSubject(payload: SubjectCreateInput): Promise<Subject> {
  return apiFetch<Subject>("/subjects", { method: "POST", body: payload });
}

/** Cascades on the backend: deletes the subject's topics, notes,
 * assignments, study sessions, conversations, and saved context with it. */
export function deleteSubject(subjectId: number): Promise<void> {
  return apiFetch<void>(`/subjects/${subjectId}`, { method: "DELETE" });
}

export function fetchSubject(subjectId: number): Promise<Subject> {
  return apiFetch<Subject>(`/subjects/${subjectId}`);
}

export function fetchTopics(subjectId: number): Promise<Topic[]> {
  return apiFetch<Topic[]>(`/subjects/${subjectId}/topics`);
}

export interface TopicCreateInput {
  name: string;
  description?: string;
  parent_topic_id?: number | null;
  status?: ProgressStatus;
}

export function createTopic(subjectId: number, payload: TopicCreateInput): Promise<Topic> {
  return apiFetch<Topic>(`/subjects/${subjectId}/topics`, { method: "POST", body: payload });
}

export interface TopicUpdateInput {
  name?: string;
  description?: string | null;
  status?: ProgressStatus;
  parent_topic_id?: number | null;
}

/**
 * Only keys actually present on `payload` are sent, matching the backend's
 * exclude_unset PATCH semantics - e.g. include `parent_topic_id: null`
 * explicitly to move a topic to root, but omit the key entirely to leave
 * the parent unchanged.
 */
export function updateTopic(
  subjectId: number,
  topicId: number,
  payload: TopicUpdateInput
): Promise<Topic> {
  return apiFetch<Topic>(`/subjects/${subjectId}/topics/${topicId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteTopic(subjectId: number, topicId: number): Promise<void> {
  return apiFetch<void>(`/subjects/${subjectId}/topics/${topicId}`, { method: "DELETE" });
}

export function fetchSubjectProgress(subjectId: number): Promise<SubjectProgress> {
  return apiFetch<SubjectProgress>(`/subjects/${subjectId}/progress`);
}

export function fetchTopicProgress(subjectId: number, topicId: number): Promise<TopicProgress> {
  return apiFetch<TopicProgress>(`/subjects/${subjectId}/topics/${topicId}/progress`);
}

export interface RecentActivityItem {
  session_id: number;
  topic_id: number | null;
  topic_name: string | null;
  activity_type: ActivityType;
  started_at: string;
  ended_at: string | null;
  duration_minutes: number | null;
  understanding_rating: number | null;
  difficulty_rating: number | null;
  notes: string | null;
}

/** Most recent study-session activity for this subject, newest first (backend caps at 10). */
export function fetchRecentActivity(subjectId: number): Promise<RecentActivityItem[]> {
  return apiFetch<RecentActivityItem[]>(`/subjects/${subjectId}/activity/recent`);
}

export interface WeakTopic {
  topic_id: number;
  topic_name: string;
  average_understanding_rating: number | null;
  average_difficulty_rating: number | null;
  completed_session_count: number;
  total_study_minutes: number;
}

/** Topics with low understanding or high difficulty ratings, worst first. */
export function fetchWeakTopics(subjectId: number): Promise<WeakTopic[]> {
  return apiFetch<WeakTopic[]>(`/subjects/${subjectId}/insights/weak-topics`);
}

/** Returns null when the subject simply has no context set yet (backend 404). */
export async function fetchSubjectContext(subjectId: number): Promise<SubjectContext | null> {
  try {
    return await apiFetch<SubjectContext>(`/subjects/${subjectId}/context`);
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) {
      return null;
    }
    throw error;
  }
}

export interface SubjectContextInput {
  teaching_style: string | null;
  teacher_preferences: string | null;
  assignment_guidelines: string | null;
  additional_context: string | null;
}

/** Creates or updates this subject's context in one call - the backend upserts. */
export function saveSubjectContext(
  subjectId: number,
  input: SubjectContextInput
): Promise<SubjectContext> {
  return apiFetch<SubjectContext>(`/subjects/${subjectId}/context`, {
    method: "PUT",
    body: input,
  });
}
