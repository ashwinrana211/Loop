"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { LayoutDashboard, BookOpen, ClipboardList, Clock3, Feather, Menu, X, LogOut } from "lucide-react";

import { useAuth } from "@/lib/auth-context";
import { BrandMark } from "@/components/BrandMark";
import styles from "./AppShell.module.css";

const NAV_LINKS = [
  { href: "/dashboard", label: "Dashboard", Icon: LayoutDashboard },
  { href: "/subjects", label: "Subjects", Icon: BookOpen },
  { href: "/assignments", label: "Assignments", Icon: ClipboardList },
  { href: "/study", label: "Study", Icon: Clock3 },
] as const;

const AI_NAV_LINK = { href: "/assistant", label: "Edith", Icon: Feather } as const;

export function AppShell({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);

  // Treat nested routes (e.g. /subjects/6) as belonging to their section tab.
  function isActive(href: string) {
    return pathname === href || pathname.startsWith(`${href}/`);
  }

  // Let Escape close the drawer/expanded rail, same as clicking the backdrop.
  useEffect(() => {
    if (!isOpen) return;
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setIsOpen(false);
    }
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  function handleLogout() {
    logout();
    router.replace("/login");
  }

  return (
    <div className={styles.shell}>
      {/* Mobile-only: the sidebar is off-canvas until opened, so this stays
          outside it as the only way to reach the toggle when closed. */}
      {!isOpen && (
        <button
          type="button"
          className={styles.mobileMenuButton}
          onClick={() => setIsOpen(true)}
          aria-label="Open navigation menu"
        >
          <Menu size={20} />
        </button>
      )}

      <aside
        className={`${styles.sidebar} ${isOpen ? styles.sidebarOpen : ""}`}
        aria-label="Primary navigation"
      >
        <div className={styles.sidebarHeader}>
          <div className={styles.logo}>
            <BrandMark />
          </div>

          <button
            type="button"
            className={styles.sidebarToggle}
            onClick={() => setIsOpen((prev) => !prev)}
            aria-expanded={isOpen}
            aria-label={isOpen ? "Collapse navigation menu" : "Expand navigation menu"}
          >
            {isOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className={styles.nav}>
          {(() => {
            const active = isActive(AI_NAV_LINK.href);
            const Icon = AI_NAV_LINK.Icon;
            return (
              <Link
                href={AI_NAV_LINK.href}
                className={`${styles.navLink} ${active ? styles.navLinkActive : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => setIsOpen(false)}
              >
                <Icon className={styles.navIcon} aria-hidden="true" size={20} />
                <span className={styles.navLabel}>{AI_NAV_LINK.label}</span>
              </Link>
            );
          })()}

          <div className={styles.navDivider} role="separator" />

          {NAV_LINKS.map(({ href, label, Icon }) => {
            const active = isActive(href);
            return (
              <Link
                key={href}
                href={href}
                className={`${styles.navLink} ${active ? styles.navLinkActive : ""}`}
                aria-current={active ? "page" : undefined}
                onClick={() => setIsOpen(false)}
              >
                <Icon className={styles.navIcon} aria-hidden="true" size={20} />
                <span className={styles.navLabel}>{label}</span>
              </Link>
            );
          })}
        </nav>

        <div className={styles.userArea}>
          {user && <span className={styles.userEmail}>{user.email}</span>}
          <button type="button" className={styles.logoutButton} onClick={handleLogout}>
            <LogOut className={styles.navIcon} aria-hidden="true" size={20} />
            <span className={styles.navLabel}>Log out</span>
          </button>
        </div>
      </aside>

      <button
        type="button"
        className={`${styles.backdrop} ${isOpen ? styles.backdropVisible : ""}`}
        aria-hidden="true"
        tabIndex={-1}
        onClick={() => setIsOpen(false)}
      />

      <main className={styles.main}>{children}</main>
    </div>
  );
}
