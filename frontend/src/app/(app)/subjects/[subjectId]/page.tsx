"use client";

import { useCallback, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";

import { ApiError } from "@/lib/api-client";
import {
  fetchSubject,
  fetchSubjectContext,
  fetchSubjectProgress,
  fetchTopics,
  fetchWeakTopics,
  fetchRecentActivity,
  type Subject,
  type SubjectContext,
  type SubjectProgress,
  type Topic,
  type WeakTopic,
  type RecentActivityItem,
} from "@/lib/subject-api";
import { fetchAssignments, type Assignment } from "@/lib/assignment-api";
import { SubjectHeader } from "@/components/subjects/SubjectHeader";
import { SubjectNavigation, type SubjectTab } from "@/components/subjects/SubjectNavigation";
import { ContinueLearningCard, type ContinueLearningTarget } from "@/components/subjects/ContinueLearningCard";
import { SubjectOverview } from "@/components/subjects/SubjectOverview";
import { NeedsAttentionSection } from "@/components/subjects/NeedsAttentionSection";
import { SubjectUpcomingAssignments } from "@/components/subjects/SubjectUpcomingAssignments";
import { SubjectRecentActivity } from "@/components/subjects/SubjectRecentActivity";
import { SubjectContextCard } from "@/components/subjects/SubjectContextCard";
import { DeleteSubjectDialog } from "@/components/subjects/DeleteSubjectDialog";
import { SubjectWorkspaceSkeleton } from "@/components/subjects/SubjectWorkspaceSkeleton";
import { SubjectWorkspaceError } from "@/components/subjects/SubjectWorkspaceError";
import styles from "@/components/subjects/subjects.module.css";

type Status = "loading" | "not-found" | "error" | "success";

interface WorkspaceData {
  subject: Subject;
  progress: SubjectProgress;
  context: SubjectContext | null;
  topics: Topic[];
  weakTopics: WeakTopic[];
  recentActivity: RecentActivityItem[];
  assignments: Assignment[];
}

/**
 * Simple, explainable priority (no scoring/AI): prefer the topic from the
 * most recent topic-linked study session, then the most recently updated
 * in_progress topic, then any not_started topic. Returns null when every
 * topic is already completed (or there are no topics at all).
 */
function selectContinueLearningTarget(
  topics: Topic[],
  recentActivity: RecentActivityItem[]
): ContinueLearningTarget | null {
  const topicsById = new Map(topics.map((t) => [t.id, t]));

  // Only resume via recent activity if that topic isn't already completed -
  // a completed topic's old session shouldn't make it look like unfinished
  // work; fall through to the in_progress/not_started priorities instead.
  const latestWithTopic = recentActivity.find((item) => {
    if (item.topic_id === null) return false;
    const topic = topicsById.get(item.topic_id);
    return topic !== undefined && topic.status !== "completed";
  });
  if (latestWithTopic?.topic_id != null) {
    const topic = topicsById.get(latestWithTopic.topic_id)!;
    return {
      topicId: topic.id,
      topicName: topic.name,
      lastStudiedAt: latestWithTopic.started_at,
      reason: "recent",
    };
  }

  const inProgress = topics
    .filter((t) => t.status === "in_progress")
    .sort((a, b) => new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime());
  if (inProgress[0]) {
    return { topicId: inProgress[0].id, topicName: inProgress[0].name, lastStudiedAt: null, reason: "in_progress" };
  }

  const notStarted = topics.find((t) => t.status === "not_started");
  if (notStarted) {
    return { topicId: notStarted.id, topicName: notStarted.name, lastStudiedAt: null, reason: "not_started" };
  }

  return null;
}

export default function SubjectWorkspacePage() {
  const params = useParams<{ subjectId: string }>();
  const router = useRouter();
  const subjectId = Number(params.subjectId);

  const [status, setStatus] = useState<Status>("loading");
  const [data, setData] = useState<WorkspaceData | null>(null);
  const [activeTab, setActiveTab] = useState<SubjectTab>("overview");
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const load = useCallback(() => {
    return Promise.resolve()
      .then(() => {
        if (!Number.isFinite(subjectId)) {
          throw new ApiError("Subject not found", 404, null);
        }
        return fetchSubject(subjectId);
      })
      .then((subject) =>
        Promise.all([
          Promise.resolve(subject),
          fetchSubjectProgress(subjectId),
          fetchSubjectContext(subjectId),
          fetchTopics(subjectId),
          fetchWeakTopics(subjectId),
          fetchRecentActivity(subjectId),
          fetchAssignments(subjectId),
        ])
      )
      .then(([subject, progress, context, topics, weakTopics, recentActivity, assignments]) => {
        setData({ subject, progress, context, topics, weakTopics, recentActivity, assignments });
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

  if (status === "loading") {
    return <SubjectWorkspaceSkeleton />;
  }

  if (status === "not-found") {
    return <SubjectWorkspaceError variant="not-found" />;
  }

  if (status === "error" || !data) {
    return <SubjectWorkspaceError variant="error" onRetry={handleRetry} />;
  }

  const continueLearningTarget = selectContinueLearningTarget(data.topics, data.recentActivity);
  const hasTopics = data.topics.length > 0;
  const allTopicsCompleted = hasTopics && data.progress.learning_state === "completed";

  return (
    <div className={styles.page}>
      <SubjectHeader
        subject={data.subject}
        progress={data.progress}
        onDeleteClick={() => setIsDeleteDialogOpen(true)}
      />

      <SubjectNavigation subjectId={subjectId} active={activeTab} onChange={setActiveTab} />

      <ContinueLearningCard
        subjectId={subjectId}
        target={continueLearningTarget}
        hasTopics={hasTopics}
        allTopicsCompleted={allTopicsCompleted}
      />

      <SubjectOverview progress={data.progress} />

      <div className={styles.sectionRow}>
        <NeedsAttentionSection topics={data.weakTopics} />
        <SubjectUpcomingAssignments subjectId={subjectId} assignments={data.assignments} />
      </div>

      <SubjectRecentActivity items={data.recentActivity} />

      <SubjectContextCard
        subjectId={subjectId}
        context={data.context}
        onContextChange={(context) => setData((prev) => (prev ? { ...prev, context } : prev))}
      />

      <DeleteSubjectDialog
        isOpen={isDeleteDialogOpen}
        onClose={() => setIsDeleteDialogOpen(false)}
        subject={data.subject}
        onDeleted={() => router.push("/subjects")}
      />
    </div>
  );
}
