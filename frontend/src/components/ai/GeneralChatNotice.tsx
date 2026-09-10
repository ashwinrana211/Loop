"use client";

import { BookOpen, Info, X } from "lucide-react";

import type { Subject } from "@/lib/subject-api";
import styles from "./assistant.module.css";

interface GeneralChatNoticeProps {
  subjects: Subject[];
  onChooseSubject: (subjectId: number) => void;
  onDismiss: () => void;
}

export function GeneralChatNotice({ subjects, onChooseSubject, onDismiss }: GeneralChatNoticeProps) {
  return (
    <aside className={styles.generalNotice} aria-label="About general chat">
      <Info size={17} className={styles.generalNoticeIcon} aria-hidden="true" />
      <div className={styles.generalNoticeBody}>
        <strong>This is a general chat</strong>
        <p>
          Edith uses recent messages from this conversation. For help connected to
          your progress and saved learning preferences, open a subject chat.
        </p>
        {subjects.length > 0 ? (
          <div className={styles.generalNoticeSubjects} aria-label="Open a subject chat">
            {subjects.map((subject) => (
              <button
                type="button"
                className={styles.generalNoticeSubject}
                key={subject.id}
                onClick={() => onChooseSubject(subject.id)}
              >
                <BookOpen size={14} aria-hidden="true" />
                Continue in {subject.name}
              </button>
            ))}
          </div>
        ) : (
          <p className={styles.generalNoticeHint}>Add a learning goal when you want Edith to track progress with you.</p>
        )}
      </div>
      <button type="button" className={styles.generalNoticeDismiss} onClick={onDismiss} aria-label="Continue in general chat">
        <X size={16} aria-hidden="true" />
      </button>
    </aside>
  );
}
