"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";

import { fetchDashboard, type DashboardResponse } from "@/lib/dashboard-api";
import { DashboardHeader } from "@/components/dashboard/DashboardHeader";
import { QuickActions } from "@/components/dashboard/QuickActions";
import { ContinueLearningCard } from "@/components/dashboard/ContinueLearningCard";
import { WeakTopicsSection } from "@/components/dashboard/WeakTopicsSection";
import { UpcomingAssignmentsSection } from "@/components/dashboard/UpcomingAssignmentsSection";
import { RecentActivitySection } from "@/components/dashboard/RecentActivitySection";
import { SubjectGrid } from "@/components/dashboard/SubjectGrid";
import { DashboardSkeleton } from "@/components/dashboard/DashboardSkeleton";
import { DashboardError } from "@/components/dashboard/DashboardError";
import styles from "@/components/dashboard/dashboard.module.css";

type Status = "loading" | "error" | "success";

export default function DashboardPage() {
  const [status, setStatus] = useState<Status>("loading");
  const [data, setData] = useState<DashboardResponse | null>(null);

  const load = useCallback(() => {
    return fetchDashboard()
      .then((result) => {
        setData(result);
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

  if (status === "loading") {
    return <DashboardSkeleton />;
  }

  if (status === "error" || !data) {
    return <DashboardError onRetry={handleRetry} />;
  }

  return (
    <div className={styles.page}>
      <DashboardHeader overview={data.overview} continueLearning={data.continue_learning} />

      <ContinueLearningCard data={data.continue_learning} learningStart={data.learning_start} subjects={data.subjects} />

      <QuickActions />

      {(data.overview.total_study_sessions > 0 || data.upcoming_assignments.length > 0) && <div className={styles.mainGrid}>
        <div className={styles.stackColumn}>
          <WeakTopicsSection items={data.weak_topics} />
          <UpcomingAssignmentsSection items={data.upcoming_assignments} />
        </div>

        <RecentActivitySection items={data.recent_activity} />
      </div>}

      {data.subjects.length > 0 && <SubjectGrid subjects={data.subjects} />}
      {data.subjects.length > 0 && <Link href="/get-started" className={styles.sectionLink}>Start a new learning goal</Link>}
    </div>
  );
}
