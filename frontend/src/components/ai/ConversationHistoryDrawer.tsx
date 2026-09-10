"use client";

import { useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

import styles from "./assistant.module.css";

interface ConversationHistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * Rendered via a portal straight into document.body. A hand-rolled
 * position:fixed overlay nested deep in the page tree is fragile - any
 * ancestor that ends up creating a stacking context (a transform, opacity,
 * filter, etc., even one just briefly held by an animation) silently traps
 * it, so it stops behaving like a true viewport-level overlay. Portaling to
 * body sidesteps that class of bug entirely, regardless of what the rest of
 * the app's CSS does now or later.
 */
export function ConversationHistoryDrawer({ isOpen, onClose, children }: ConversationHistoryDrawerProps) {
  // Lazy initializer resolves synchronously on the client (no extra render
  // needed) and safely stays false during SSR, where `document` doesn't exist.
  const [mounted] = useState(() => typeof document !== "undefined");

  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!mounted) return null;

  return createPortal(
    <>
      <button
        type="button"
        className={`${styles.drawerBackdrop} ${isOpen ? styles.drawerBackdropVisible : ""}`}
        aria-hidden="true"
        tabIndex={-1}
        onClick={onClose}
      />
      <div className={`${styles.drawerPanel} ${isOpen ? styles.drawerPanelOpen : ""}`}>{children}</div>
    </>,
    document.body
  );
}
