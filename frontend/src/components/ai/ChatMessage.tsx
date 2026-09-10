import { Feather, User } from "lucide-react";

import type { Message } from "@/lib/ai-api";
import { MarkdownContent } from "./MarkdownContent";
import styles from "./assistant.module.css";

export function ChatMessage({ message }: { message: Message }) {
  if (message.role === "user") {
    return (
      <div className={`${styles.messageRow} ${styles.messageRowUser}`}>
        <span className={styles.messageLabel}>
          <User size={12} aria-hidden="true" />
          You
        </span>
        <div className={styles.userBubble}>{message.content}</div>
      </div>
    );
  }

  return (
    <div className={`${styles.messageRow} ${styles.messageRowAssistant}`}>
      <span className={styles.messageLabel}>
        <Feather size={12} className={styles.messageLabelIcon} aria-hidden="true" />
        Edith
      </span>
      <div className={styles.assistantContent}>
        <MarkdownContent content={message.content} />
      </div>
    </div>
  );
}
