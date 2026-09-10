"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { SearchX } from "lucide-react";

import { ApiError } from "@/lib/api-client";
import { fetchSubject, fetchTopics, type Subject, type Topic } from "@/lib/subject-api";
import {
  buildTopicTree,
  countDescendants,
  countMatchingTopics,
  filterTopicTree,
  findNodeById,
} from "@/lib/topic-tree";
import { TopicsPageHeader } from "@/components/topics/TopicsPageHeader";
import { TopicsOverviewBar } from "@/components/topics/TopicsOverviewBar";
import { TopicSearchBar } from "@/components/topics/TopicSearchBar";
import { TopicHierarchy } from "@/components/topics/TopicHierarchy";
import { TopicFormDialog, type TopicFormMode } from "@/components/topics/TopicFormDialog";
import { DeleteTopicDialog } from "@/components/topics/DeleteTopicDialog";
import { TopicsPageSkeleton } from "@/components/topics/TopicsPageSkeleton";
import { TopicsPageError } from "@/components/topics/TopicsPageError";
import styles from "@/components/topics/topics.module.css";

type Status = "loading" | "not-found" | "error" | "success";

interface FormDialogState {
  mode: TopicFormMode;
  parentTopic?: Topic | null;
  editingTopic?: Topic | null;
}

export default function TopicsPage() {
  const params = useParams<{ subjectId: string }>();
  const subjectId = Number(params.subjectId);

  const [status, setStatus] = useState<Status>("loading");
  const [subject, setSubject] = useState<Subject | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [expandedIds, setExpandedIds] = useState<Set<number>>(new Set());
  const [query, setQuery] = useState("");

  const [formDialog, setFormDialog] = useState<FormDialogState | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Topic | null>(null);
  // Bumped on every "open" action so TopicFormDialog remounts with a clean
  // slate each time, rather than reusing state left over from a prior open.
  const [dialogSeq, setDialogSeq] = useState(0);

  function openFormDialog(next: FormDialogState) {
    setFormDialog(next);
    setDialogSeq((seq) => seq + 1);
  }

  const load = useCallback(() => {
    return Promise.resolve()
      .then(() => {
        if (!Number.isFinite(subjectId)) {
          throw new ApiError("Subject not found", 404, null);
        }
        return Promise.all([fetchSubject(subjectId), fetchTopics(subjectId)]);
      })
      .then(([subjectData, topicList]) => {
        setSubject(subjectData);
        setTopics(topicList);
        setExpandedIds(new Set(topicList.filter((t) => t.parent_topic_id === null).map((t) => t.id)));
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

  const reloadTopics = useCallback(() => {
    return fetchTopics(subjectId).then(setTopics);
  }, [subjectId]);

  function handleToggleExpand(id: number) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function handleSaved(topic: Topic, meta: { isNew: boolean }) {
    reloadTopics().then(() => {
      if (meta.isNew && topic.parent_topic_id !== null) {
        setExpandedIds((prev) => new Set(prev).add(topic.parent_topic_id as number));
      }
    });
  }

  function handleDeleted() {
    reloadTopics();
  }

  const tree = useMemo(() => buildTopicTree(topics), [topics]);
  const visibleTree = useMemo(() => filterTopicTree(tree, query), [tree, query]);
  const matchCount = useMemo(() => countMatchingTopics(visibleTree, query), [visibleTree, query]);
  const searchActive = query.trim().length > 0;

  const deleteDescendantCount = useMemo(() => {
    if (!deleteTarget) return 0;
    const node = findNodeById(tree, deleteTarget.id);
    return node ? countDescendants(node) : 0;
  }, [deleteTarget, tree]);

  if (status === "loading") {
    return <TopicsPageSkeleton />;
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
    return <TopicsPageError onRetry={handleRetry} />;
  }

  return (
    <div className={styles.page}>
      <TopicsPageHeader
        subjectId={subjectId}
        subjectName={subject.name}
        onAddTopic={() => openFormDialog({ mode: "create-root" })}
      />

      <TopicsOverviewBar topics={topics} />

      {topics.length > 0 && (
        <TopicSearchBar
          query={query}
          onQueryChange={setQuery}
          resultCount={searchActive ? matchCount : undefined}
        />
      )}

      <TopicHierarchy
        tree={visibleTree}
        hasAnyTopics={topics.length > 0}
        searchActive={searchActive}
        expandedIds={expandedIds}
        onToggleExpand={handleToggleExpand}
        onAddSubtopic={(topic) => openFormDialog({ mode: "create-child", parentTopic: topic })}
        onEdit={(topic) => openFormDialog({ mode: "edit", editingTopic: topic })}
        onDelete={(topic) => setDeleteTarget(topic)}
        onAddRootTopic={() => openFormDialog({ mode: "create-root" })}
        onClearSearch={() => setQuery("")}
      />

      <TopicFormDialog
        key={dialogSeq}
        isOpen={formDialog !== null}
        onClose={() => setFormDialog(null)}
        subjectId={subjectId}
        topics={topics}
        mode={formDialog?.mode ?? "create-root"}
        parentTopic={formDialog?.parentTopic}
        editingTopic={formDialog?.editingTopic}
        onSaved={handleSaved}
      />

      <DeleteTopicDialog
        isOpen={deleteTarget !== null}
        onClose={() => setDeleteTarget(null)}
        subjectId={subjectId}
        topic={deleteTarget}
        descendantCount={deleteDescendantCount}
        onDeleted={handleDeleted}
      />
    </div>
  );
}
