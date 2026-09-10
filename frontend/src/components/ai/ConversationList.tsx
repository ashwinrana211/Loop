import { Trash2, X } from "lucide-react";

import type { Conversation } from "@/lib/ai-api";
import type { Subject } from "@/lib/subject-api";
import { formatRelativeTime } from "@/lib/format";
import { NewConversationMenu } from "./NewConversationMenu";
import styles from "./assistant.module.css";

function isToday(iso: string): boolean {
  const date = new Date(iso);
  const now = new Date();
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate()
  );
}

interface ConversationListProps {
  conversations: Conversation[];
  selectedConversationId: number | null;
  onSelect: (id: number) => void;
  onDelete: (conversation: Conversation) => void;
  onNewGeneral: () => void;
  onNewForSubject: (subjectId: number) => void;
  subjects: Subject[];
  isCreating: boolean;
  onClose?: () => void;
  panelClassName?: string;
}

export function ConversationList({
  conversations,
  selectedConversationId,
  onSelect,
  onDelete,
  onNewGeneral,
  onNewForSubject,
  subjects,
  isCreating,
  onClose,
  panelClassName = "",
}: ConversationListProps) {
  const today = conversations.filter((c) => isToday(c.updated_at));
  const earlier = conversations.filter((c) => !isToday(c.updated_at));

  function renderItem(conversation: Conversation) {
    const active = conversation.id === selectedConversationId;
    const title = conversation.title ?? "New conversation";
    return (
      <div key={conversation.id} className={styles.listItemRow}>
        <button
          type="button"
          className={`${styles.listItem} ${active ? styles.listItemActive : ""}`}
          aria-current={active ? "true" : undefined}
          onClick={() => onSelect(conversation.id)}
        >
          <span className={styles.listItemTitle}>{title}</span>
          <span className={styles.listItemMeta}>{formatRelativeTime(conversation.updated_at)}</span>
        </button>
        <button
          type="button"
          className={styles.listItemDelete}
          onClick={() => onDelete(conversation)}
          aria-label={`Delete conversation: ${title}`}
          title="Delete conversation"
        >
          <Trash2 size={14} aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <div className={`card ${styles.listPanel} ${panelClassName}`}>
      <div className={styles.listHeader}>
        <span className={styles.listHeaderTitle}>Conversations</span>
        <div className={styles.listHeaderActions}>
          <NewConversationMenu
            variant="list"
            subjects={subjects}
            isCreating={isCreating}
            onSelectGeneral={onNewGeneral}
            onSelectSubject={onNewForSubject}
          />
          {onClose && (
            <button type="button" className={styles.listCloseButton} onClick={onClose} aria-label="Close conversation history">
              <X size={16} aria-hidden="true" />
            </button>
          )}
        </div>
      </div>

      <div className={styles.listScroll}>
        {conversations.length === 0 ? (
          <p className={styles.listItemMeta} style={{ padding: "0.75rem" }}>
            No conversations yet. Start one below.
          </p>
        ) : (
          <>
            {today.length > 0 && (
              <div className={styles.listGroup}>
                <div className={styles.listGroupLabel}>Today</div>
                {today.map(renderItem)}
              </div>
            )}
            {earlier.length > 0 && (
              <div className={styles.listGroup}>
                <div className={styles.listGroupLabel}>Earlier</div>
                {earlier.map(renderItem)}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
