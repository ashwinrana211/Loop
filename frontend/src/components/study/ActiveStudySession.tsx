"use client";

import { useEffect, useState } from "react";
import { GraduationCap, Lightbulb, Pause, Play, Square } from "lucide-react";

import { Button } from "@/components/ui/Button";
import styles from "./study.module.css";

function formatElapsed(totalSeconds: number): string {
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(seconds)}` : `${pad(minutes)}:${pad(seconds)}`;
}

const RING_RADIUS = 68;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

interface ActiveStudySessionProps {
  subjectName: string;
  topicName: string | null;
  startedAt: string;
  goalMinutes: number | null;
  isFinishing: boolean;
  finishError: string | null;
  onFinish: () => void;
}

export function ActiveStudySession({
  subjectName,
  topicName,
  startedAt,
  goalMinutes,
  isFinishing,
  finishError,
  onFinish,
}: ActiveStudySessionProps) {
  // The timer always derives elapsed time from the real started_at timestamp
  // on every tick - `now` only exists to force a rerender, never to compute
  // elapsed time itself, so it stays correct across remounts/rerenders.
  const [now, setNow] = useState(() => Date.now());
  // Pausing only freezes the on-screen display for a calmer break - the
  // backend has no pause concept (Study V1 deferred it), so the real
  // duration saved on Finish is always the true wall-clock time.
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(interval);
  }, [isPaused]);

  const elapsedSeconds = Math.max(0, Math.floor((now - new Date(startedAt).getTime()) / 1000));

  const goalFraction =
    goalMinutes !== null ? Math.min(elapsedSeconds / (goalMinutes * 60), 1) : null;
  const goalReached = goalFraction !== null && goalFraction >= 1;

  return (
    <>
      <div className={`card ${styles.activeCard}`}>
        <span className={styles.sessionPill}>
          <span className={styles.sessionPillDot} aria-hidden="true" />
          Study Session
        </span>

        <div className={styles.ring}>
          <svg className={styles.ringSvg} viewBox="0 0 160 160" aria-hidden="true">
            <circle className={styles.ringTrack} cx="80" cy="80" r={RING_RADIUS} />
            {goalFraction !== null ? (
              <circle
                className={styles.ringProgress}
                style={{
                  animation: "none",
                  stroke: goalReached ? "var(--color-success)" : undefined,
                }}
                cx="80"
                cy="80"
                r={RING_RADIUS}
                strokeDasharray={RING_CIRCUMFERENCE}
                strokeDashoffset={RING_CIRCUMFERENCE * (1 - goalFraction)}
              />
            ) : (
              <circle
                className={styles.ringProgress}
                cx="80"
                cy="80"
                r={RING_RADIUS}
                strokeDasharray={`${RING_CIRCUMFERENCE * 0.28} ${RING_CIRCUMFERENCE}`}
              />
            )}
          </svg>
          <div role="timer" aria-live="off">
            <div className={styles.timer}>{formatElapsed(elapsedSeconds)}</div>
            <div className={styles.timerLabel}>
              {isPaused
                ? "paused"
                : goalMinutes !== null
                  ? goalReached
                    ? "goal reached 🎉"
                    : `of ${goalMinutes} min goal`
                  : "elapsed"}
            </div>
          </div>
        </div>

        <div className={styles.activeMeta}>
          <span className={styles.activeMetaIcon}>
            <GraduationCap size={18} aria-hidden="true" />
          </span>
          <div className={styles.activeMetaBody}>
            <span className={styles.activeTopic}>{subjectName}</span>
            {topicName && <span className={styles.activeSubject}>{topicName}</span>}
          </div>
        </div>

        {finishError && (
          <p className="form-error" role="alert">
            {finishError}
          </p>
        )}

        <div className={styles.activeActions}>
          <Button
            variant="secondary"
            className={styles.pauseButton}
            onClick={() => setIsPaused((prev) => !prev)}
            disabled={isFinishing}
          >
            {isPaused ? <Play size={16} aria-hidden="true" /> : <Pause size={16} aria-hidden="true" />}
            {isPaused ? "Resume" : "Pause"}
          </Button>
          <Button
            className={styles.finishButton}
            onClick={onFinish}
            isLoading={isFinishing}
            loadingLabel="Finishing..."
          >
            <Square size={16} aria-hidden="true" />
            Finish Session
          </Button>
        </div>
      </div>

      <div className={`card ${styles.tipBanner}`}>
        <span className={styles.tipIcon}>
          <Lightbulb size={18} aria-hidden="true" />
        </span>
        <div className={styles.tipBody}>
          <span className={styles.tipTitle}>Stay focused!</span>
          <span className={styles.tipMessage}>You&apos;re doing great. Keep going!</span>
        </div>
      </div>
    </>
  );
}
