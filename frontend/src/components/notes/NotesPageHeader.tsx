import Link from "next/link";
import { ArrowLeft, Plus } from "lucide-react";

import styles from "./notes.module.css";

interface NotesPageHeaderProps {
  subjectId: number;
  subjectName: string;
}

export function NotesPageHeader({ subjectId, subjectName }: NotesPageHeaderProps) {
  return (
    <div>
      <Link href={`/subjects/${subjectId}`} className={styles.backLink}>
        <ArrowLeft size={14} aria-hidden="true" />
        {subjectName}
      </Link>

      <div className={styles.header}>
        <div className={styles.headerText}>
          <h1 className={styles.title}>Notes</h1>
          <p className={styles.subtitle}>Everything you&apos;ve written down for this subject.</p>
        </div>

        <Link href={`/subjects/${subjectId}/notes/new`} className="btn btn-primary">
          <Plus size={16} aria-hidden="true" />
          New Note
        </Link>
      </div>
    </div>
  );
}
