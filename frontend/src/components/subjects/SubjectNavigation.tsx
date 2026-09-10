import Link from "next/link";
import { LayoutGrid, ListTree, NotebookText, ClipboardList, Clock3 } from "lucide-react";

import styles from "./subjects.module.css";

export type SubjectTab = "overview";

const LINKED_TABS: { href: (subjectId: number) => string; label: string; Icon: typeof ListTree }[] = [
  { href: (id) => `/subjects/${id}/topics`, label: "Topics", Icon: ListTree },
  { href: (id) => `/subjects/${id}/notes`, label: "Notes", Icon: NotebookText },
  { href: (id) => `/subjects/${id}/assignments`, label: "Assignments", Icon: ClipboardList },
  { href: (id) => `/study?subjectId=${id}`, label: "Study", Icon: Clock3 },
];

interface SubjectNavigationProps {
  subjectId: number;
  active: SubjectTab;
  onChange: (tab: SubjectTab) => void;
}

export function SubjectNavigation({ subjectId, active, onChange }: SubjectNavigationProps) {
  return (
    <nav className={styles.nav} aria-label="Subject sections">
      <button
        type="button"
        className={`${styles.navTab} ${active === "overview" ? styles.navTabActive : ""}`}
        aria-current={active === "overview" ? "page" : undefined}
        onClick={() => onChange("overview")}
      >
        <LayoutGrid size={15} aria-hidden="true" />
        Overview
      </button>

      {LINKED_TABS.map(({ href, label, Icon }) => (
        <Link key={label} href={href(subjectId)} className={styles.navTab}>
          <Icon size={15} aria-hidden="true" />
          {label}
        </Link>
      ))}
    </nav>
  );
}
