import type { ActivityType, ProgressStatus } from "@/lib/dashboard-api";

export function getGreeting(date: Date = new Date()): string {
  const hour = date.getHours();
  if (hour < 5) return "Still up";
  if (hour < 12) return "Good morning";
  if (hour < 18) return "Good afternoon";
  return "Good evening";
}

export function formatMinutes(totalMinutes: number): string {
  if (totalMinutes <= 0) return "0m";
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours === 0) return `${minutes}m`;
  if (minutes === 0) return `${hours}h`;
  return `${hours}h ${minutes}m`;
}

export function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

/** Friendly "3d ago" / "Yesterday" / "Just now" style relative time. */
export function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffSec = Math.round(diffMs / 1000);

  if (diffSec < 45) return "Just now";

  const diffMin = Math.round(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;

  const diffHr = Math.round(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;

  const diffDay = Math.round(diffHr / 24);
  if (diffDay === 1) return "Yesterday";
  if (diffDay < 7) return `${diffDay}d ago`;

  const diffWeek = Math.round(diffDay / 7);
  if (diffWeek < 5) return `${diffWeek}w ago`;

  return formatShortDate(iso);
}

/** Friendly, calendar-day-based due-date phrasing (e.g. "Due in 3 days"). */
export function formatDueIn(iso: string): string {
  const due = new Date(iso);
  const now = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const diffDays = Math.round((startOfDay(due) - startOfDay(now)) / 86_400_000);

  if (diffDays < 0) return "Overdue";
  if (diffDays === 0) return "Due today";
  if (diffDays === 1) return "Due tomorrow";
  if (diffDays <= 6) return `Due in ${diffDays} days`;
  return `Due ${formatShortDate(iso)}`;
}

/** Calendar-day difference from now, using local midnight boundaries (safe for "overdue" checks). */
export function calendarDaysFromNow(iso: string): number {
  const target = new Date(iso);
  const now = new Date();
  const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  return Math.round((startOfDay(target) - startOfDay(now)) / 86_400_000);
}

/** Converts an ISO datetime to a `YYYY-MM-DD` value for a native date input, in local time. */
export function toDateInputValue(iso: string): string {
  const date = new Date(iso);
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Converts a `YYYY-MM-DD` date input value to an ISO datetime string. Anchors
 * to end-of-day in local time (rather than UTC midnight) so the selected
 * calendar day never shifts when displayed back in the user's timezone.
 */
export function fromDateInputValue(value: string): string {
  return new Date(`${value}T23:59:00`).toISOString();
}

/**
 * Converts a 1-5 understanding rating (backend point scale) into a plain
 * descriptive label. Higher points mean better understanding.
 */
export function formatUnderstandingLabel(value: number): string {
  if (value <= 1.5) return "Very low";
  if (value <= 2.5) return "Low";
  if (value <= 3.5) return "Moderate";
  if (value <= 4.5) return "High";
  return "Very high";
}

/**
 * Converts a 1-5 difficulty rating (backend point scale) into a plain
 * descriptive label. Higher points mean more difficult.
 */
export function formatDifficultyLabel(value: number): string {
  if (value <= 1.5) return "Very easy";
  if (value <= 2.5) return "Easy";
  if (value <= 3.5) return "Moderate";
  if (value <= 4.5) return "Hard";
  return "Very hard";
}

/** Collapses whitespace/newlines into a single line and truncates for previews. */
export function truncateText(text: string, maxLength = 160): string {
  const flattened = text.replace(/\s+/g, " ").trim();
  if (flattened.length <= maxLength) return flattened;
  return `${flattened.slice(0, maxLength).trimEnd()}…`;
}

const STATUS_LABELS: Record<ProgressStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
};

export function formatStatusLabel(status: ProgressStatus): string {
  return STATUS_LABELS[status];
}

const ACTIVITY_LABELS: Record<ActivityType, string> = {
  study: "Study",
  revision: "Revision",
  practice: "Practice",
  assignment: "Assignment",
};

export function formatActivityLabel(type: ActivityType): string {
  return ACTIVITY_LABELS[type];
}
