"use client";

import { useState } from "react";
import { ChevronDown, Info, Pencil, Plus } from "lucide-react";

import type { SubjectContext } from "@/lib/subject-api";
import { SubjectContextFormDialog } from "./SubjectContextFormDialog";
import styles from "./subjects.module.css";

const FIELDS: { key: keyof SubjectContext; label: string }[] = [
  { key: "teaching_style", label: "Teaching style" },
  { key: "teacher_preferences", label: "Teacher preferences" },
  { key: "assignment_guidelines", label: "Assignment guidelines" },
  { key: "additional_context", label: "Additional context" },
];

interface SubjectContextCardProps {
  subjectId: number;
  context: SubjectContext | null;
  onContextChange: (context: SubjectContext) => void;
}

export function SubjectContextCard({ subjectId, context, onContextChange }: SubjectContextCardProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const presentFields = FIELDS.filter((field) => context?.[field.key]);
  const hasContext = presentFields.length > 0;

  return (
    <>
      <div className={`card ${styles.contextCard}`}>
        <button
          type="button"
          className={styles.contextToggle}
          onClick={() => setIsOpen((prev) => !prev)}
          aria-expanded={isOpen}
        >
          <span className={styles.contextToggleLeft}>
            <Info size={16} color="var(--color-primary)" aria-hidden="true" />
            Edith&rsquo;s context for this subject
          </span>
          <ChevronDown
            size={16}
            className={`${styles.contextChevron} ${isOpen ? styles.contextChevronOpen : ""}`}
            aria-hidden="true"
          />
        </button>

        <div className={`${styles.contextBody} ${isOpen ? styles.contextBodyOpen : ""}`}>
          <div className={styles.contextBodyInner}>
            {hasContext ? (
              <div className={styles.contextFields}>
                {presentFields.map((field) => (
                  <div key={field.key} className={styles.contextField}>
                    <span className={styles.contextFieldLabel}>{field.label}</span>
                    <p className={styles.contextFieldValue}>{context![field.key]}</p>
                  </div>
                ))}
                <div className={styles.contextEditRow}>
                  <button type="button" className={styles.contextEditButton} onClick={() => setIsFormOpen(true)}>
                    <Pencil size={13} aria-hidden="true" />
                    Edit context
                  </button>
                </div>
              </div>
            ) : (
              <div className={styles.contextEmpty}>
                <p className={styles.contextEmptyText}>
                  Nothing set yet - tell Edith how this subject is taught (teaching style, teacher
                  preferences, assignment guidelines) so replies scoped to this subject actually
                  reflect it.
                </p>
                <button type="button" className={styles.contextEditButton} onClick={() => setIsFormOpen(true)}>
                  <Plus size={13} aria-hidden="true" />
                  Add context
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <SubjectContextFormDialog
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        subjectId={subjectId}
        context={context}
        onSaved={onContextChange}
      />
    </>
  );
}
