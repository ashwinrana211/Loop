"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { ArrowUp } from "lucide-react";

import styles from "./assistant.module.css";

interface MessageComposerProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  disabled?: boolean;
  placeholder?: string;
}

export function MessageComposer({
  value,
  onChange,
  onSend,
  disabled = false,
  placeholder = "Ask a question...",
}: MessageComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const canSend = value.trim().length > 0 && !disabled;

  // Auto-grow up to the CSS max-height, then scroll within the textarea.
  useEffect(() => {
    const textarea = textareaRef.current;
    if (!textarea) return;
    textarea.style.height = "auto";
    textarea.style.height = `${textarea.scrollHeight}px`;
  }, [value]);

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      if (canSend) onSend();
    }
  }

  return (
    <div className={styles.composerBar}>
      <div className={styles.composerField}>
        <label htmlFor="ai-composer-input" className="sr-only">
          Message Edith
        </label>
        <textarea
          id="ai-composer-input"
          ref={textareaRef}
          className={styles.composerTextarea}
          rows={1}
          value={value}
          placeholder={placeholder}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
        />
        <button
          type="button"
          className={styles.sendButton}
          onClick={onSend}
          disabled={!canSend}
          aria-label="Send message"
        >
          <ArrowUp size={18} aria-hidden="true" />
        </button>
      </div>
      <p className={styles.composerHint}>Enter to send · Shift + Enter for a new line</p>
    </div>
  );
}
