import { apiFetch } from "@/lib/api-client";

// Mirrors backend/app/ai/schemas.py. Keep in sync with the actual API.

export type MessageRole = "user" | "assistant";

export interface Conversation {
  id: number;
  subject_id: number | null;
  topic_id: number | null;
  /** Set once, from the first message sent - null until then. */
  title: string | null;
  created_at: string;
  updated_at: string;
}

export type ContextField = "teaching_style" | "teacher_preferences" | "assignment_guidelines" | "additional_context";

export interface ContextSuggestion {
  field: ContextField;
  value: string;
}

export interface SubjectChatSuggestion {
  subject_id: number;
  subject_name: string;
}

export interface Message {
  id: number;
  conversation_id: number;
  role: MessageRole;
  content: string;
  created_at: string;
  /** Only ever present on the direct response to sending a message - never
   * persisted, so it won't reappear if messages are refetched later. */
  suggested_context_update?: ContextSuggestion | null;
  /** Present only on the direct response when a general-chat request clearly
   * matches one owned subject from the context supplied to Edith. */
  suggested_subject_chat?: SubjectChatSuggestion | null;
}

/** Ordered most-recently-updated first (backend's own ordering). */
export function listConversations(): Promise<Conversation[]> {
  return apiFetch<Conversation[]>("/ai/conversations");
}

/**
 * Creates a conversation. Omit `subjectId` for a general conversation.
 * Passing `subjectId` scopes it to that subject, so Edith's context
 * assembly includes that subject's progress/SubjectContext/weak topics.
 * Include topicId to focus on a specific topic within that subject.
 */
export function createConversation(subjectId?: number, topicId?: number): Promise<Conversation> {
  return apiFetch<Conversation>("/ai/conversations", {
    method: "POST",
    body: subjectId !== undefined ? { subject_id: subjectId, topic_id: topicId } : {},
  });
}

export function fetchMessages(conversationId: number): Promise<Message[]> {
  return apiFetch<Message[]>(`/ai/conversations/${conversationId}/messages`);
}

/**
 * Persists the user's message and returns the assistant's reply once
 * generation finishes - the backend does NOT echo the user message back
 * here, so the caller should already have it (optimistically or from a
 * prior fetch) rather than appending this response as the user's turn.
 */
export function sendMessage(conversationId: number, content: string): Promise<Message> {
  return apiFetch<Message>(`/ai/conversations/${conversationId}/messages`, {
    method: "POST",
    body: { content },
  });
}

export function deleteConversation(conversationId: number): Promise<void> {
  return apiFetch<void>(`/ai/conversations/${conversationId}`, { method: "DELETE" });
}

export function retryReply(conversationId: number, userMessageId: number): Promise<Message> {
  return apiFetch<Message>(`/ai/conversations/${conversationId}/reply`, { method: "POST", body: { user_message_id: userMessageId } });
}

export interface ConversationContextPreview {
  scope: "general" | "subject" | "topic";
  subject: { id: number; name: string; description: string | null } | null;
  topic: { id: number; name: string; description: string | null; status: string } | null;
  subject_context: Record<ContextField, string | null> | null;
  subject_progress: { completion_percentage: number; total_study_sessions: number; total_study_minutes: number } | null;
  subject_topics: { completed: string[]; in_progress: string[]; not_started: string[] } | null;
  topic_progress: { direct_study_session_count: number; direct_study_minutes: number } | null;
  parent_topic: { name: string; status: string | null } | null;
  topic_structure: { child_names: string[]; sibling_names: string[] } | null;
  topic_weak_signal: { topic_name: string } | null;
  weak_topics: { topic_name: string }[];
  recent_activity: { topic_name: string | null; duration_minutes: number | null }[];
  user_subjects: { name: string; completion_percentage: number; topics: { name: string; status: string | null }[] }[];
}

export function fetchConversationContext(conversationId: number, signal?: AbortSignal) {
  return apiFetch<ConversationContextPreview>(`/ai/conversations/${conversationId}/context`, { signal });
}
