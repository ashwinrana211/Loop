import type { Topic } from "@/lib/subject-api";
import type { ProgressStatus } from "@/lib/dashboard-api";
import { buildTopicTree, flattenTopicOptions } from "@/lib/topic-tree";
import { formatStatusLabel } from "@/lib/format";
import styles from "./assignments.module.css";

export type StatusFilterValue = "all" | ProgressStatus;
export type TopicFilterValue = "all" | "general" | number;

const STATUS_OPTIONS: ProgressStatus[] = ["not_started", "in_progress", "completed"];

interface AssignmentFiltersProps {
  statusFilter: StatusFilterValue;
  onStatusFilterChange: (value: StatusFilterValue) => void;
  topics: Topic[];
  topicFilter: TopicFilterValue;
  onTopicFilterChange: (value: TopicFilterValue) => void;
}

export function AssignmentFilters({
  statusFilter,
  onStatusFilterChange,
  topics,
  topicFilter,
  onTopicFilterChange,
}: AssignmentFiltersProps) {
  const topicOptions = flattenTopicOptions(buildTopicTree(topics));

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

      {topics.length > 0 && (
        <select
          className={styles.select}
          value={String(topicFilter)}
          onChange={(e) => {
            const value = e.target.value;
            if (value === "all" || value === "general") onTopicFilterChange(value);
            else onTopicFilterChange(Number(value));
          }}
          aria-label="Filter by topic"
        >
          <option value="all">All Assignments</option>
          <option value="general">General / No Topic</option>
          {topicOptions.map((option) => (
            <option key={option.id} value={option.id}>
              {"— ".repeat(option.depth)}
              {option.name}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
