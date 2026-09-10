import { Pencil, Trash2 } from "lucide-react";

import type { Assignment } from "@/lib/assignment-api";
import type { ProgressStatus } from "@/lib/dashboard-api";
import { calendarDaysFromNow, formatDueIn, formatShortDate, formatStatusLabel, truncateText } from "@/lib/format";
import styles from "./assignments.module.css";

const STATUS_OPTIONS: ProgressStatus[] = ["not_started", "in_progress", "completed"];

function getDueTag(assignment: Assignment): { label: string; className: string } | null {
  if (!assignment.due_date) return null;

  const label = formatDueIn(assignment.due_date);
  if (assignment.status === "completed") {
    return { label: formatShortDate(assignment.due_date), className: styles.tagNeutral };
  }

  const diffDays = calendarDaysFromNow(assignment.due_date);
  if (diffDays < 0) return { label, className: styles.tagDanger };
  if (diffDays <= 2) return { label, className: styles.tagWarning };
  return { label, className: styles.tagNeutral };
}

interface AssignmentCardProps {
  assignment: Assignment;
  topicName: string | null;
  subjectName?: string;
  onEdit: (assignment: Assignment) => void;
  onDelete: (assignment: Assignment) => void;
  onStatusChange: (assignment: Assignment, status: ProgressStatus) => void;
}

export function AssignmentCard({
  assignment,
  topicName,
  subjectName,
  onEdit,
  onDelete,
  onStatusChange,
}: AssignmentCardProps) {
  const dueTag = getDueTag(assignment);

  return (
    <div className={`card ${styles.card}`}>
      <div className={styles.cardTop}>
        <h3 className={styles.cardTitle}>{assignment.title}</h3>
        <div className={styles.cardActions}>
          <button
            type="button"
            className={styles.iconButton}
            onClick={() => onEdit(assignment)}
            aria-label={`Edit ${assignment.title}`}
            title="Edit"
          >
            <Pencil size={14} aria-hidden="true" />
          </button>
          <button
            type="button"
            className={`${styles.iconButton} ${styles.iconButtonDanger}`}
            onClick={() => onDelete(assignment)}
            aria-label={`Delete ${assignment.title}`}
            title="Delete"
          >
            <Trash2 size={14} aria-hidden="true" />
          </button>
        </div>
      </div>

      {assignment.description && (
        <p className={styles.cardPreview}>{truncateText(assignment.description, 140)}</p>
      )}

      <div className={styles.cardMeta}>
        <select
          className={styles.statusSelect}
          value={assignment.status}
          onChange={(e) => onStatusChange(assignment, e.target.value as ProgressStatus)}
          aria-label={`Status for ${assignment.title}`}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {formatStatusLabel(option)}
            </option>
          ))}
        </select>

        {subjectName && <span className={`${styles.tag} ${styles.tagNeutral}`}>{subjectName}</span>}

        <span className={`${styles.tag} ${topicName ? styles.tagPrimary : styles.tagNeutral}`}>
          {topicName ?? "General"}
        </span>

        {dueTag && <span className={`${styles.tag} ${dueTag.className}`}>{dueTag.label}</span>}
      </div>
    </div>
  );
}
