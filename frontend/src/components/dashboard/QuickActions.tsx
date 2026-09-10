import Link from "next/link";
import { BookOpen, ClipboardList, Feather, PlayCircle } from "lucide-react";

import styles from "./QuickActions.module.css";

const ACTIONS = [
  {
    href: "/subjects",
    icon: BookOpen,
    label: "Subjects",
    description: "Browse and manage what you're learning",
  },
  {
    href: "/study",
    icon: PlayCircle,
    label: "Study",
    description: "Start a focused study session",
  },
  {
    href: "/assignments",
    icon: ClipboardList,
    label: "Assignments",
    description: "Track what's due and what's done",
  },
  {
    href: "/assistant",
    icon: Feather,
    label: "Ask Edith",
    description: "Get help, explanations, or a study plan",
  },
] as const;

/**
 * A plain wayfinding row, not a data-driven section - this is what
 * orients a new (or returning) user to what the app actually does,
 * separate from the stats/history the rest of the dashboard shows.
 */
export function QuickActions() {
  return (
    <div className={styles.grid}>
      {ACTIONS.map(({ href, icon: Icon, label, description }) => (
        <Link key={href} href={href} className={`card ${styles.tile}`}>
          <span className={styles.icon}>
            <Icon size={18} aria-hidden="true" />
          </span>
          <span className={styles.label}>{label}</span>
          <span className={styles.description}>{description}</span>
        </Link>
      ))}
    </div>
  );
}
