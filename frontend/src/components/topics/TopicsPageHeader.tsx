import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";

import { Button } from "@/components/ui/Button";
import styles from "./topics.module.css";

interface TopicsPageHeaderProps {
  subjectId: number;
  subjectName: string;
  onAddTopic: () => void;
}

export function TopicsPageHeader({ subjectId, subjectName, onAddTopic }: TopicsPageHeaderProps) {
  return (
    <div>
      <Link href={`/subjects/${subjectId}`} className={styles.backLink}>
        <ArrowLeft size={14} aria-hidden="true" />
        {subjectName}
      </Link>

      <div className={styles.header} style={{ marginTop: "0.75rem" }}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Topics</h1>
          <p className={styles.subtitle}>How this subject is broken down, from big ideas to the details.</p>
        </div>

        <Button onClick={onAddTopic}>
          <Plus size={16} aria-hidden="true" />
          Add Topic
        </Button>
      </div>
    </div>
  );
}
