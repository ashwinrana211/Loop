"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { ApiError } from "@/lib/api-client";
import { listSubjects, fetchTopics, type Subject, type Topic } from "@/lib/subject-api";
import { fetchAssignments, updateAssignment, type Assignment } from "@/lib/assignment-api";
import type { ProgressStatus } from "@/lib/dashboard-api";
import { GlobalAssignmentsPageHeader } from "@/components/assignments/GlobalAssignmentsPageHeader";
import {
  GlobalAssignmentFilters,
  type StatusFilterValue,
  type SubjectFilterValue,
} from "@/components/assignments/GlobalAssignmentFilters";
import { AssignmentsOverview } from "@/components/assignments/AssignmentsOverview";
import { GlobalAssignmentsList, type GlobalAssignment } from "@/components/assignments/GlobalAssignmentsList";
import { SubjectPickerDialog } from "@/components/assignments/SubjectPickerDialog";
import { AssignmentFormDialog } from "@/components/assignments/AssignmentFormDialog";
import { DeleteAssignmentDialog } from "@/components/assignments/DeleteAssignmentDialog";
import { AssignmentsPageSkeleton } from "@/components/assignments/AssignmentsPageSkeleton";
import { AssignmentsPageError } from "@/components/assignments/AssignmentsPageError";
import styles from "@/components/assignments/assignments.module.css";

type Status = "loading" | "error" | "success";

export default function GlobalAssignmentsPage() {
  const [status, setStatus] = useState<Status>("loading");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topicsBySubject, setTopicsBySubject] = useState<Map<number, Topic[]>>(new Map());
  const [assignments, setAssignments] = useState<GlobalAssignment[]>([]);

  const [statusFilter, setStatusFilter] = useState<StatusFilterValue>("all");
  const [subjectFilter, setSubjectFilter] = useState<SubjectFilterValue>("all");

  const [pickerOpen, setPickerOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [formSeq, setFormSeq] = useState(0);
  const [formSubjectId, setFormSubjectId] = useState<number | null>(null);
  const [formTarget, setFormTarget] = useState<GlobalAssignment | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<GlobalAssignment | null>(null);
  const [statusChangeError, setStatusChangeError] = useState<string | null>(null);

  const load = useCallback(() => {
    return listSubjects()
      .then((subjectList) =>
        Promise.all(
          subjectList.map((subject) =>
            Promise.all([fetchTopics(subject.id), fetchAssignments(subject.id)]).then(
              ([topics, subjectAssignments]) => ({ subject, topics, subjectAssignments })
            )
          )
        ).then((results) => ({ subjectList, results }))
      )
      .then(({ subjectList, results }) => {
        const topicsMap = new Map<number, Topic[]>();
        const allAssignments: GlobalAssignment[] = [];
        for (const { subject, topics, subjectAssignments } of results) {
          topicsMap.set(subject.id, topics);
          for (const assignment of subjectAssignments) {
            allAssignments.push({ ...assignment, subjectName: subject.name });
          }
        }
        setSubjects(subjectList);
        setTopicsBySubject(topicsMap);
        setAssignments(allAssignments);
        setStatus("success");
      })
      .catch(() => {
        setStatus("error");
      });
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  function handleRetry() {
    setStatus("loading");
    load();
  }

  function clearFilters() {
    setStatusFilter("all");
    setSubjectFilter("all");
  }

  function openCreateFlow() {
    if (subjects.length === 0) return;
    if (subjects.length === 1) {
      setFormTarget(null);
      setFormSubjectId(subjects[0].id);
      setFormSeq((n) => n + 1);
      setFormOpen(true);
      return;
    }
    setPickerOpen(true);
  }

  function handleSubjectPicked(subjectId: number) {
    setPickerOpen(false);
    setFormTarget(null);
    setFormSubjectId(subjectId);
    setFormSeq((n) => n + 1);
    setFormOpen(true);
  }

  function openEditDialog(assignment: GlobalAssignment) {
    setFormTarget(assignment);
    setFormSubjectId(assignment.subject_id);
    setFormSeq((n) => n + 1);
    setFormOpen(true);
  }

  function handleSaved(saved: Assignment) {
    const subject = subjects.find((s) => s.id === saved.subject_id);
    const globalSaved: GlobalAssignment = { ...saved, subjectName: subject?.name ?? "" };
    setAssignments((prev) => {
      const exists = prev.some((a) => a.id === globalSaved.id && a.subject_id === globalSaved.subject_id);
      return exists
        ? prev.map((a) =>
            a.id === globalSaved.id && a.subject_id === globalSaved.subject_id ? globalSaved : a
          )
        : [globalSaved, ...prev];
    });
  }

  function handleDeleted(assignmentId: number) {
    setAssignments((prev) =>
      prev.filter((a) => !(a.id === assignmentId && a.subject_id === deleteTarget?.subject_id))
    );
  }

  function handleStatusChange(assignment: GlobalAssignment, newStatus: ProgressStatus) {
    const previous = assignment.status;
    setStatusChangeError(null);
    setAssignments((prev) =>
      prev.map((a) =>
        a.id === assignment.id && a.subject_id === assignment.subject_id ? { ...a, status: newStatus } : a
      )
    );

    updateAssignment(assignment.subject_id, assignment.id, { status: newStatus })
      .then((updated) => {
        setAssignments((prev) =>
          prev.map((a) =>
            a.id === updated.id && a.subject_id === updated.subject_id
              ? { ...updated, subjectName: a.subjectName }
              : a
          )
        );
      })
      .catch((error) => {
        setAssignments((prev) =>
          prev.map((a) =>
            a.id === assignment.id && a.subject_id === assignment.subject_id
              ? { ...a, status: previous }
              : a
          )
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
    if (subjectFilter !== "all") {
      result = result.filter((a) => a.subject_id === subjectFilter);
    }
    return result;
  }, [assignments, statusFilter, subjectFilter]);

  const filtersActive = statusFilter !== "all" || subjectFilter !== "all";

  if (status === "loading") {
    return <AssignmentsPageSkeleton />;
  }

  if (status === "error") {
    return <AssignmentsPageError onRetry={handleRetry} />;
  }

  const formTopics = formSubjectId !== null ? topicsBySubject.get(formSubjectId) ?? [] : [];

  return (
    <div className={styles.page}>
      <GlobalAssignmentsPageHeader
        count={assignments.length}
        canCreate={subjects.length > 0}
        onCreate={openCreateFlow}
      />

      <AssignmentsOverview assignments={assignments} />

      {assignments.length > 0 && (
        <GlobalAssignmentFilters
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          subjects={subjects}
          subjectFilter={subjectFilter}
          onSubjectFilterChange={setSubjectFilter}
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

      <GlobalAssignmentsList
        assignments={visibleAssignments}
        hasAnyAssignments={assignments.length > 0}
        filtersActive={filtersActive}
        topicsBySubject={topicsBySubject}
        onCreate={openCreateFlow}
        onEdit={openEditDialog}
        onDelete={setDeleteTarget}
        onStatusChange={handleStatusChange}
        onClearFilters={clearFilters}
      />

      <SubjectPickerDialog
        isOpen={pickerOpen}
        onClose={() => setPickerOpen(false)}
        subjects={subjects}
        onContinue={handleSubjectPicked}
      />

      {formSubjectId !== null && (
        <AssignmentFormDialog
          key={`${formSubjectId}-${formTarget?.id ?? "new"}-${formSeq}`}
          isOpen={formOpen}
          onClose={() => setFormOpen(false)}
          subjectId={formSubjectId}
          topics={formTopics}
          mode={formTarget ? "edit" : "create"}
          assignment={formTarget}
          onSaved={handleSaved}
        />
      )}

      <DeleteAssignmentDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        subjectId={deleteTarget?.subject_id ?? 0}
        assignment={deleteTarget}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
