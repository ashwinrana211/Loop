import { Feather, History } from "lucide-react";

import type { Subject } from "@/lib/subject-api";
import { NewConversationMenu } from "./NewConversationMenu";
import styles from "./assistant.module.css";

interface AssistantTopBarProps {
  onOpenHistory: () => void;
  onNewGeneral: () => void;
  onNewForSubject: (subjectId: number) => void;
  subjects: Subject[];
  isCreatingConversation: boolean;
}

export function AssistantTopBar({
  onOpenHistory,
  onNewGeneral,
  onNewForSubject,
  subjects,
  isCreatingConversation,
}: AssistantTopBarProps) {
  return (
    <div className={styles.topBar}>
      <span className={styles.topBarBrand}>
        <Feather size={18} className={styles.titleIcon} aria-hidden="true" />
        Edith
      </span>

      <div className={styles.topBarActions}>
        <button
          type="button"
          className={styles.topBarActionButton}
          onClick={onOpenHistory}
          aria-label="Open conversation history"
        >
          <History size={17} aria-hidden="true" />
          <span className={styles.topBarActionLabel}>History</span>
        </button>
        <NewConversationMenu
          variant="topbar"
          subjects={subjects}
          isCreating={isCreatingConversation}
          onSelectGeneral={onNewGeneral}
          onSelectSubject={onNewForSubject}
        />
      </div>
    </div>
  );
}
