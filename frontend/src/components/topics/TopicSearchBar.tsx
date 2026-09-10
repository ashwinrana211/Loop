import { Search, X } from "lucide-react";

import styles from "./topics.module.css";

interface TopicSearchBarProps {
  query: string;
  onQueryChange: (value: string) => void;
  resultCount?: number;
}

export function TopicSearchBar({ query, onQueryChange, resultCount }: TopicSearchBarProps) {
  return (
    <div>
      <div className={styles.searchField}>
        <Search size={16} className={styles.searchIcon} aria-hidden="true" />
        <input
          type="text"
          className={`input ${styles.searchInput}`}
          placeholder="Search topics..."
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          aria-label="Search topics"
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
      {query && resultCount !== undefined && (
        <p className={styles.searchHint} style={{ marginTop: "0.5rem" }}>
          {resultCount === 0
            ? `No topics match "${query}"`
            : `${resultCount} topic${resultCount === 1 ? "" : "s"} match "${query}"`}
        </p>
      )}
    </div>
  );
}
