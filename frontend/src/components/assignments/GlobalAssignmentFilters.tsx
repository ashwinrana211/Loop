import type { Subject } from "@/lib/subject-api";
import type { ProgressStatus } from "@/lib/dashboard-api";
import { formatStatusLabel } from "@/lib/format";
import styles from "./assignments.module.css";

export type StatusFilterValue = "all" | ProgressStatus;
export type SubjectFilterValue = "all" | number;

const STATUS_OPTIONS: ProgressStatus[] = ["not_started", "in_progress", "completed"];

interface GlobalAssignmentFiltersProps {
  statusFilter: StatusFilterValue;
  onStatusFilterChange: (value: StatusFilterValue) => void;
  subjects: Subject[];
  subjectFilter: SubjectFilterValue;
  onSubjectFilterChange: (value: SubjectFilterValue) => void;
}

export function GlobalAssignmentFilters({
  statusFilter,
  onStatusFilterChange,
  subjects,
  subjectFilter,
  onSubjectFilterChange,
}: GlobalAssignmentFiltersProps) {
  return (
    <div className={styles.controls}>
      <select
        className={styles.select}
        value={statusFilter}
        onChange={(e) => onStatusFilterChange(e.target.value as StatusFilterValue)}
        aria-label="Filter by status"
      >
        <option value="all">All Statuses</option>
        {STATUS_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {formatStatusLabel(option)}
          </option>
        ))}
      </select>

      {subjects.length > 1 && (
        <select
          className={styles.select}
          value={String(subjectFilter)}
          onChange={(e) => {
            const value = e.target.value;
            onSubjectFilterChange(value === "all" ? "all" : Number(value));
          }}
          aria-label="Filter by subject"
        >
          <option value="all">All Subjects</option>
          {subjects.map((subject) => (
            <option key={subject.id} value={subject.id}>
              {subject.name}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
