import { apiFetch } from "./api-client";

export type StartingPoint = "unsure" | "beginner" | "course" | "exam";

export interface LearningOutline {
  subject_name: string;
  topics: string[];
  first_topic_index: number;
}

export interface SetupInput {
  goal: string;
  experience: StartingPoint;
  outline: LearningOutline;
  request_id: string;
}

export interface SetupResult {
  subject_id: number;
  topic_id: number;
  conversation_id: number;
}

export function proposeOutline(goal: string, experience: StartingPoint) {
  return apiFetch<LearningOutline>("/learning-setup/outline", { method: "POST", body: { goal, experience } });
}

export function confirmLearningSetup(body: SetupInput) {
  return apiFetch<SetupResult>("/learning-setup", { method: "POST", body });
}

export function setupSkipped(userId: number): boolean {
  try { return localStorage.getItem(`loop:setup-skipped:${userId}`) === "1"; }
  catch { return false; }
}

export function skipSetup(userId: number) {
  try { localStorage.setItem(`loop:setup-skipped:${userId}`, "1"); }
  catch { /* Setup remains accessible even when browser storage is unavailable. */ }
}
