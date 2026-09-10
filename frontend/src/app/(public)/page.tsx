import Link from "next/link";
import { BookOpen, ClipboardList, Feather, PlayCircle } from "lucide-react";

import { BrandMark } from "@/components/BrandMark";
import styles from "./LandingPage.module.css";

const FEATURES = [
  {
    icon: BookOpen,
    title: "Your subjects, actually organized",
    body: "Every subject, topic, and note lives in one place instead of scattered across five different apps.",
  },
  {
    icon: PlayCircle,
    title: "Study sessions that count",
    body: "Log what you studied and how it went - I'll remember it, so you never have to explain the same thing twice.",
  },
  {
    icon: ClipboardList,
    title: "Assignments, tracked",
    body: "See what's due, what's late, and what you can still save - no more digging through messages to find out.",
  },
  {
    icon: Feather,
    title: "Me. Obviously.",
    body: "Ask me about a specific subject and I'll use what I actually know about it - or just talk to me like a regular assistant. Either way works.",
  },
] as const;

export default function LandingPage() {
  return (
    <div className={styles.page}>
      <div className={styles.glow} aria-hidden="true" />

      <header className={styles.topBar}>
        <BrandMark />
        <div className={styles.topBarActions}>
          <Link href="/login" className="btn btn-secondary">
            Log in
          </Link>
          <Link href="/register" className="btn btn-primary">
            Sign up
          </Link>
        </div>
      </header>

      <main className={styles.hero}>
        <span className={styles.eyebrow}>Meet your study sidekick</span>

        <div className={styles.avatar}>
          <Feather size={30} aria-hidden="true" />
        </div>

        <h1 className={styles.title}>Hi, I&apos;m Edith 👋</h1>

        <p className={styles.subtitle}>
          Okay real talk - I actually know what you&apos;re studying. Your subjects, your topics,
          how it&apos;s <em>actually</em> going, not just how you&apos;d describe it to your mom. I&apos;m
          the part of Loop that keeps tabs on your progress so you don&apos;t have to. But I&apos;m
          not just a homework thing - explain a concept, help you plan your week, or just talk
          when your brain needs a break. Study buddy energy, but lowkey just a genuinely good
          hang too.
        </p>

        <div className={styles.ctaRow}>
          <Link href="/register" className={`btn btn-primary ${styles.ctaButton}`}>
            Get started free
          </Link>
          <Link href="/login" className={`btn btn-secondary ${styles.ctaButton}`}>
            I already have an account
          </Link>
        </div>
      </main>

      <section className={styles.features} aria-label="What Loop and Edith can do">
        {FEATURES.map(({ icon: Icon, title, body }) => (
          <div key={title} className={`card ${styles.featureCard}`}>
            <span className={styles.featureIcon}>
              <Icon size={18} aria-hidden="true" />
            </span>
            <h2 className={styles.featureTitle}>{title}</h2>
            <p className={styles.featureBody}>{body}</p>
          </div>
        ))}
      </section>

      <footer className={styles.closing}>
        <p className={styles.closingText}>Ready to stop juggling five different tabs?</p>
        <Link href="/register" className="btn btn-primary">
          Get started free
        </Link>
      </footer>
    </div>
  );
}
