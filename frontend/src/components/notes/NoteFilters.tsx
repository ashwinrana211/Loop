import { Search, X } from "lucide-react";

import type { Topic } from "@/lib/subject-api";
import { buildTopicTree, flattenTopicOptions } from "@/lib/topic-tree";
import styles from "./notes.module.css";

export type TopicFilterValue = "all" | "general" | number;

interface NoteFiltersProps {
  query: string;
  onQueryChange: (value: string) => void;
  topics: Topic[];
  topicFilter: TopicFilterValue;
  onTopicFilterChange: (value: TopicFilterValue) => void;
}

export function NoteFilters({
  query,
  onQueryChange,
  topics,
  topicFilter,
  onTopicFilterChange,
}: NoteFiltersProps) {
  const topicOptions = flattenTopicOptions(buildTopicTree(topics));

  return (
    <div className={styles.controls}>
      <div className={styles.searchField}>
        <Search size={16} className={styles.searchIcon} aria-hidden="true" />
        <input
          type="text"
          className={`input ${styles.searchInput}`}
          placeholder="Search notes..."
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          aria-label="Search notes"
        />
        {query && (
          <button
            type="button"
            className={styles.searchClear}
            onClick={() => onQueryChange("")}
            aria-label="Clear search"
          >
            <X size={14} aria-hidden="true" />
          </button>
        )}
      </div>

      {topics.length > 0 && (
        <select
          className={styles.topicSelect}
          value={String(topicFilter)}
          onChange={(e) => {
            const value = e.target.value;
            if (value === "all" || value === "general") onTopicFilterChange(value);
            else onTopicFilterChange(Number(value));
          }}
          aria-label="Filter by topic"
        >
          <option value="all">All Notes</option>
          <option value="general">General Notes</option>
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
