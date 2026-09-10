// The backend has no cross-subject "is there an active session" query, so we
// keep a small pointer to the last-started session in localStorage purely to
// know *where* to look. The pointer is never trusted on its own - the page
// always re-verifies it against the backend (GET the session, check
// ended_at) before treating it as active. No elapsed time or duration is
// ever stored here; the timer is always derived from the real started_at.

const STORAGE_KEY = "active_study_session";

export interface ActiveSessionPointer {
  sessionId: number;
  subjectId: number;
  subjectName: string;
  topicId: number | null;
  topicName: string | null;
  startedAt: string;
  /** Optional client-side-only target duration in minutes; never sent to the backend. */
  goalMinutes: number | null;
}

export function getActiveSessionPointer(): ActiveSessionPointer | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as ActiveSessionPointer;
  } catch {
    return null;
  }
}

export function setActiveSessionPointer(pointer: ActiveSessionPointer): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(pointer));
}

export function clearActiveSessionPointer(): void {
  if (typeof window === "undefined") return;
  window.localStorage.removeItem(STORAGE_KEY);
}
