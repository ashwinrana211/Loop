import Link from "next/link";
import { ClipboardList, SearchX } from "lucide-react";

import type { Assignment } from "@/lib/assignment-api";
import type { Topic } from "@/lib/subject-api";
import type { ProgressStatus } from "@/lib/dashboard-api";
import { AssignmentCard } from "./AssignmentCard";
import styles from "./assignments.module.css";

export interface GlobalAssignment extends Assignment {
  subjectName: string;
}

interface GlobalAssignmentsListProps {
  assignments: GlobalAssignment[];
  hasAnyAssignments: boolean;
  filtersActive: boolean;
  topicsBySubject: Map<number, Topic[]>;
  onCreate: () => void;
  onEdit: (assignment: GlobalAssignment) => void;
  onDelete: (assignment: GlobalAssignment) => void;
  onStatusChange: (assignment: GlobalAssignment, status: ProgressStatus) => void;
  onClearFilters: () => void;
}

export function GlobalAssignmentsList({
  assignments,
  hasAnyAssignments,
  filtersActive,
  topicsBySubject,
  onCreate,
  onEdit,
  onDelete,
  onStatusChange,
  onClearFilters,
}: GlobalAssignmentsListProps) {
  if (!hasAnyAssignments) {
    return (
      <div className={`card ${styles.stateCard}`}>
        <span className={styles.stateIcon}>
          <ClipboardList size={22} aria-hidden="true" />
        </span>
        <strong className={styles.stateTitle}>No assignments yet</strong>
        <p className={styles.stateMessage}>
          Create your first assignment from here, or from within a subject.
        </p>
        <div className={styles.stateActions}>
          <button type="button" className="btn btn-primary" onClick={onCreate}>
            Create your first assignment
          </button>
          <Link href="/subjects" className="btn btn-secondary">
            Browse subjects
          </Link>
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

  return (
    <div className={styles.list}>
      {assignments.map((assignment) => {
        const topics = topicsBySubject.get(assignment.subject_id) ?? [];
        const topicName =
          assignment.topic_id !== null
            ? topics.find((t) => t.id === assignment.topic_id)?.name ?? null
            : null;

        return (
          <AssignmentCard
            key={`${assignment.subject_id}-${assignment.id}`}
            assignment={assignment}
            topicName={topicName}
            subjectName={assignment.subjectName}
            onEdit={() => onEdit(assignment)}
            onDelete={() => onDelete(assignment)}
            onStatusChange={(_, status) => onStatusChange(assignment, status)}
          />
        );
      })}
    </div>
  );
}
