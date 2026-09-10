import { apiFetch } from "@/lib/api-client";

// Mirrors backend/app/dashboard/schemas.py and backend/app/models/enums.py.
// Keep these in sync with the actual API response shape, not assumptions.

export type ActivityType = "study" | "revision" | "practice" | "assignment";
export type ProgressStatus = "not_started" | "in_progress" | "completed";

export interface DashboardOverview {
  total_study_sessions: number;
  total_completed_study_minutes: number;
  current_streak_days: number;
  total_subjects: number;
  active_subjects: number;
}

export interface ContinueLearning {
  subject_id: number;
  subject_name: string;
  topic_id: number;
  topic_name: string;
  activity_type: ActivityType;
  started_at: string;
  ended_at: string | null;
  duration_minutes: number | null;
}

export interface DashboardActivityItem {
  session_id: number;
  subject_id: number;
  subject_name: string;
  topic_id: number | null;
  topic_name: string | null;
  activity_type: ActivityType;
  started_at: string;
  ended_at: string | null;
  duration_minutes: number | null;
}

export interface DashboardWeakTopic {
  subject_id: number;
  subject_name: string;
  topic_id: number;
  topic_name: string;
  average_understanding_rating: number | null;
  average_difficulty_rating: number | null;
  completed_session_count: number;
}

export interface UpcomingAssignment {
  assignment_id: number;
  subject_id: number;
  subject_name: string;
  topic_id: number | null;
  topic_name: string | null;
  title: string;
  description: string | null;
  status: ProgressStatus;
  due_date: string;
}

export interface SubjectSummary {
  subject_id: number;
  subject_name: string;
  topic_count: number;
  completed_topic_count: number;
  completion_percentage: number;
  /** Derived from topic statuses (never a stored field) - see backend derive_subject_learning_state. */
  learning_state: ProgressStatus;
  total_study_minutes: number;
  study_session_count: number;
  last_studied_at: string | null;
}

export interface LearningStart {
  subject_id: number;
  subject_name: string;
  topic_id: number;
  topic_name: string;
  conversation_id: number | null;
}

export interface DashboardResponse {
  learning_start: LearningStart | null;
  overview: DashboardOverview;
  continue_learning: ContinueLearning | null;
  recent_activity: DashboardActivityItem[];
  weak_topics: DashboardWeakTopic[];
  upcoming_assignments: UpcomingAssignment[];
  subjects: SubjectSummary[];
}

export function fetchDashboard(): Promise<DashboardResponse> {
  return apiFetch<DashboardResponse>("/dashboard");
}
