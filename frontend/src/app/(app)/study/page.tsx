"use client";

import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { CheckCircle2, NotebookPen } from "lucide-react";

import { ApiError } from "@/lib/api-client";
import {
  listSubjects,
  fetchTopics,
  fetchSubjectProgress,
  fetchTopicProgress,
  type Subject,
  type Topic,
  type SubjectProgress,
  type TopicProgress,
} from "@/lib/subject-api";
import { fetchDashboard, type DashboardWeakTopic } from "@/lib/dashboard-api";
import {
  createStudySession,
  fetchStudySession,
  fetchStudySessions,
  updateStudySession,
  type StudySession,
} from "@/lib/study-session-api";
import {
  getActiveSessionPointer,
  setActiveSessionPointer,
  clearActiveSessionPointer,
  type ActiveSessionPointer,
} from "@/lib/active-session";
import { StudyHighlights } from "@/components/study/StudyHighlights";
import { StudySetup } from "@/components/study/StudySetup";
import { ActiveStudySession } from "@/components/study/ActiveStudySession";
import { StudyCompletion } from "@/components/study/StudyCompletion";
import { RecentSessionsList, type RecentSession } from "@/components/study/RecentSessionsList";
import { StudyPageSkeleton } from "@/components/study/StudyPageSkeleton";
import { StudyPageError } from "@/components/study/StudyPageError";
import styles from "@/components/study/study.module.css";

type Phase = "loading" | "error" | "setup" | "active" | "completing" | "success";

const RECENT_SESSIONS_LIMIT = 5;

interface CompletedSessionSummary {
  subjectId: number;
  subjectName: string;
  topicId: number | null;
  topicName: string | null;
  durationMinutes: number | null;
  completedAt: string;
}

/**
 * Study sessions are subject-scoped with no cross-subject list endpoint, so
 * "recent sessions" is assembled from each subject's own sessions (reusing
 * the existing per-subject list endpoint) rather than inventing a new one.
 */
function loadRecentSessions(subjectList: Subject[]): Promise<RecentSession[]> {
  return Promise.all(
    subjectList.map((subject) =>
      Promise.all([fetchTopics(subject.id), fetchStudySessions(subject.id)])
        .then(([subjectTopics, sessions]) => {
          const topicsById = new Map(subjectTopics.map((t) => [t.id, t.name]));
          return sessions
            .filter((session) => session.ended_at !== null)
            .map((session) => ({
              id: `${session.subject_id}-${session.id}`,
              subjectId: subject.id,
              subjectName: subject.name,
              topicName: session.topic_id !== null ? topicsById.get(session.topic_id) ?? null : null,
              durationMinutes: session.duration_minutes,
              understandingRating: session.understanding_rating,
              startedAt: session.started_at,
            }));
        })
        .catch(() => [])
    )
  ).then((perSubject) => {
    const merged = perSubject.flat();
    merged.sort((a, b) => new Date(b.startedAt).getTime() - new Date(a.startedAt).getTime());
    return merged.slice(0, RECENT_SESSIONS_LIMIT);
  });
}

export default function StudyPage() {
  const searchParams = useSearchParams();
  const requestedSubjectId = Number(searchParams.get("subjectId"));
  const requestedTopicIdParam = searchParams.get("topicId");
  const requestedTopicId = requestedTopicIdParam !== null ? Number(requestedTopicIdParam) : null;

  const [phase, setPhase] = useState<Phase>("loading");
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [recentSessions, setRecentSessions] = useState<RecentSession[]>([]);

  const [streakDays, setStreakDays] = useState(0);
  const [weakTopics, setWeakTopics] = useState<DashboardWeakTopic[]>([]);

  const [selectedSubjectId, setSelectedSubjectId] = useState<number | null>(null);
  const [selectedTopicId, setSelectedTopicId] = useState<number | null>(null);
  const [subjectProgress, setSubjectProgress] = useState<SubjectProgress | null>(null);
  const [topicProgress, setTopicProgress] = useState<TopicProgress | null>(null);
  const [goalMinutes, setGoalMinutes] = useState<number | null>(null);
  const [isStarting, setIsStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);

  const [activeSession, setActiveSession] = useState<ActiveSessionPointer | null>(null);
  const [isFinishing, setIsFinishing] = useState(false);
  const [finishError, setFinishError] = useState<string | null>(null);

  const [completedSession, setCompletedSession] = useState<StudySession | null>(null);
  const [completedSummary, setCompletedSummary] = useState<CompletedSessionSummary | null>(null);
  const [isSavingReflection, setIsSavingReflection] = useState(false);
  const [reflectionError, setReflectionError] = useState<string | null>(null);

  const load = useCallback(() => {
    return Promise.resolve()
      .then(() => Promise.all([listSubjects(), fetchDashboard()]))
      .then(([subjectList, dashboard]) =>
        loadRecentSessions(subjectList).then((sessions) => ({ subjectList, dashboard, sessions }))
      )
      .then(({ subjectList, dashboard, sessions }) => {
        setSubjects(subjectList);
        setRecentSessions(sessions);
        setStreakDays(dashboard.overview.current_streak_days);
        setWeakTopics(dashboard.weak_topics);

        const requestedSubject = subjectList.find((s) => s.id === requestedSubjectId);
        const defaultSubject = requestedSubject ?? subjectList[0];
        if (defaultSubject) {
          setSelectedSubjectId(defaultSubject.id);
          fetchTopics(defaultSubject.id)
            .then((topicList) => {
              setTopics(topicList);
              if (
                requestedSubject &&
                requestedTopicId !== null &&
                topicList.some((t) => t.id === requestedTopicId)
              ) {
                setSelectedTopicId(requestedTopicId);
                fetchTopicProgress(defaultSubject.id, requestedTopicId)
                  .then(setTopicProgress)
                  .catch(() => setTopicProgress(null));
              }
            })
            .catch(() => setTopics([]));
          fetchSubjectProgress(defaultSubject.id)
            .then(setSubjectProgress)
            .catch(() => setSubjectProgress(null));
        }

        const pointer = getActiveSessionPointer();
        if (!pointer) {
          setPhase("setup");
          return;
        }

        return fetchStudySession(pointer.subjectId, pointer.sessionId)
          .then((session) => {
            if (session.ended_at === null) {
              setActiveSession(pointer);
              setPhase("active");
            } else {
              clearActiveSessionPointer();
              setPhase("setup");
            }
          })
          .catch(() => {
            clearActiveSessionPointer();
            setPhase("setup");
          });
      })
      .catch(() => {
        setPhase("error");
      });
  }, [requestedSubjectId, requestedTopicId]);

  useEffect(() => {
    load();
  }, [load]);

  function handleRetry() {
    setPhase("loading");
    load();
  }

  function handleSubjectChange(subjectId: number) {
    setSelectedSubjectId(subjectId);
    setSelectedTopicId(null);
    setTopics([]);
    setSubjectProgress(null);
    setTopicProgress(null);
    fetchTopics(subjectId)
      .then(setTopics)
      .catch(() => setTopics([]));
    fetchSubjectProgress(subjectId)
      .then(setSubjectProgress)
      .catch(() => setSubjectProgress(null));
  }

  function handleTopicChange(topicId: number | null) {
    setSelectedTopicId(topicId);
    setTopicProgress(null);
    if (selectedSubjectId === null || topicId === null) return;
    fetchTopicProgress(selectedSubjectId, topicId)
      .then(setTopicProgress)
      .catch(() => setTopicProgress(null));
  }

  function beginSession(
    subjectId: number,
    topicId: number | null,
    subjectName: string,
    topicName: string | null,
    goal: number | null
  ) {
    setIsStarting(true);
    setStartError(null);

    const startedAt = new Date().toISOString();
    createStudySession(subjectId, {
      topic_id: topicId,
      activity_type: "study",
      started_at: startedAt,
    })
      .then((session) => {
        const pointer: ActiveSessionPointer = {
          sessionId: session.id,
          subjectId,
          subjectName,
          topicId,
          topicName,
          startedAt: session.started_at,
          goalMinutes: goal,
        };
        setActiveSessionPointer(pointer);
        setActiveSession(pointer);
        setIsStarting(false);
        setPhase("active");
      })
      .catch((error) => {
        setStartError(
          error instanceof ApiError ? error.message : "Couldn't start the session. Please try again."
        );
        setIsStarting(false);
      });
  }

  function handleStart(subjectId: number, topicId: number | null, goal: number | null) {
    const subject = subjects.find((s) => s.id === subjectId);
    const topic = topicId !== null ? topics.find((t) => t.id === topicId) : undefined;
    beginSession(subjectId, topicId, subject?.name ?? "", topic?.name ?? null, goal);
  }

  function handleStudyWeakTopic(weakTopic: DashboardWeakTopic) {
    beginSession(
      weakTopic.subject_id,
      weakTopic.topic_id,
      weakTopic.subject_name,
      weakTopic.topic_name,
      null
    );
  }

  function handleFinish() {
    if (!activeSession) return;
    setIsFinishing(true);
    setFinishError(null);

    const endedAt = new Date().toISOString();
    updateStudySession(activeSession.subjectId, activeSession.sessionId, { ended_at: endedAt })
      .then((session) => {
        clearActiveSessionPointer();
        setCompletedSession(session);
        setCompletedSummary({
          subjectId: activeSession.subjectId,
          subjectName: activeSession.subjectName,
          topicId: activeSession.topicId,
          topicName: activeSession.topicName,
          durationMinutes: session.duration_minutes,
          completedAt: session.ended_at ?? endedAt,
        });
        setActiveSession(null);
        setIsFinishing(false);
        setPhase("completing");
      })
      .catch((error) => {
        setFinishError(
          error instanceof ApiError ? error.message : "Couldn't finish the session. Please try again."
        );
        setIsFinishing(false);
      });
  }

  function handleSaveReflection(data: {
    understandingRating: number | null;
    difficultyRating: number | null;
    notes: string;
  }) {
    if (!completedSession) return;
    setIsSavingReflection(true);
    setReflectionError(null);

    updateStudySession(completedSession.subject_id, completedSession.id, {
      understanding_rating: data.understandingRating,
      difficulty_rating: data.difficultyRating,
      notes: data.notes.trim() || null,
    })
      .then(() => {
        setIsSavingReflection(false);
        setPhase("success");
        return Promise.all([listSubjects(), fetchDashboard()]).then(([subjectList, dashboard]) =>
          loadRecentSessions(subjectList).then((sessions) => {
            setSubjects(subjectList);
            setRecentSessions(sessions);
            setStreakDays(dashboard.overview.current_streak_days);
            setWeakTopics(dashboard.weak_topics);

            // Refresh the setup card's stats for whatever is still selected,
            // so re-selecting the same subject/topic isn't required to see
            // the session that was just saved reflected in its totals.
            if (selectedSubjectId !== null) {
              fetchSubjectProgress(selectedSubjectId)
                .then(setSubjectProgress)
                .catch(() => {});
            }
            if (selectedSubjectId !== null && selectedTopicId !== null) {
              fetchTopicProgress(selectedSubjectId, selectedTopicId)
                .then(setTopicProgress)
                .catch(() => {});
            }
          })
        );
      })
      .catch((error) => {
        setReflectionError(
          error instanceof ApiError ? error.message : "Couldn't save your reflection. Please try again."
        );
        setIsSavingReflection(false);
      });
  }

  function handleStudyAgain() {
    setCompletedSession(null);
    setCompletedSummary(null);
    setGoalMinutes(null);
    setPhase("setup");
  }

  if (phase === "loading") {
    return <StudyPageSkeleton />;
  }

  if (phase === "error") {
    return <StudyPageError onRetry={handleRetry} />;
  }

  if (phase === "active" && activeSession) {
    return (
      <div className={styles.page}>
        <ActiveStudySession
          subjectName={activeSession.subjectName}
          topicName={activeSession.topicName}
          startedAt={activeSession.startedAt}
          goalMinutes={activeSession.goalMinutes}
          isFinishing={isFinishing}
          finishError={finishError}
          onFinish={handleFinish}
        />
      </div>
    );
  }

  if (phase === "completing" && completedSummary) {
    return (
      <div className={styles.page}>
        <StudyCompletion
          subjectName={completedSummary.subjectName}
          topicName={completedSummary.topicName}
          durationMinutes={completedSummary.durationMinutes}
          completedAt={completedSummary.completedAt}
          isSaving={isSavingReflection}
          saveError={reflectionError}
          onSave={handleSaveReflection}
        />
      </div>
    );
  }

  if (phase === "success" && completedSummary) {
    const noteHref = `/subjects/${completedSummary.subjectId}/notes/new${
      completedSummary.topicId !== null ? `?topicId=${completedSummary.topicId}` : ""
    }`;

    return (
      <div className={styles.page}>
        <div className={`card ${styles.successCard}`}>
          <span className={styles.successIcon}>
            <CheckCircle2 size={26} aria-hidden="true" />
          </span>
          <strong className={styles.stateTitle}>Nice work!</strong>
          <p className={styles.stateMessage}>
            Your{" "}
            {completedSummary.durationMinutes !== null
              ? `${completedSummary.durationMinutes} minute `
              : ""}
            session on {completedSummary.topicName ?? completedSummary.subjectName} is saved.
          </p>
          <div className={styles.stateActions}>
            <Link href={noteHref} className="btn btn-secondary">
              <NotebookPen size={15} aria-hidden="true" />
              Add a note about this
            </Link>
            <button type="button" className="btn btn-primary" onClick={handleStudyAgain}>
              Study again
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.page}>
      <StudyHighlights
        streakDays={streakDays}
        weakTopics={weakTopics}
        isStarting={isStarting}
        onStudyTopic={(subjectId, topicId) => {
          const weakTopic = weakTopics.find((t) => t.subject_id === subjectId && t.topic_id === topicId);
          if (weakTopic) handleStudyWeakTopic(weakTopic);
        }}
      />

      <StudySetup
        subjects={subjects}
        topics={topics}
        selectedSubjectId={selectedSubjectId}
        onSubjectChange={handleSubjectChange}
        selectedTopicId={selectedTopicId}
        onTopicChange={handleTopicChange}
        subjectProgress={subjectProgress}
        topicProgress={topicProgress}
        goalMinutes={goalMinutes}
        onGoalChange={setGoalMinutes}
        isStarting={isStarting}
        startError={startError}
        onStart={handleStart}
      />

      <RecentSessionsList items={recentSessions} />
    </div>
  );
}
