import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";

import { Button } from "@/components/ui/Button";
import styles from "./assignments.module.css";

interface AssignmentsPageHeaderProps {
  subjectId: number;
  subjectName: string;
  onCreate: () => void;
}

export function AssignmentsPageHeader({ subjectId, subjectName, onCreate }: AssignmentsPageHeaderProps) {
  return (
    <div>
      <Link href={`/subjects/${subjectId}`} className={styles.backLink}>
        <ArrowLeft size={14} aria-hidden="true" />
        {subjectName}
      </Link>

      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Assignments</h1>
          <p className={styles.subtitle}>Track what&apos;s due and what you&apos;ve finished for this subject.</p>
        </div>

        <Button onClick={onCreate}>
          <Plus size={16} aria-hidden="true" />
          Create Assignment
        </Button>
      </div>
    </div>
  );
}
