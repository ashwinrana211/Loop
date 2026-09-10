import { Search } from "lucide-react";

import type { SubjectSortOption } from "@/lib/subject-library";
import styles from "./SubjectsLibrary.module.css";

interface SubjectSearchSortProps {
  query: string;
  onQueryChange: (value: string) => void;
  sort: SubjectSortOption;
  onSortChange: (value: SubjectSortOption) => void;
}

export function SubjectSearchSort({ query, onQueryChange, sort, onSortChange }: SubjectSearchSortProps) {
  return (
    <div className={styles.controls}>
      <div className={styles.searchField}>
        <Search size={16} className={styles.searchIcon} aria-hidden="true" />
        <input
          type="text"
          className={`input ${styles.searchInput}`}
          placeholder="Search subjects..."
          value={query}
          onChange={(e) => onQueryChange(e.target.value)}
          aria-label="Search subjects"
        />
      </div>

      <select
        className={styles.sortSelect}
        value={sort}
        onChange={(e) => onSortChange(e.target.value as SubjectSortOption)}
        aria-label="Sort subjects"
      >
        <option value="recently_studied">Recently studied</option>
        <option value="recently_updated">Recently updated</option>
        <option value="alphabetical">Alphabetical</option>
      </select>
    </div>
  );
}
