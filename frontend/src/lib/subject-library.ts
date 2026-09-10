import type { Subject } from "@/lib/subject-api";
import type { ProgressStatus, SubjectSummary } from "@/lib/dashboard-api";

export interface LibrarySubject {
  id: number;
  name: string;
  description: string | null;
  created_at: string;
  updated_at: string;
  topic_count: number;
  completed_topic_count: number;
  completion_percentage: number;
  learning_state: ProgressStatus;
  total_study_minutes: number;
  study_session_count: number;
  last_studied_at: string | null;
}

/**
 * Combines the plain subject list (name/description/timestamps) with the
 * progress aggregates already computed by the dashboard endpoint, so this
 * page never has to issue one progress request per subject.
 */
export function mergeSubjectsWithProgress(
  subjects: Subject[],
  summaries: SubjectSummary[]
): LibrarySubject[] {
  const summaryById = new Map(summaries.map((summary) => [summary.subject_id, summary]));

  return subjects.map((subject) => {
    const summary = summaryById.get(subject.id);
    return {
      id: subject.id,
      name: subject.name,
      description: subject.description,
      created_at: subject.created_at,
      updated_at: subject.updated_at,
      topic_count: summary?.topic_count ?? 0,
      completed_topic_count: summary?.completed_topic_count ?? 0,
      completion_percentage: summary?.completion_percentage ?? 0,
      learning_state: summary?.learning_state ?? "not_started",
      total_study_minutes: summary?.total_study_minutes ?? 0,
      study_session_count: summary?.study_session_count ?? 0,
      last_studied_at: summary?.last_studied_at ?? null,
    };
  });
}

export type SubjectSortOption = "recently_studied" | "recently_updated" | "alphabetical";

export function sortSubjects(subjects: LibrarySubject[], sort: SubjectSortOption): LibrarySubject[] {
  const sorted = [...subjects];

  switch (sort) {
    case "alphabetical":
      return sorted.sort((a, b) => a.name.localeCompare(b.name));
    case "recently_updated":
      return sorted.sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
    case "recently_studied":
    default:
      return sorted.sort((a, b) => {
        if (!a.last_studied_at && !b.last_studied_at) return 0;
        if (!a.last_studied_at) return 1;
        if (!b.last_studied_at) return -1;
        return new Date(b.last_studied_at).getTime() - new Date(a.last_studied_at).getTime();
      });
  }
}

export function filterSubjects(subjects: LibrarySubject[], query: string): LibrarySubject[] {
  const trimmed = query.trim().toLowerCase();
  if (!trimmed) return subjects;

  return subjects.filter(
    (subject) =>
      subject.name.toLowerCase().includes(trimmed) ||
      (subject.description?.toLowerCase().includes(trimmed) ?? false)
  );
}
