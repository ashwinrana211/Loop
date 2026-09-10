import { ChevronRight, Plus, Pencil, Trash2 } from "lucide-react";

import type { Topic } from "@/lib/subject-api";
import type { TopicNode } from "@/lib/topic-tree";
import { formatStatusLabel } from "@/lib/format";
import styles from "./topics.module.css";

const STATUS_DOT_CLASS: Record<Topic["status"], string> = {
  not_started: "statusDotNotStarted",
  in_progress: "statusDotInProgress",
  completed: "statusDotCompleted",
};

const STATUS_TAG_CLASS: Record<Topic["status"], string> = {
  not_started: "tagNeutral",
  in_progress: "tagPrimary",
  completed: "tagSuccess",
};

interface TopicRowProps {
  topic: TopicNode;
  isExpanded: boolean;
  forceExpanded: boolean;
  expandedIds: Set<number>;
  onToggleExpand: (id: number) => void;
  onAddSubtopic: (topic: Topic) => void;
  onEdit: (topic: Topic) => void;
  onDelete: (topic: Topic) => void;
}

export function TopicRow({
  topic,
  isExpanded,
  forceExpanded,
  expandedIds,
  onToggleExpand,
  onAddSubtopic,
  onEdit,
  onDelete,
}: TopicRowProps) {
  const hasChildren = topic.children.length > 0;
  const expanded = forceExpanded || isExpanded;

  return (
    <div>
      <div className={styles.row}>
        <div className={styles.rowMain}>
          {hasChildren ? (
            <button
              type="button"
              className={`${styles.toggle} ${expanded ? styles.toggleOpen : ""}`}
              onClick={() => onToggleExpand(topic.id)}
              aria-expanded={expanded}
              aria-label={expanded ? `Collapse ${topic.name}` : `Expand ${topic.name}`}
            >
              <ChevronRight size={16} aria-hidden="true" />
            </button>
          ) : (
            <span className={styles.toggleSpacer} aria-hidden="true" />
          )}

          <span className={`${styles.statusDot} ${styles[STATUS_DOT_CLASS[topic.status]]}`} aria-hidden="true" />

          <div className={styles.rowBody}>
            <div className={styles.rowTitleLine}>
              <span className={styles.rowName}>{topic.name}</span>
              <span className={`${styles.tag} ${styles[STATUS_TAG_CLASS[topic.status]]}`}>
                {formatStatusLabel(topic.status)}
              </span>
              {hasChildren && (
                <span className={styles.rowChildCount}>
                  {topic.children.length} {topic.children.length === 1 ? "subtopic" : "subtopics"}
                </span>
              )}
            </div>
            {topic.description && <span className={styles.rowDescription}>{topic.description}</span>}
          </div>
        </div>

        <div className={styles.rowActions}>
          <button
            type="button"
            className={styles.rowActionButton}
            onClick={() => onAddSubtopic(topic)}
            aria-label={`Add subtopic under ${topic.name}`}
            title="Add subtopic"
          >
            <Plus size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={styles.rowActionButton}
            onClick={() => onEdit(topic)}
            aria-label={`Edit ${topic.name}`}
            title="Edit"
          >
            <Pencil size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.rowActionButton} ${styles.rowActionDanger}`}
            onClick={() => onDelete(topic)}
            aria-label={`Delete ${topic.name}`}
            title="Delete"
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {hasChildren && (
        <div className={`${styles.children} ${!expanded ? styles.childrenCollapsed : ""}`}>
          <div className={styles.childrenInner}>
            <div className={styles.tree}>
              {topic.children.map((child) => (
                <TopicRow
                  key={child.id}
                  topic={child}
                  isExpanded={expandedIds.has(child.id)}
                  forceExpanded={forceExpanded}
                  expandedIds={expandedIds}
                  onToggleExpand={onToggleExpand}
                  onAddSubtopic={onAddSubtopic}
                  onEdit={onEdit}
                  onDelete={onDelete}
                />
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
