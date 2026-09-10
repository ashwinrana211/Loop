"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { BookOpen, Feather } from "lucide-react";

import type { ContextSuggestion, Message, SubjectChatSuggestion } from "@/lib/ai-api";
import type { SubjectContext } from "@/lib/subject-api";
import type { Subject } from "@/lib/subject-api";
import { ChatMessage } from "./ChatMessage";
import { MessageComposer } from "./MessageComposer";
import { AIWelcomeState } from "./AIWelcomeState";
import { AIErrorState } from "./AIErrorState";
import { ContextSuggestionBanner } from "./ContextSuggestionBanner";
import { ContextPreview } from "./ContextPreview";
import { GeneralChatNotice } from "./GeneralChatNotice";
import { SubjectChatSuggestionBanner } from "./SubjectChatSuggestionBanner";
import styles from "./assistant.module.css";

interface PendingContextSuggestion {
  suggestion: ContextSuggestion;
  subjectId: number;
  subjectName: string;
  currentContext: SubjectContext | null;
}

interface ChatPanelProps {
  hasLearningContext?: boolean;
  isGeneralChat?: boolean;
  subjects?: Subject[];
  showGeneralChatNotice?: boolean;
  onChooseSubject?: (subjectId: number) => void;
  onDismissGeneralChatNotice?: () => void;
  subjectChatSuggestion?: SubjectChatSuggestion | null;
  onOpenSuggestedSubject?: (subjectId: number) => void;
  onDismissSubjectSuggestion?: () => void;
  conversationId?: number | null;
  contextVersion?: number;
  studyHref?: string | null;
  onRetryReply?: () => void;
  userName: string;
  scopeName: string | null;
  messages: Message[];
  isLoadingMessages: boolean;
  messagesError: string | null;
  onRetryLoadMessages: () => void;
  isSendingMessage: boolean;
  sendError: string | null;
  draft: string;
  onDraftChange: (value: string) => void;
  onSend: () => void;
  onSuggestion: (prompt: string) => void;
  contextSuggestion: PendingContextSuggestion | null;
  onSuggestionSaved: (context: SubjectContext) => void;
  onSuggestionDismissed: () => void;
}

export function ChatPanel({
  hasLearningContext,
  isGeneralChat = false,
  subjects = [],
  showGeneralChatNotice = false,
  onChooseSubject,
  onDismissGeneralChatNotice,
  subjectChatSuggestion,
  onOpenSuggestedSubject,
  onDismissSubjectSuggestion,
  conversationId,
  contextVersion = 0,
  studyHref,
  onRetryReply,
  userName,
  scopeName,
  messages,
  isLoadingMessages,
  messagesError,
  onRetryLoadMessages,
  isSendingMessage,
  sendError,
  draft,
  onDraftChange,
  onSend,
  onSuggestion,
  contextSuggestion,
  onSuggestionSaved,
  onSuggestionDismissed,
}: ChatPanelProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ block: "end" });
  }, [messages.length, isSendingMessage]);

  const showWelcome = !isLoadingMessages && !messagesError && messages.length === 0;

  return (
    <div className={`card ${styles.chatPanel}`}>
      {scopeName && (
        <div className={styles.scopeBar}>
          <BookOpen size={13} aria-hidden="true" />
          Chatting about <strong>{scopeName}</strong>
        </div>
      )}

      {isGeneralChat && showGeneralChatNotice && onChooseSubject && onDismissGeneralChatNotice && (
        <GeneralChatNotice subjects={subjects} onChooseSubject={onChooseSubject} onDismiss={onDismissGeneralChatNotice} />
      )}

      {conversationId && <ContextPreview key={`${conversationId}:${contextVersion}`} conversationId={conversationId} />}

      {messagesError ? (
        <AIErrorState
          title="Couldn't load this conversation"
          message="Something went wrong loading these messages. Please try again."
          onRetry={onRetryLoadMessages}
        />
      ) : isLoadingMessages ? (
        <div className={styles.skeletonChat}>
          <div className={`skeleton ${styles.skeletonBubbleAssistant}`} />
          <div className={`skeleton ${styles.skeletonBubbleUser}`} />
        </div>
      ) : showWelcome ? (
        <AIWelcomeState userName={userName} onSuggestion={onSuggestion} hasLearningContext={hasLearningContext} />
      ) : (
        <div className={styles.chatScroll}>
          {messages.map((message) => (
            <ChatMessage key={message.id} message={message} />
          ))}

          {isSendingMessage && (
            <div className={styles.thinkingRow} role="status" aria-live="polite">
              <Feather size={14} aria-hidden="true" />
              <span>Thinking</span>
              <span className={styles.thinkingDots} aria-hidden="true">
                <span className={styles.thinkingDot} />
                <span className={styles.thinkingDot} />
                <span className={styles.thinkingDot} />
              </span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      )}

      {sendError && <div className={styles.sendErrorRow}><p className="form-error" role="alert">{sendError}</p></div>}
      {onRetryReply && !isSendingMessage && <div className={styles.learningActions}><button type="button" className="btn btn-secondary" onClick={onRetryReply}>Get Edith&apos;s reply</button></div>}
      {studyHref && messages.some((message) => message.role === "assistant") && !isSendingMessage && (
        <div className={styles.learningActions}>
          <button type="button" className="btn btn-secondary" onClick={() => onSuggestion("Give me one short practice question on this topic. Wait for my answer before explaining it.")}>Try a practice question</button>
          <Link className="btn btn-secondary" href={studyHref}>Start timed session</Link>
          <Link href="/dashboard">Continue later</Link>
        </div>
      )}

      {contextSuggestion && (
        <ContextSuggestionBanner
          suggestion={contextSuggestion.suggestion}
          subjectId={contextSuggestion.subjectId}
          subjectName={contextSuggestion.subjectName}
          currentContext={contextSuggestion.currentContext}
          onSaved={onSuggestionSaved}
          onDismiss={onSuggestionDismissed}
        />
      )}

      {subjectChatSuggestion && onOpenSuggestedSubject && onDismissSubjectSuggestion && (
        <SubjectChatSuggestionBanner
          suggestion={subjectChatSuggestion}
          onOpen={onOpenSuggestedSubject}
          onDismiss={onDismissSubjectSuggestion}
        />
      )}

      <MessageComposer
        value={draft}
        onChange={onDraftChange}
        onSend={onSend}
        disabled={isSendingMessage || isLoadingMessages || !!messagesError}
        placeholder={isGeneralChat ? "Ask anything in this conversation..." : "Ask a question..."}
      />
    </div>
  );
}
