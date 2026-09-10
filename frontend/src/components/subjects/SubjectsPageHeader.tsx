import { Plus } from "lucide-react";

import { Button } from "@/components/ui/Button";
import styles from "./SubjectsLibrary.module.css";

export function SubjectsPageHeader({ onNewSubject }: { onNewSubject: () => void }) {
  return (
    <div className={styles.header}>
      <div className={styles.headerText}>
        <h1 className={styles.title}>Your Subjects</h1>
        <p className={styles.subtitle}>Everything you&apos;re currently learning, all in one place.</p>
      </div>

      <Button onClick={onNewSubject}>
        <Plus size={16} aria-hidden="true" />
        New Subject
      </Button>
    </div>
  );
}
