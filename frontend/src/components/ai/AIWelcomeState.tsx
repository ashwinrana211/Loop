import { useState } from "react";
import { Feather, Lightbulb, ListTree, Wand2 } from "lucide-react";

import styles from "./assistant.module.css";

// Deliberately not learning-specific - this assistant isn't scoped to
// "help me study" the way the rest of the app is. Picked once per mount
// (not on every render) so it feels varied across visits without changing
// mid-conversation.
const GREETINGS: { title: (name: string) => string; subtitle: string }[] = [
  {
    title: (name) => `Hey ${name}, I'm Edith 👋`,
    subtitle: "I can use your Loop learning overview and the recent messages in this chat. What should we work through?",
  },
  {
    title: (name) => `Welcome back, ${name}.`,
    subtitle: "I can use your Loop learning overview here. Open a subject chat when you want help tied to its progress.",
  },
  {
    title: (name) => `Yo ${name} — what are we getting into today?`,
    subtitle: "No topic too random. Think of me as a study buddy with main character energy.",
  },
  {
    title: (name) => `Good to see you, ${name}!`,
    subtitle: "I'm your thinking partner, with a limited overview of what you're studying in Loop.",
  },
  {
    title: (name) => `${name}, ready when you are.`,
    subtitle: "Brainstorm, explain, untangle a mess, or just vent - I'm built for all of it.",
  },
];

const SUGGESTIONS = [
  { icon: Lightbulb, label: "Explain something simply", prompt: "Can you explain this simply: " },
  { icon: Wand2, label: "Help me brainstorm", prompt: "Help me brainstorm ideas about: " },
  { icon: ListTree, label: "Break something down", prompt: "Can you break this down step by step: " },
] as const;

interface AIWelcomeStateProps {
  hasLearningContext?: boolean;
  userName: string;
  onSuggestion: (prompt: string) => void;
}

export function AIWelcomeState({ userName, onSuggestion, hasLearningContext = true }: AIWelcomeStateProps) {
  const [greeting] = useState(() => GREETINGS[Math.floor(Math.random() * GREETINGS.length)]);

  return (
    <div className={styles.welcomeState}>
      <span className={styles.welcomeIcon}>
        <Feather size={22} aria-hidden="true" />
      </span>
      <h2 className={styles.welcomeTitle}>{hasLearningContext ? greeting.title(userName) : `Hi ${userName}, I'm Edith.`}</h2>
      <p className={styles.welcomeText}>{hasLearningContext ? greeting.subtitle : "Ask a question, explore an idea, or tell me what you'd like to learn. We can start wherever you like."}</p>

      <div className={styles.suggestionList}>
        {SUGGESTIONS.map(({ icon: Icon, label, prompt }) => (
          <button
            key={label}
            type="button"
            className={styles.suggestionChip}
            onClick={() => onSuggestion(prompt)}
          >
            <Icon size={15} className={styles.suggestionIcon} aria-hidden="true" />
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
