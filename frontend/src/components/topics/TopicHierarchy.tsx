import { SearchX, Sparkles } from "lucide-react";

import type { Topic } from "@/lib/subject-api";
import type { TopicNode } from "@/lib/topic-tree";
import { Button } from "@/components/ui/Button";
import { TopicRow } from "./TopicRow";
import styles from "./topics.module.css";

interface TopicHierarchyProps {
  tree: TopicNode[];
  hasAnyTopics: boolean;
  searchActive: boolean;
  expandedIds: Set<number>;
  onToggleExpand: (id: number) => void;
  onAddSubtopic: (topic: Topic) => void;
  onEdit: (topic: Topic) => void;
  onDelete: (topic: Topic) => void;
  onAddRootTopic: () => void;
  onClearSearch: () => void;
}

export function TopicHierarchy({
  tree,
  hasAnyTopics,
  searchActive,
  expandedIds,
  onToggleExpand,
  onAddSubtopic,
  onEdit,
  onDelete,
  onAddRootTopic,
  onClearSearch,
}: TopicHierarchyProps) {
  if (!hasAnyTopics) {
    return (
      <div className={`card ${styles.stateCard}`}>
        <span className={styles.stateIcon}>
          <Sparkles size={22} aria-hidden="true" />
        </span>
        <strong className={styles.stateTitle}>Break this subject into topics</strong>
        <p className={styles.stateMessage}>
          Create topics and subtopics to organize what you&apos;re learning - you can always
          reshape the structure later.
        </p>
        <div className={styles.stateActions}>
          <Button onClick={onAddRootTopic}>Create your first topic</Button>
        </div>
      </div>
    );
  }

  if (tree.length === 0 && searchActive) {
    return (
      <div className={`card ${styles.stateCard}`}>
        <span className={styles.stateIcon}>
          <SearchX size={22} aria-hidden="true" />
        </span>
        <strong className={styles.stateTitle}>No topics found</strong>
        <p className={styles.stateMessage}>Try a different search term, or clear the search.</p>
        <div className={styles.stateActions}>
          <Button variant="secondary" onClick={onClearSearch}>
            Clear search
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className={`card ${styles.hierarchyCard}`}>
      <div className={styles.tree}>
        {tree.map((topic) => (
          <TopicRow
            key={topic.id}
            topic={topic}
            isExpanded={expandedIds.has(topic.id)}
            forceExpanded={searchActive}
            expandedIds={expandedIds}
            onToggleExpand={onToggleExpand}
            onAddSubtopic={onAddSubtopic}
            onEdit={onEdit}
            onDelete={onDelete}
          />
        ))}
      </div>
    </div>
  );
}
