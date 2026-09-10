"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { fetchDashboard, type SubjectSummary } from "@/lib/dashboard-api";
import { listSubjects, type Subject } from "@/lib/subject-api";
import {
  filterSubjects,
  mergeSubjectsWithProgress,
  sortSubjects,
  type SubjectSortOption,
} from "@/lib/subject-library";
import { SubjectsPageHeader } from "@/components/subjects/SubjectsPageHeader";
import { SubjectsSummaryBar } from "@/components/subjects/SubjectsSummaryBar";
import { SubjectSearchSort } from "@/components/subjects/SubjectSearchSort";
import { SubjectLibraryGrid } from "@/components/subjects/SubjectLibraryGrid";
import { CreateSubjectDialog } from "@/components/subjects/CreateSubjectDialog";
import { SubjectsPageSkeleton } from "@/components/subjects/SubjectsPageSkeleton";
import { SubjectsPageError } from "@/components/subjects/SubjectsPageError";
import styles from "@/components/subjects/SubjectsLibrary.module.css";

type Status = "loading" | "error" | "success";

export default function SubjectsPage() {
  const [status, setStatus] = useState<Status>("loading");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [activeSubjects, setActiveSubjects] = useState(0);
  const [totalStudyMinutes, setTotalStudyMinutes] = useState(0);
  const [summaries, setSummaries] = useState<SubjectSummary[]>([]);

  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<SubjectSortOption>("recently_studied");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const load = useCallback(() => {
    return Promise.all([listSubjects(), fetchDashboard()])
      .then(([subjectList, dashboard]) => {
        setSubjects(subjectList);
        setSummaries(dashboard.subjects);
        setActiveSubjects(dashboard.overview.active_subjects);
        setTotalStudyMinutes(dashboard.overview.total_completed_study_minutes);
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

  function handleCreated(subject: Subject) {
    setSubjects((prev) => [subject, ...prev]);
  }

  const merged = useMemo(() => mergeSubjectsWithProgress(subjects, summaries), [subjects, summaries]);
  const visibleSubjects = useMemo(
    () => sortSubjects(filterSubjects(merged, query), sort),
    [merged, query, sort]
  );

  if (status === "loading") {
    return <SubjectsPageSkeleton />;
  }

  if (status === "error") {
    return <SubjectsPageError onRetry={handleRetry} />;
  }

  return (
    <div className={styles.page}>
      <SubjectsPageHeader onNewSubject={() => setIsCreateOpen(true)} />

      <SubjectsSummaryBar
        subjects={merged}
        activeSubjects={activeSubjects}
        totalStudyMinutes={totalStudyMinutes}
      />

      {merged.length > 0 && (
        <SubjectSearchSort query={query} onQueryChange={setQuery} sort={sort} onSortChange={setSort} />
      )}

      <SubjectLibraryGrid
        subjects={visibleSubjects}
        hasAnySubjects={merged.length > 0}
        searchActive={query.trim().length > 0}
        onClearSearch={() => setQuery("")}
        onCreateFirst={() => setIsCreateOpen(true)}
      />

      <CreateSubjectDialog
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        onCreated={handleCreated}
      />
    </div>
  );
}
