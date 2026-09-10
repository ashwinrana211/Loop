"use client";

import { useState } from "react";

import type { Subject } from "@/lib/subject-api";
import { Modal } from "@/components/ui/Modal";
import { Button } from "@/components/ui/Button";
import styles from "./assignments.module.css";

interface SubjectPickerDialogProps {
  isOpen: boolean;
  onClose: () => void;
  subjects: Subject[];
  onContinue: (subjectId: number) => void;
}

export function SubjectPickerDialog({ isOpen, onClose, subjects, onContinue }: SubjectPickerDialogProps) {
  const [selected, setSelected] = useState<string>(() => (subjects[0] ? String(subjects[0].id) : ""));

  function handleContinue() {
    if (!selected) return;
    onContinue(Number(selected));
  }

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Create assignment">
      <div className={styles.dialogForm}>
        <div className={styles.fieldGroup}>
          <label htmlFor="subject-picker" className="label">
            Which subject is this for?
          </label>
          <select
            id="subject-picker"
            className={styles.select}
            value={selected}
            onChange={(e) => setSelected(e.target.value)}
          >
            {subjects.map((subject) => (
              <option key={subject.id} value={subject.id}>
                {subject.name}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.dialogActions}>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="button" onClick={handleContinue} disabled={!selected}>
            Continue
          </Button>
        </div>
      </div>
    </Modal>
  );
}
