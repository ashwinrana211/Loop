import { ClipboardList, SearchX } from "lucide-react";

import type { Assignment } from "@/lib/assignment-api";
import type { Topic } from "@/lib/subject-api";
import type { ProgressStatus } from "@/lib/dashboard-api";
import { AssignmentCard } from "./AssignmentCard";
import styles from "./assignments.module.css";

interface AssignmentsListProps {
  assignments: Assignment[];
  hasAnyAssignments: boolean;
  filtersActive: boolean;
  topics: Topic[];
  onCreate: () => void;
  onEdit: (assignment: Assignment) => void;
  onDelete: (assignment: Assignment) => void;
  onStatusChange: (assignment: Assignment, status: ProgressStatus) => void;
  onClearFilters: () => void;
}

export function AssignmentsList({
  assignments,
  hasAnyAssignments,
  filtersActive,
  topics,
  onCreate,
  onEdit,
  onDelete,
  onStatusChange,
  onClearFilters,
}: AssignmentsListProps) {
  if (!hasAnyAssignments) {
    return (
      <div className={`card ${styles.stateCard}`}>
        <span className={styles.stateIcon}>
          <ClipboardList size={22} aria-hidden="true" />
        </span>
        <strong className={styles.stateTitle}>No assignments yet</strong>
        <p className={styles.stateMessage}>
          Track what&apos;s due for this subject by creating your first assignment.
        </p>
        <div className={styles.stateActions}>
          <button type="button" className="btn btn-primary" onClick={onCreate}>
            Create your first assignment
          </button>
        </div>
      </div>
    );
  }

  if (assignments.length === 0 && filtersActive) {
    return (
      <div className={`card ${styles.stateCard}`}>
        <span className={styles.stateIcon}>
          <SearchX size={22} aria-hidden="true" />
        </span>
        <strong className={styles.stateTitle}>No assignments found</strong>
        <p className={styles.stateMessage}>Try different filters, or clear them to see everything.</p>
        <div className={styles.stateActions}>
          <button type="button" className="btn btn-secondary" onClick={onClearFilters}>
            Clear filters
          </button>
        </div>
      </div>
    );
  }

  const topicsById = new Map(topics.map((t) => [t.id, t]));

  return (
    <div className={styles.list}>
      {assignments.map((assignment) => (
        <AssignmentCard
          key={assignment.id}
          assignment={assignment}
          topicName={
            assignment.topic_id !== null ? topicsById.get(assignment.topic_id)?.name ?? null : null
          }
          onEdit={onEdit}
          onDelete={onDelete}
          onStatusChange={onStatusChange}
        />
      ))}
    </div>
  );
}
