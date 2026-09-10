"use client";

import { ArrowRight, BookOpen, X } from "lucide-react";

import type { SubjectChatSuggestion } from "@/lib/ai-api";
import styles from "./assistant.module.css";

interface SubjectChatSuggestionBannerProps {
  suggestion: SubjectChatSuggestion;
  onOpen: (subjectId: number) => void;
  onDismiss: () => void;
}

export function SubjectChatSuggestionBanner({ suggestion, onOpen, onDismiss }: SubjectChatSuggestionBannerProps) {
  return (
    <aside className={styles.subjectChatSuggestion} aria-label="Suggested subject chat">
      <BookOpen size={17} aria-hidden="true" />
      <div>
        <strong>Use your {suggestion.subject_name} learning context</strong>
        <p>The subject chat can use its progress and saved learning preferences.</p>
      </div>
      <button type="button" className="btn btn-primary" onClick={() => onOpen(suggestion.subject_id)}>
        Continue in {suggestion.subject_name}
        <ArrowRight size={14} aria-hidden="true" />
      </button>
      <button type="button" className={styles.subjectChatSuggestionDismiss} onClick={onDismiss} aria-label="Dismiss subject chat suggestion">
        <X size={16} aria-hidden="true" />
      </button>
    </aside>
  );
}
