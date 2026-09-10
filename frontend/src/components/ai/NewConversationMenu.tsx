"use client";

import { useEffect, useRef, useState } from "react";
import { BookOpen, ChevronDown, MessageSquarePlus, Plus } from "lucide-react";

import type { Subject } from "@/lib/subject-api";
import styles from "./assistant.module.css";

interface NewConversationMenuProps {
  subjects: Subject[];
  isCreating: boolean;
  onSelectGeneral: () => void;
  onSelectSubject: (subjectId: number) => void;
  /** "topbar" is icon+label with a compact trigger; "list" matches the
   * history drawer's existing "+ New" button styling. */
  variant: "topbar" | "list";
}

export function NewConversationMenu({
  subjects,
  isCreating,
  onSelectGeneral,
  onSelectSubject,
  variant,
}: NewConversationMenuProps) {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }

    document.addEventListener("mousedown", handleClickOutside);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  function choose(action: () => void) {
    setIsOpen(false);
    action();
  }

  const triggerClassName = variant === "topbar" ? styles.topBarActionButton : styles.newButton;

  return (
    <div className={styles.newConversationMenu} ref={containerRef}>
      <button
        type="button"
        className={triggerClassName}
        onClick={() => setIsOpen((prev) => !prev)}
        disabled={isCreating}
        aria-haspopup="menu"
        aria-expanded={isOpen}
      >
        <Plus size={variant === "topbar" ? 17 : 14} aria-hidden="true" />
        {variant === "topbar" ? <span className={styles.topBarActionLabel}>New</span> : "New"}
        <ChevronDown size={12} aria-hidden="true" className={styles.newConversationChevron} />
      </button>

      {isOpen && (
        <div className={styles.newConversationDropdown} role="menu">
          <button
            type="button"
            className={styles.newConversationOption}
            role="menuitem"
            onClick={() => choose(onSelectGeneral)}
          >
            <MessageSquarePlus size={15} aria-hidden="true" />
            General chat
          </button>

          {subjects.length > 0 && (
            <>
              <div className={styles.newConversationDivider} />
              <div className={styles.newConversationSectionLabel}>Ask about a subject</div>
              {subjects.map((subject) => (
                <button
                  key={subject.id}
                  type="button"
                  className={styles.newConversationOption}
                  role="menuitem"
                  onClick={() => choose(() => onSelectSubject(subject.id))}
                >
                  <BookOpen size={15} aria-hidden="true" />
                  {subject.name}
                </button>
              ))}
            </>
          )}
        </div>
      )}
    </div>
  );
}
