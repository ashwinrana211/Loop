"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

import { ApiError } from "@/lib/api-client";
import { useAuth } from "@/lib/auth-context";
import { createConversation, fetchMessages, listConversations, retryReply, sendMessage, type Conversation, type ContextSuggestion, type Message, type SubjectChatSuggestion } from "@/lib/ai-api";
import { fetchSubject, fetchSubjectContext, fetchTopics, listSubjects, type Subject, type SubjectContext } from "@/lib/subject-api";
import { setupSkipped } from "@/lib/learning-setup-api";
import { truncateText } from "@/lib/format";
import { AssistantTopBar } from "@/components/ai/AssistantTopBar";
import { ConversationHistoryDrawer } from "@/components/ai/ConversationHistoryDrawer";
import { ConversationList } from "@/components/ai/ConversationList";
import { ChatPanel } from "@/components/ai/ChatPanel";
import { DeleteConversationDialog } from "@/components/ai/DeleteConversationDialog";
import { AssistantPageSkeleton } from "@/components/ai/AssistantPageSkeleton";
import { AIErrorState } from "@/components/ai/AIErrorState";
import styles from "@/components/ai/assistant.module.css";

interface Scope { subjectId: number | null; topicId: number | null; name: string | null; context: SubjectContext | null }
const GENERAL: Scope = { subjectId: null, topicId: null, name: null, context: null };

function readId(params: URLSearchParams, key: string) {
  if (!params.has(key)) return null;
  const value = Number(params.get(key));
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error("This learning link is invalid.");
  return value;
}

export default function AssistantPage() {
  return <Suspense fallback={<AssistantPageSkeleton />}><AssistantRoute /></Suspense>;
}

function AssistantRoute() {
  const params = useSearchParams();
  const { user } = useAuth();
  return user ? <AssistantWorkspace key={`${user.id}:${params.toString()}`} userId={user.id} userName={user.full_name.trim().split(" ")[0] || "there"} query={params.toString()} /> : null;
}

function AssistantWorkspace({ userId, userName, query }: { userId: number; userName: string; query: string }) {
  const router = useRouter();
  const [status, setStatus] = useState<"loading" | "error" | "ready">("loading");
  const [loadError, setLoadError] = useState("Couldn't load Edith. Please try again.");
  const [attempt, setAttempt] = useState(0);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [scope, setScope] = useState<Scope>(GENERAL);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [messagesError, setMessagesError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [suggestion, setSuggestion] = useState<ContextSuggestion | null>(null);
  const [subjectChatSuggestion, setSubjectChatSuggestion] = useState<SubjectChatSuggestion | null>(null);
  const [contextVersion, setContextVersion] = useState(0);
  const [showGeneralNotice, setShowGeneralNotice] = useState(true);
  const busy = useRef(false);
  const suppressSubjectSuggestion = useRef(false);
  const viewVersion = useRef(0);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const version = viewVersion;
    return () => { mounted.current = false; version.current++; };
  }, []);

  const getScope = useCallback(async (subjectId: number | null, topicId: number | null): Promise<Scope> => {
    if (subjectId === null) return GENERAL;
    const [subject, context, topics] = await Promise.all([
      fetchSubject(subjectId), fetchSubjectContext(subjectId),
      topicId !== null ? fetchTopics(subjectId) : Promise.resolve([]),
    ]);
    const topic = topics.find((item) => item.id === topicId);
    if (topicId !== null && !topic) throw new Error("This topic no longer exists.");
    return { subjectId, topicId, name: `${subject.name}${topic ? ` · ${topic.name}` : ""}`, context };
  }, []);

  const requestReply = useCallback(async (conversationId: number, messageId: number) => {
    if (busy.current) return;
    busy.current = true;
    const version = viewVersion.current;
    setSending(true); setSendError(null);
    try {
      const reply = await retryReply(conversationId, messageId);
      if (!mounted.current || viewVersion.current !== version) return;
      setMessages((previous) => previous.some((message) => message.id === reply.id) ? previous : [...previous, reply]);
      setSuggestion(reply.suggested_context_update ?? null);
      setSubjectChatSuggestion(suppressSubjectSuggestion.current ? null : reply.suggested_subject_chat ?? null);
      setConversations((previous) => {
        const conversation = previous.find((item) => item.id === conversationId);
        return conversation ? [{ ...conversation, updated_at: new Date().toISOString() }, ...previous.filter((item) => item.id !== conversationId)] : previous;
      });
    } catch (error) {
      if (mounted.current && viewVersion.current === version) setSendError(error instanceof ApiError ? error.message : "Edith couldn't respond. Your message is saved; try the reply again.");
    } finally { busy.current = false; if (mounted.current) setSending(false); }
  }, []);

  const selectConversation = useCallback(async (conversation: Conversation, start = false) => {
    const version = ++viewVersion.current;
    setSelectedId(conversation.id); setScope(GENERAL); setMessages([]); setDraft("");
    suppressSubjectSuggestion.current = false;
    setShowGeneralNotice(conversation.subject_id === null);
    setSuggestion(null); setSendError(null); setMessagesError(null); setLoadingMessages(true);
    setSubjectChatSuggestion(null);
    try {
      const [loadedMessages, loadedScope] = await Promise.all([fetchMessages(conversation.id), getScope(conversation.subject_id, conversation.topic_id)]);
      if (!mounted.current || viewVersion.current !== version) return;
      setMessages(loadedMessages); setScope(loadedScope); setLoadingMessages(false);
      const last = loadedMessages.at(-1);
      if (start && last?.role === "user") void requestReply(conversation.id, last.id);
    } catch {
      if (mounted.current && viewVersion.current === version) {
        setMessagesError("Couldn't load this conversation and its learning context."); setLoadingMessages(false);
      }
    }
  }, [getScope, requestReply]);

  useEffect(() => {
    let active = true;
    Promise.all([listConversations(), listSubjects()]).then(async ([list, subjectList]) => {
      if (!active) return;
      const params = new URLSearchParams(query);
      const subjectId = readId(params, "subjectId");
      const topicId = readId(params, "topicId");
      const conversationId = readId(params, "conversationId");
      if (topicId !== null && subjectId === null) throw new Error("Choose a subject for this topic.");
      if (!list.length && !subjectList.length && subjectId === null && conversationId === null && params.get("skipSetup") !== "1" && !setupSkipped(userId)) {
        router.replace("/get-started"); return;
      }
      setConversations(list); setSubjects(subjectList);
      if (conversationId !== null) {
        const target = list.find((item) => item.id === conversationId);
        if (!target) throw new Error("This conversation is unavailable. It may have been deleted.");
        setStatus("ready"); void selectConversation(target, params.get("start") === "1");
      } else if (subjectId !== null) {
        const existing = list.find((item) => item.subject_id === subjectId && item.topic_id === topicId);
        if (existing) { setStatus("ready"); void selectConversation(existing); }
        else {
          // A deep link sets the focus; the conversation is created only when
          // the user sends a message, avoiding duplicate mount-time writes.
          const targetScope = await getScope(subjectId, topicId);
          if (!active) return;
          setScope(targetScope); setDraft("Help me start with a short explanation, an example, and one simple question."); setStatus("ready");
        }
      } else {
        setStatus("ready");
        if (list.length && params.get("skipSetup") !== "1" && !(params.get("new") === "1" && !subjectList.length)) void selectConversation(list[0]);
      }
    }).catch((error) => {
      if (active) { setLoadError(error instanceof ApiError ? "Couldn't load Edith. Please try again." : error.message || "Couldn't load Edith."); setStatus("error"); }
    });
    return () => { active = false; };
  }, [attempt, getScope, query, router, selectConversation, userId]);

  function newGeneral() {
    if (busy.current) return;
    ++viewVersion.current;
    suppressSubjectSuggestion.current = false;
    setSelectedId(null); setScope(GENERAL); setMessages([]); setDraft(""); setSuggestion(null);
    setSubjectChatSuggestion(null);
    setShowGeneralNotice(true);
    setLoadingMessages(false); setMessagesError(null); setSendError(null); setHistoryOpen(false);
  }

  async function newForSubject(subjectId: number) {
    if (busy.current) return;
    setHistoryOpen(false);
    const existing = conversations.find((item) => item.subject_id === subjectId && item.topic_id === null);
    if (existing) { void selectConversation(existing); return; }
    newGeneral();
    setShowGeneralNotice(false);
    setScope({ ...GENERAL, subjectId });
    const version = viewVersion.current;
    setLoadingMessages(true);
    try {
      const targetScope = await getScope(subjectId, null);
      if (mounted.current && viewVersion.current === version) setScope(targetScope);
    } catch { if (mounted.current && viewVersion.current === version) setMessagesError("Couldn't load this subject. Select it again to retry."); }
    finally { if (mounted.current && viewVersion.current === version) setLoadingMessages(false); }
  }

  async function handleSend() {
    const content = draft.trim();
    if (!content || busy.current || loadingMessages || messagesError) return;
    busy.current = true;
    const version = viewVersion.current;
    setSending(true); setDraft(""); setSuggestion(null); setSendError(null);
    setSubjectChatSuggestion(null);
    let conversationId = selectedId;
    try {
      if (conversationId === null) {
        const conversation = await createConversation(scope.subjectId ?? undefined, scope.topicId ?? undefined);
        conversationId = conversation.id;
        if (!mounted.current || viewVersion.current !== version) return;
        setConversations((previous) => [conversation, ...previous]); setSelectedId(conversation.id);
      }
      setMessages((previous) => [...previous, { id: -Date.now(), conversation_id: conversationId!, role: "user", content, created_at: new Date().toISOString() }]);
      const reply = await sendMessage(conversationId, content);
      if (!mounted.current || viewVersion.current !== version) return;
      setSuggestion(reply.suggested_context_update ?? null);
      setSubjectChatSuggestion(suppressSubjectSuggestion.current ? null : reply.suggested_subject_chat ?? null);
      setMessages((previous) => [...previous, reply]);
      setConversations((previous) => {
        const current = previous.find((item) => item.id === conversationId);
        return current ? [{ ...current, title: current.title ?? truncateText(content, 60), updated_at: new Date().toISOString() }, ...previous.filter((item) => item.id !== conversationId)] : previous;
      });
    } catch (error) {
      if (!mounted.current || viewVersion.current !== version) return;
      setSendError(error instanceof ApiError ? error.message : "Couldn't finish sending. Reload the conversation to check whether your message was saved.");
      if (conversationId === null) setDraft(content);
    } finally {
      // Reconcile optimistic messages with saved IDs, including a saved user
      // message whose generation failed. The retry button uses that real ID.
      if (conversationId !== null && mounted.current && viewVersion.current === version) {
        try {
          const saved = await fetchMessages(conversationId);
          if (mounted.current && viewVersion.current === version) setMessages(saved);
        } catch { if (mounted.current && viewVersion.current === version) setMessagesError("Couldn't verify the saved messages. Reload before sending again."); }
      }
      busy.current = false;
      if (mounted.current) setSending(false);
    }
  }

  function deleted(id: number) {
    const remaining = conversations.filter((item) => item.id !== id);
    setConversations(remaining);
    if (id === selectedId) { if (remaining[0]) void selectConversation(remaining[0]); else newGeneral(); }
  }

  if (status === "loading") return <AssistantPageSkeleton />;
  if (status === "error") return <div className={styles.page}><AIErrorState title="Couldn't open Edith" message={loadError} onRetry={() => { setStatus("loading"); setAttempt((value) => value + 1); }} /><Link href="/assistant">Open general chat</Link></div>;
  const last = messages.at(-1);
  const selected = conversations.find((item) => item.id === selectedId);

  return (
    <div className={styles.page}>
      <AssistantTopBar onOpenHistory={() => setHistoryOpen(true)} onNewGeneral={newGeneral} onNewForSubject={newForSubject} subjects={subjects} isCreatingConversation={sending} />
      <ChatPanel userName={userName} hasLearningContext={subjects.length > 0} isGeneralChat={scope.subjectId === null}
        subjects={subjects} showGeneralChatNotice={showGeneralNotice} onChooseSubject={(subjectId) => void newForSubject(subjectId)}
        onDismissGeneralChatNotice={() => setShowGeneralNotice(false)} scopeName={scope.name} conversationId={selectedId} contextVersion={contextVersion}
        subjectChatSuggestion={scope.subjectId === null ? subjectChatSuggestion : null}
        onOpenSuggestedSubject={(subjectId) => void newForSubject(subjectId)}
        onDismissSubjectSuggestion={() => { suppressSubjectSuggestion.current = true; setSubjectChatSuggestion(null); }}
        studyHref={scope.subjectId !== null ? `/study?subjectId=${scope.subjectId}${scope.topicId !== null ? `&topicId=${scope.topicId}` : ""}` : null}
        messages={messages} isLoadingMessages={loadingMessages} messagesError={messagesError}
        onRetryLoadMessages={() => { if (selected) void selectConversation(selected); else if (scope.subjectId) void newForSubject(scope.subjectId); }}
        onRetryReply={selectedId !== null && last?.role === "user" && last.id > 0 && !loadingMessages && !messagesError ? () => void requestReply(selectedId, last.id) : undefined}
        isSendingMessage={sending} sendError={sendError} draft={draft} onDraftChange={setDraft} onSend={handleSend} onSuggestion={setDraft}
        contextSuggestion={suggestion && scope.subjectId !== null && scope.name ? { suggestion, subjectId: scope.subjectId, subjectName: scope.name, currentContext: scope.context } : null}
        onSuggestionSaved={(context) => { setScope((previous) => ({ ...previous, context })); setSuggestion(null); setContextVersion((value) => value + 1); }}
        onSuggestionDismissed={() => setSuggestion(null)} />
      {!subjects.length && <Link className={styles.setupLink} href="/get-started">Choose something to learn with Edith</Link>}
      <ConversationHistoryDrawer isOpen={historyOpen} onClose={() => setHistoryOpen(false)}>
        <ConversationList conversations={conversations} selectedConversationId={selectedId}
          onSelect={(id) => { if (busy.current) return; const target = conversations.find((item) => item.id === id); if (target) void selectConversation(target); setHistoryOpen(false); }}
          onDelete={(target) => { if (!busy.current) setDeleteTarget(target); }} onNewGeneral={newGeneral} onNewForSubject={newForSubject}
          subjects={subjects} isCreating={sending} onClose={() => setHistoryOpen(false)} />
      </ConversationHistoryDrawer>
      <DeleteConversationDialog isOpen={deleteTarget !== null} onClose={() => setDeleteTarget(null)} conversation={deleteTarget} title={deleteTarget?.title ?? "this conversation"} onDeleted={deleted} />
    </div>
  );
}
