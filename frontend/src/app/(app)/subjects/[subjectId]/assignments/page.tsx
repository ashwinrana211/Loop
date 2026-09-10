"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { SearchX } from "lucide-react";

import { ApiError } from "@/lib/api-client";
import { fetchSubject, fetchTopics, type Subject, type Topic } from "@/lib/subject-api";
import {
  fetchAssignments,
  updateAssignment,
  type Assignment,
} from "@/lib/assignment-api";
import type { ProgressStatus } from "@/lib/dashboard-api";
import { AssignmentsPageHeader } from "@/components/assignments/AssignmentsPageHeader";
import {
  AssignmentFilters,
  type StatusFilterValue,
  type TopicFilterValue,
} from "@/components/assignments/AssignmentFilters";
import { AssignmentsOverview } from "@/components/assignments/AssignmentsOverview";
import { AssignmentsList } from "@/components/assignments/AssignmentsList";
import { AssignmentFormDialog } from "@/components/assignments/AssignmentFormDialog";
import { DeleteAssignmentDialog } from "@/components/assignments/DeleteAssignmentDialog";
import { AssignmentsPageSkeleton } from "@/components/assignments/AssignmentsPageSkeleton";
import { AssignmentsPageError } from "@/components/assignments/AssignmentsPageError";
import styles from "@/components/assignments/assignments.module.css";

type Status = "loading" | "not-found" | "error" | "success";

export default function AssignmentsPage() {
  const params = useParams<{ subjectId: string }>();
  const subjectId = Number(params.subjectId);

  const [status, setStatus] = useState<Status>("loading");
  const [subject, setSubject] = useState<Subject | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [assignments, setAssignments] = useState<Assignment[]>([]);

  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("all");
  const [topicFilter, setTopicFilter] = useState<TopicFilterValue>("all");

  const [formSeq, setFormSeq] = useState(0);
  const [formOpen, setFormOpen] = useState(false);
  const [formTarget, setFormTarget] = useState<Assignment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Assignment | null>(null);
  const [statusChangeError, setStatusChangeError] = useState<string | null>(null);

  const load = useCallback(() => {
    return Promise.resolve()
      .then(() => {
        if (!Number.isFinite(subjectId)) {
          throw new ApiError("Subject not found", 404, null);
        }
        return Promise.all([fetchSubject(subjectId), fetchTopics(subjectId), fetchAssignments(subjectId)]);
      })
      .then(([subjectData, topicList, assignmentList]) => {
        setSubject(subjectData);
        setTopics(topicList);
        setAssignments(assignmentList);
        setStatus("success");
      })
      .catch((error) => {
        if (error instanceof ApiError && error.status === 404) {
          setStatus("not-found");
        } else {
          setStatus("error");
        }
      });
  }, [subjectId]);

  useEffect(() => {
    load();
  }, [load]);

  function handleRetry() {
    setStatus("loading");
    load();
  }

  function clearFilters() {
    setStatusFilter("all");
    setTopicFilter("all");
  }

  function openCreateDialog() {
    setFormTarget(null);
    setFormSeq((n) => n + 1);
    setFormOpen(true);
  }

  function openEditDialog(assignment: Assignment) {
    setFormTarget(assignment);
    setFormSeq((n) => n + 1);
    setFormOpen(true);
  }

  function handleSaved(saved: Assignment) {
    setAssignments((prev) => {
      const exists = prev.some((a) => a.id === saved.id);
      return exists ? prev.map((a) => (a.id === saved.id ? saved : a)) : [saved, ...prev];
    });
  }

  function handleDeleted(assignmentId: number) {
    setAssignments((prev) => prev.filter((a) => a.id !== assignmentId));
  }

  function handleStatusChange(assignment: Assignment, newStatus: ProgressStatus) {
    const previous = assignment.status;
    setStatusChangeError(null);
    setAssignments((prev) =>
      prev.map((a) => (a.id === assignment.id ? { ...a, status: newStatus } : a))
    );

    updateAssignment(subjectId, assignment.id, { status: newStatus })
      .then((updated) => {
        setAssignments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      })
      .catch((error) => {
        setAssignments((prev) =>
          prev.map((a) => (a.id === assignment.id ? { ...a, status: previous } : a))
        );
        setStatusChangeError(
          error instanceof ApiError ? error.message : "Couldn't update the status. Please try again."
        );
      });
  }

  const visibleAssignments = useMemo(() => {
    let result = assignments;

    if (statusFilter !== "all") {
      result = result.filter((a) => a.status === statusFilter);
    }

    if (topicFilter === "general") {
      result = result.filter((a) => a.topic_id === null);
    } else if (topicFilter !== "all") {
      result = result.filter((a) => a.topic_id === topicFilter);
    }

    return result;
  }, [assignments, statusFilter, topicFilter]);

  const filtersActive = statusFilter !== "all" || topicFilter !== "all";

  if (status === "loading") {
    return <AssignmentsPageSkeleton />;
  }

  if (status === "not-found") {
    return (
      <div className={styles.page}>
        <div className={`card ${styles.stateCard}`}>
          <span className={styles.stateIcon}>
            <SearchX size={22} aria-hidden="true" />
          </span>
          <strong className={styles.stateTitle}>This subject isn&apos;t available</strong>
          <p className={styles.stateMessage}>
            It may have been removed, or it doesn&apos;t belong to your account.
          </p>
          <div className={styles.stateActions}>
            <Link href="/subjects" className="btn btn-primary">
              Back to subjects
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (status === "error" || !subject) {
    return <AssignmentsPageError onRetry={handleRetry} />;
  }

  return (
    <div className={styles.page}>
      <AssignmentsPageHeader subjectId={subjectId} subjectName={subject.name} onCreate={openCreateDialog} />

      <AssignmentsOverview assignments={assignments} />

      {assignments.length > 0 && (
        <AssignmentFilters
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          topics={topics}
          topicFilter={topicFilter}
          onTopicFilterChange={setTopicFilter}
        />
      )}

      {filtersActive && (
        <p className={styles.resultHint}>
          {visibleAssignments.length} {visibleAssignments.length === 1 ? "assignment" : "assignments"}{" "}
          match the current filters.
        </p>
      )}

      {statusChangeError && (
        <p className="form-error" role="alert">
          {statusChangeError}
        </p>
      )}

      <AssignmentsList
        assignments={visibleAssignments}
        hasAnyAssignments={assignments.length > 0}
        filtersActive={filtersActive}
        topics={topics}
        onCreate={openCreateDialog}
        onEdit={openEditDialog}
        onDelete={setDeleteTarget}
        onStatusChange={handleStatusChange}
        onClearFilters={clearFilters}
      />

      <AssignmentFormDialog
        key={`${formTarget?.id ?? "new"}-${formSeq}`}
        isOpen={formOpen}
        onClose={() => setFormOpen(false)}
        subjectId={subjectId}
        topics={topics}
        mode={formTarget ? "edit" : "create"}
        assignment={formTarget}
        onSaved={handleSaved}
      />

      <DeleteAssignmentDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        subjectId={subjectId}
        assignment={deleteTarget}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
