"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Feather, Plus, X } from "lucide-react";

import { Button } from "@/components/ui/Button";
import { ApiError } from "@/lib/api-client";
import { confirmLearningSetup, proposeOutline, skipSetup, type LearningOutline, type SetupInput, type StartingPoint } from "@/lib/learning-setup-api";
import styles from "./onboarding.module.css";

interface Draft {
  goal: string;
  experience: StartingPoint;
  outline: LearningOutline | null;
  submission: SetupInput | null;
}

const EMPTY: Draft = { goal: "", experience: "unsure", outline: null, submission: null };

function readDraft(key: string): Draft {
  try {
    const value = JSON.parse(sessionStorage.getItem(key) ?? "null");
    if (!value || typeof value.goal !== "string" || !["unsure", "beginner", "course", "exam"].includes(value.experience)) return EMPTY;
    const outline = value.outline;
    if (outline && (typeof outline.subject_name !== "string" || !Array.isArray(outline.topics) ||
      !outline.topics.every((topic: unknown) => typeof topic === "string") ||
      outline.topics.length < 1 || outline.topics.length > 8 || !Number.isInteger(outline.first_topic_index) ||
      outline.first_topic_index < 0 || outline.first_topic_index >= outline.topics.length)) return EMPTY;
    if (value.submission && (!outline || typeof value.submission.request_id !== "string")) return EMPTY;
    return { goal: value.goal, experience: value.experience, outline, submission: value.submission ?? null };
  } catch { return EMPTY; }
}

export function LearningSetup({ userId }: { userId: number }) {
  const router = useRouter();
  const storageKey = `loop:setup-draft:${userId}`;
  const [draft, setDraft] = useState<Draft>(EMPTY);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState<"outline" | "save" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const operation = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (active) { setDraft(readDraft(storageKey)); setReady(true); }
    });
    return () => { active = false; };
  }, [storageKey]);

  useEffect(() => {
    if (!ready) return;
    try { sessionStorage.setItem(storageKey, JSON.stringify(draft)); } catch { /* Optional recovery storage. */ }
  }, [draft, ready, storageKey]);

  const reviewing = draft.outline !== null;
  useEffect(() => { if (ready) heading.current?.focus(); }, [reviewing, ready]);

  async function generate(event: FormEvent) {
    event.preventDefault();
    if (operation.current || !draft.goal.trim()) return;
    operation.current = true;
    setBusy("outline"); setError(null);
    try {
      const outline = await proposeOutline(draft.goal.trim(), draft.experience);
      setDraft((previous) => ({ ...previous, outline }));
    } catch {
      setError("Edith couldn't suggest an outline right now. Your goal is still here. Try again or create your own.");
    } finally { operation.current = false; setBusy(null); }
  }

  function editOutline(outline: LearningOutline) {
    setDraft((previous) => ({ ...previous, outline }));
    setError(null);
  }

  async function save(event: FormEvent) {
    event.preventDefault();
    if (operation.current || !draft.outline) return;
    const outline = { ...draft.outline, subject_name: draft.outline.subject_name.trim(), topics: draft.outline.topics.map((topic) => topic.trim()) };
    if (new Set(outline.topics.map((topic) => topic.toLowerCase())).size !== outline.topics.length) {
      setError("Give each topic a different name."); return;
    }
    const submission = draft.submission ?? { goal: draft.goal.trim(), experience: draft.experience, outline, request_id: crypto.randomUUID() };
    const next = { ...draft, outline, submission };
    // Save the receipt key before sending, including across a reload after a
    // lost response. Freeze edits until this exact confirmation is resolved.
    try { sessionStorage.setItem(storageKey, JSON.stringify(next)); } catch { /* In-memory retry still works. */ }
    setDraft(next);
    operation.current = true;
    setBusy("save"); setError(null);
    try {
      const result = await confirmLearningSetup(submission);
      try { sessionStorage.removeItem(storageKey); } catch { /* Optional recovery storage. */ }
      router.replace(`/assistant?conversationId=${result.conversation_id}&start=1`);
    } catch (err) {
      if (err instanceof ApiError && [400, 410, 422].includes(err.status)) {
        setDraft((previous) => ({ ...previous, submission: null }));
        setError(err.status === 410 ? "That setup was deleted. You can create this outline again." : "Check the subject and topic names, then try again.");
      } else {
        setError("We couldn't confirm the save. Retry the same outline to safely recover it without creating duplicates.");
      }
      operation.current = false; setBusy(null);
    }
  }

  if (!ready) return <p role="status">Preparing your workspace…</p>;
  const frozen = busy !== null || draft.submission !== null;

  return (
    <section className={styles.page}>
      <div className={styles.brand}><Feather size={20} aria-hidden="true" /> A little help from Edith</div>
      <p className={styles.step}>{reviewing ? "2 of 2 · Make it yours" : "1 of 2 · Find your starting point"}</p>
      <h1 ref={heading} tabIndex={-1}>{reviewing ? "Your starting outline" : "What are you learning?"}</h1>
      <p className={styles.intro}>{reviewing
        ? "A suggestion, ready for your edits. Rename topics, add your own, and choose where to begin."
        : "Tell Edith what you're working on. We'll find a small, useful place to start."}</p>

      {!draft.outline ? (
        <form className={`card ${styles.form}`} onSubmit={generate}>
          <label htmlFor="learning-goal">What would you like to learn?</label>
          <textarea id="learning-goal" className="input" rows={3} maxLength={2000} required disabled={busy !== null}
            placeholder="For example, Python basics or my biology exam"
            value={draft.goal} onChange={(event) => setDraft({ ...draft, goal: event.target.value })} />
          <label htmlFor="starting-point">Where are you starting? <span className={styles.muted}>(optional)</span></label>
          <select id="starting-point" className="input" value={draft.experience} disabled={busy !== null}
            onChange={(event) => setDraft({ ...draft, experience: event.target.value as StartingPoint })}>
            <option value="unsure">Help me figure it out</option>
            <option value="beginner">Starting from scratch</option>
            <option value="course">Following a course</option>
            <option value="exam">Preparing for an exam</option>
          </select>
          {error && <p className="form-error" role="alert">{error}</p>}
          {busy === "outline" && <p className={styles.muted} role="status">Edith is choosing a few starting topics. This may take a moment.</p>}
          <div className={styles.actions}>
            <Button type="submit" isLoading={busy === "outline"} loadingLabel="Finding a starting point…" disabled={!draft.goal.trim()}>Help me get started <ArrowRight size={16} /></Button>
            <Button variant="secondary" disabled={busy !== null || !draft.goal.trim()} onClick={() => {
              setError(null); setDraft({ ...draft, outline: { subject_name: draft.goal.trim().slice(0, 255), topics: [""], first_topic_index: 0 } });
            }}>Create my own outline</Button>
          </div>
        </form>
      ) : (
        <form className={`card ${styles.form}`} onSubmit={save}>
          <label htmlFor="subject-name">Your subject</label>
          <input id="subject-name" className="input" maxLength={255} required value={draft.outline.subject_name} disabled={frozen}
            onChange={(event) => editOutline({ ...draft.outline!, subject_name: event.target.value })} />
          <fieldset className={styles.topics} disabled={frozen}>
            <legend>Topics · select the one to start with</legend>
            {draft.outline.topics.map((topic, index) => (
              <div className={styles.topic} key={index}>
                <input type="radio" name="first-topic" aria-label={`Start with topic ${index + 1}`} checked={draft.outline!.first_topic_index === index}
                  onChange={() => editOutline({ ...draft.outline!, first_topic_index: index })} />
                <input className="input" aria-label={`Topic ${index + 1}`} maxLength={255} required placeholder="Topic name" value={topic}
                  onChange={(event) => editOutline({ ...draft.outline!, topics: draft.outline!.topics.map((name, position) => position === index ? event.target.value : name) })} />
                <button type="button" className={styles.remove} aria-label={`Remove topic ${index + 1}`} disabled={draft.outline!.topics.length === 1}
                  onClick={() => {
                    const first = draft.outline!.first_topic_index;
                    editOutline({ ...draft.outline!, topics: draft.outline!.topics.filter((_, position) => position !== index), first_topic_index: first === index ? 0 : first > index ? first - 1 : first });
                  }}><X size={18} /></button>
              </div>
            ))}
            <Button variant="secondary" disabled={draft.outline.topics.length >= 8} onClick={() => editOutline({ ...draft.outline!, topics: [...draft.outline!.topics, ""] })}><Plus size={15} /> Add a topic</Button>
          </fieldset>
          <div className={styles.firstStep}><strong>Your first step</strong><p>Ask Edith for a short explanation of <strong>{draft.outline.topics[draft.outline.first_topic_index] || "your chosen topic"}</strong>, an example, and one practice question.</p></div>
          <p className={styles.muted}>Confirming saves this subject and its topics, then sends that first lesson request to Edith. You can edit your subject later.</p>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className={styles.actions}>
            <Button type="submit" isLoading={busy === "save"} loadingLabel="Creating your workspace…"
              disabled={!draft.outline.subject_name.trim() || draft.outline.topics.some((topic) => !topic.trim())}>
              {draft.submission ? "Retry confirmation" : "Create subject and start"}<ArrowRight size={16} />
            </Button>
            <Button variant="secondary" disabled={frozen} onClick={() => { setDraft({ ...draft, outline: null }); setError(null); }}>Back to my goal</Button>
          </div>
        </form>
      )}
      <button className={styles.skip} type="button" disabled={busy !== null} onClick={() => {
        skipSetup(userId); router.replace("/assistant?new=1&skipSetup=1");
      }}>Just chat with Edith</button>
      <p className={styles.footnote}>You can return to setup from your dashboard whenever you like.</p>
    </section>
  );
}
