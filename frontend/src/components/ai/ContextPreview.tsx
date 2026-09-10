"use client";

import { useEffect, useState } from "react";
import { fetchConversationContext, type ConversationContextPreview } from "@/lib/ai-api";
import styles from "./assistant.module.css";

const LABELS = { teaching_style: "Teaching style", teacher_preferences: "Teacher preferences", assignment_guidelines: "Assignment guidelines", additional_context: "Additional context" };

export function ContextPreview({ conversationId }: { conversationId: number }) {
  const [data, setData] = useState<ConversationContextPreview | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetchConversationContext(conversationId, controller.signal).then((result) => {
      if (!controller.signal.aborted) { setData(result); setFailed(false); }
    }).catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [conversationId, attempt]);

  return (
    <details className={styles.contextPreview}>
      <summary>{data?.scope === "general" ? "Context for this chat" : "What Edith knows"}{data?.subject ? ` · ${data.topic?.name ?? data.subject.name}` : ""}</summary>
      <div className={styles.contextBody}>
        <p>{data?.scope === "general"
          ? "Edith can use up to 15 recent messages from this conversation and a limited overview of your subjects. A new chat starts with new conversation history."
          : "Edith uses current information from Loop and up to 15 recent messages in this conversation. This preview reflects what is available now."}</p>
        {!data && !failed && <p role="status">Loading learning context…</p>}
        {failed && <p role="alert">Couldn&apos;t load the context. <button type="button" className="btn btn-secondary" onClick={() => { setFailed(false); setAttempt((value) => value + 1); }}>Try again</button></p>}
        {data && <>
          <dl>
            <dt>Current focus</dt><dd>{data.subject ? `${data.subject.name}${data.topic ? ` → ${data.topic.name}` : ""}` : "General conversation"}</dd>
            {data.subject?.description && <><dt>Subject background</dt><dd>{data.subject.description}</dd></>}
            {data.topic && <><dt>Topic progress</dt><dd>{data.topic.status.replaceAll("_", " ")}{data.topic_progress ? ` · ${data.topic_progress.direct_study_session_count} study sessions · ${data.topic_progress.direct_study_minutes} minutes` : ""}</dd></>}
            {data.subject_progress && <><dt>Subject progress</dt><dd>{data.subject_progress.completion_percentage}% complete · {data.subject_progress.total_study_sessions} study sessions</dd></>}
            <dt>Teaching preferences</dt><dd>{data.subject_context && Object.values(data.subject_context).some(Boolean)
              ? Object.entries(data.subject_context).filter(([, value]) => value).map(([field, value]) => <p key={field}><strong>{LABELS[field as keyof typeof LABELS]}:</strong> {value}</p>)
              : "No saved teaching preferences in this conversation."}</dd>
            {data.scope === "general" ? <>
              <dt>Conversation history</dt><dd>Recent messages from this conversation only. Other conversations are not available.</dd>
              <dt>Subjects for orientation</dt><dd>{data.user_subjects.length ? data.user_subjects.map((subject) => <p key={subject.name}>{subject.name} · {subject.completion_percentage}% complete{subject.topics.length ? ` · ${subject.topics.map((topic) => topic.name).join(", ")}` : ""}</p>) : "No subjects yet."}</dd>
              <dt>Saved memory</dt><dd>General-chat messages are not saved as learning preferences for future chats.</dd>
            </> : <>
              <dt>Recent study activity</dt><dd>{data.recent_activity.length ? data.recent_activity.map((activity, index) => <p key={index}>{activity.topic_name ?? "General study"}{activity.duration_minutes !== null ? ` · ${activity.duration_minutes} minutes` : ""}</p>) : "No study sessions recorded in this scope yet."}</dd>
              <dt>Other learning signals</dt><dd>{data.scope === "topic" ? "Related topic names and understanding/difficulty ratings, when available." : "Topic names grouped by progress, study ratings, and topics flagged as challenging."}</dd>
            </>}
          </dl>
          <p>Note contents and assignment details are not included automatically. Paste any details you want to discuss into the chat.</p>
        </>}
      </div>
    </details>
  );
}
