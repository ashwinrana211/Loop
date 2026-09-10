"use client";

import { useMemo } from "react";
import { Flame, Clock, Layers, BookOpen } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { getGreeting, formatMinutes } from "@/lib/format";
import type { DashboardOverview, ContinueLearning } from "@/lib/dashboard-api";
import styles from "./DashboardHeader.module.css";

interface DashboardHeaderProps {
  overview: DashboardOverview;
  continueLearning: ContinueLearning | null;
}

function getSupportingMessage(overview: DashboardOverview, continueLearning: ContinueLearning | null) {
  if (continueLearning) {
    return `Pick up where you left off in ${continueLearning.subject_name}.`;
  }
  if (overview.current_streak_days > 0) {
    return `You're on a ${overview.current_streak_days}-day streak — keep it going.`;
  }
  if (overview.total_subjects > 0) {
    return "Ready to jump back in whenever you are.";
  }
  return "Choose something you're curious about. Edith will help you find a place to start.";
}

export function DashboardHeader({ overview, continueLearning }: DashboardHeaderProps) {
  const { user } = useAuth();
  const greeting = useMemo(() => getGreeting(), []);
  const firstName = user?.full_name?.split(" ")[0];

  return (
    <div className={`card ${styles.header}`}>
      <div className={styles.intro}>
        <h1 className={styles.title}>
          {greeting}
          {firstName ? `, ${firstName}` : ""}
        </h1>
        <p className={styles.subtitle}>{getSupportingMessage(overview, continueLearning)}</p>
      </div>

      {overview.total_study_sessions > 0 && <div className={styles.statRow}>
        <div className={`${styles.stat} ${styles.statStreak}`}>
          <Flame size={16} aria-hidden="true" />
          <span className={styles.statValue}>{overview.current_streak_days}</span>
          <span className={styles.statLabel}>day streak</span>
        </div>

        <span className={styles.divider} aria-hidden="true" />

        <div className={styles.stat}>
          <Clock size={16} aria-hidden="true" />
          <span className={styles.statValue}>{formatMinutes(overview.total_completed_study_minutes)}</span>
          <span className={styles.statLabel}>studied</span>
        </div>

        <span className={styles.divider} aria-hidden="true" />

        <div className={styles.stat}>
          <Layers size={16} aria-hidden="true" />
          <span className={styles.statValue}>{overview.total_study_sessions}</span>
          <span className={styles.statLabel}>sessions</span>
        </div>

        <span className={styles.divider} aria-hidden="true" />

        <div className={styles.stat}>
          <BookOpen size={16} aria-hidden="true" />
          <span className={styles.statValue}>
            {overview.total_subjects > 0 ? `${overview.active_subjects}/${overview.total_subjects}` : "0"}
          </span>
          <span className={styles.statLabel}>{overview.total_subjects > 0 ? "active subjects" : "subjects"}</span>
        </div>
      </div>}
    </div>
  );
}
