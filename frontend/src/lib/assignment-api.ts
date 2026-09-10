import { apiFetch } from "@/lib/api-client";
import type { ProgressStatus } from "@/lib/dashboard-api";

// Mirrors backend/app/assignments/schemas.py. Keep in sync with the actual API.

export interface Assignment {
  id: number;
  subject_id: number;
  topic_id: number | null;
  title: string;
  description: string | null;
  requirements: string | null;
  status: ProgressStatus;
  due_date: string | null;
  created_at: string;
  updated_at: string;
}

export function fetchAssignments(subjectId: number): Promise<Assignment[]> {
  return apiFetch<Assignment[]>(`/subjects/${subjectId}/assignments`);
}

export function fetchAssignment(subjectId: number, assignmentId: number): Promise<Assignment> {
  return apiFetch<Assignment>(`/subjects/${subjectId}/assignments/${assignmentId}`);
}

export interface AssignmentCreateInput {
  title: string;
  description?: string;
  requirements?: string;
  topic_id?: number | null;
  due_date?: string | null;
  status?: ProgressStatus;
}

export function createAssignment(
  subjectId: number,
  payload: AssignmentCreateInput
): Promise<Assignment> {
  return apiFetch<Assignment>(`/subjects/${subjectId}/assignments`, {
    method: "POST",
    body: payload,
  });
}

export interface AssignmentUpdateInput {
  title?: string;
  description?: string | null;
  requirements?: string | null;
  topic_id?: number | null;
  due_date?: string | null;
  status?: ProgressStatus;
}

/**
 * Only keys present on `payload` are sent, matching the backend's
 * exclude_unset PATCH semantics - include `topic_id: null` / `due_date: null`
 * explicitly to clear those fields, or omit a key entirely to leave it
 * unchanged. Note: the backend rejects `status: null` outright, so `status`
 * must always be a real value when included.
 */
export function updateAssignment(
  subjectId: number,
  assignmentId: number,
  payload: AssignmentUpdateInput
): Promise<Assignment> {
  return apiFetch<Assignment>(`/subjects/${subjectId}/assignments/${assignmentId}`, {
    method: "PATCH",
    body: payload,
  });
}

export function deleteAssignment(subjectId: number, assignmentId: number): Promise<void> {
  return apiFetch<void>(`/subjects/${subjectId}/assignments/${assignmentId}`, {
    method: "DELETE",
  });
}
