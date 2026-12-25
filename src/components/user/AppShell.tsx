"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CreditCard, LogOut, Menu, Plus, Trash2, X } from "lucide-react";
import type { JobListItem } from "@/shared/contracts/api";
import { ApiError } from "@/lib/api/client";
import { api } from "@/lib/api/endpoints";
import { useInterval } from "@/lib/hooks";
import { cn } from "@/lib/utils";
import { homePath } from "@/lib/i18n/config";
import { fill, useLocale } from "@/lib/i18n/locale-provider";
import { PreferencesMenu } from "@/components/PreferencesMenu";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Logo } from "@/components/ui/Logo";
import { Spinner } from "@/components/ui/Spinner";
import { StatusBadge } from "./StatusBadge";
import { useSession } from "./UserSession";

/** Leads to the landing page; "New note" is the way back to the dashboard itself. */
function Brand({ onNavigate }: { onNavigate?: () => void }) {
  const { locale } = useLocale();
  return (
    <Link href={homePath(locale)} onClick={onNavigate} className="rounded-md px-1 py-1" aria-label="RecordCraft">
      <Logo size={24} />
    </Link>
  );
}

/** PRD §4: the user's notes, newest first, with status. Polls while a note is still running. */
function NoteList({ onNavigate }: { onNavigate?: () => void }) {
  const pathname = usePathname();
  const router = useRouter();
  const { historyVersion } = useSession();
  const { t, formatRelative, formatDuration } = useLocale();
  const [items, setItems] = useState<JobListItem[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState(false);
  const [target, setTarget] = useState<JobListItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const page = await api.listJobs(null, 25);
      setItems(page.items);
      setCursor(page.nextCursor);
      setError(false);
    } catch {
      setError(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load, historyVersion]);

  const anyActive = !!items?.some((i) => i.status === "queued" || i.status === "processing");
  useInterval(load, 8000, anyActive);

  const more = async () => {
    if (!cursor) return;
    setLoadingMore(true);
    try {
      const page = await api.listJobs(cursor, 25);
      setItems((prev) => [...(prev ?? []), ...page.items]);
      setCursor(page.nextCursor);
    } finally {
      setLoadingMore(false);
    }
  };

  const remove = async () => {
    if (!target) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await api.deleteJob(target.id);
    } catch (e) {
      // Already gone (deleted in another tab) counts as done.
      if (!(e instanceof ApiError && e.status === 404)) {
        setDeleteError(e instanceof ApiError && e.code === "NOTE_IN_PROGRESS" ? t.sidebar.deleteInProgress : t.sidebar.deleteFailed);
        setDeleting(false);
        return;
      }
    }
    const rest = (items ?? []).filter((i) => i.id !== target.id);
    setItems(rest);
    // The cursor is the last listed id, which may be the one just deleted.
    if (cursor) {
      setCursor(rest.at(-1)?.id ?? null);
      if (!rest.length) void load();
    }
    setDeleting(false);
    setTarget(null);
    if (pathname === `/notes/${target.id}`) router.replace("/dashboard");
  };

  return (
    <nav aria-label={t.sidebar.notesList} className="mt-1">
      <div className="flex items-center justify-between px-1 pb-1.5">
        <h2 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{t.sidebar.notes}</h2>
        {items && <span className="tabular text-[11px] text-muted-foreground">{items.length}{cursor ? "+" : ""}</span>}
      </div>

      {items === null && !error && (
        <p className="flex items-center gap-2 px-1 py-4 text-[13px] text-muted-foreground" role="status">
          <Spinner size={12} /> {t.common.loading}
        </p>
      )}

      {error && items === null && (
        <p className="px-1 py-4 text-[13px] text-danger">
          {t.sidebar.loadError}{" "}
          <button type="button" className="font-medium underline underline-offset-4" onClick={() => void load()}>
            {t.sidebar.retry}
          </button>
        </p>
      )}

      {items && items.length === 0 && <p className="px-1 py-6 text-[13px] leading-relaxed text-muted-foreground">{t.sidebar.empty}</p>}

      {items && items.length > 0 && (
        <ul className="flex flex-col gap-0.5">
          {items.map((note) => {
            const href = `/notes/${note.id}`;
            const active = pathname === href;
            const duration = formatDuration(note.audioDurationSec);
            return (
              <li key={note.id} className="relative">
                <Link
                  href={href}
                  onClick={onNavigate}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "group relative flex flex-col gap-1 rounded-md px-2.5 py-2 transition-colors duration-150",
                    active
                      ? "border border-border bg-surface shadow-[0_1px_2px_rgba(22,60,58,0.07)]"
                      : "border border-transparent hover:bg-surface/60",
                  )}
                >
                  {active && <span aria-hidden className="absolute inset-y-1.5 left-0 w-[2px] rounded-full bg-primary" />}
                  <span className="flex items-center justify-between gap-2">
                    <span className={cn("truncate text-[13px] leading-5 text-ink", active ? "font-semibold" : "font-medium")}>{note.title}</span>
                    <StatusBadge status={note.status} />
                  </span>
                  <span suppressHydrationWarning className="tabular text-[11px] text-muted-foreground">
                    {formatRelative(note.createdAt)}
                    {duration && ` · ${duration}`}
                  </span>
                </Link>
                {(note.status === "completed" || note.status === "failed") && (
                  <button
                    type="button"
                    onClick={() => {
                      setDeleteError(null);
                      setTarget(note);
                    }}
                    aria-label={fill(t.sidebar.deleteNote, { title: note.title })}
                    title={t.sidebar.deleteConfirm}
                    className="absolute bottom-0.5 right-1 grid size-8 place-items-center rounded-md text-muted-foreground transition-colors hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {cursor && (
        <button
          type="button"
          onClick={() => void more()}
          disabled={loadingMore}
          className="mt-2 flex h-8 w-full items-center justify-center gap-2 rounded-md text-[12px] font-medium text-muted-foreground hover:bg-surface/60 hover:text-ink disabled:opacity-60"
        >
          {loadingMore ? <Spinner size={12} /> : null}
          {t.sidebar.showOlder}
        </button>
      )}

      {target && (
        <ConfirmDialog
          title={t.sidebar.deleteTitle}
          confirmLabel={deleting ? t.sidebar.deleting : t.sidebar.deleteConfirm}
          cancelLabel={t.common.cancel}
          busy={deleting}
          error={deleteError}
          onConfirm={() => void remove()}
          onClose={() => setTarget(null)}
        >
          {fill(t.sidebar.deleteBody, { title: target.title })}
        </ConfirmDialog>
      )}
    </nav>
  );
}

function ProfileMenu({ placement = "up" }: { placement?: "up" | "down" }) {
  const { me, signOut } = useSession();
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const email = me.user.email;
  const initial = email.charAt(0).toUpperCase();

  useEffect(() => {
    if (!open) return;
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  return (
    <div className="relative shrink-0" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`${t.sidebar.profileMenu}: ${email}`}
        title={email}
        className={cn(
          "grid size-10 shrink-0 place-items-center rounded-full border border-primary/25 bg-primary/10 text-[14px] font-semibold text-primary transition-colors hover:bg-primary/20",
          open && "bg-primary/20",
        )}
      >
        {initial}
      </button>

      {open && (
        <div
          role="menu"
          aria-label={t.sidebar.profileMenu}
          className={cn(
            "panel-in absolute z-50 w-[248px] rounded-lg border border-border bg-surface p-1.5 text-foreground shadow-[0_16px_40px_-18px_rgba(16,48,47,0.45)]",
            placement === "up" ? "bottom-12 left-0" : "right-0 top-12",
          )}
        >
          <div className="px-2.5 pb-2 pt-2">
            <p className="text-[11px] text-muted-foreground">{t.sidebar.signedInAs}</p>
            <p className="truncate text-[13px] font-semibold text-ink">{email}</p>
          </div>
          <div className="my-1 border-t border-border" aria-hidden />
          <Link
            href="/billing"
            role="menuitem"
            onClick={() => setOpen(false)}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] text-foreground/85 transition-colors hover:bg-muted"
          >
            <CreditCard className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="min-w-0 flex-1 truncate">{t.sidebar.planBilling}</span>
          </Link>
          <button
            type="button"
            role="menuitem"
            onClick={() => void signOut()}
            className="flex w-full items-center gap-2 rounded-md px-2.5 py-2 text-left text-[13px] text-foreground/85 transition-colors hover:bg-muted"
          >
            <LogOut className="size-4 shrink-0 text-muted-foreground" aria-hidden />
            <span className="min-w-0 flex-1 truncate">{t.sidebar.logout}</span>
          </button>
        </div>
      )}
    </div>
  );
}

function SidebarContent({ showBrand = true, onNavigate }: { showBrand?: boolean; onNavigate?: () => void }) {
  const { t } = useLocale();
  const { signOut } = useSession();
  return (
    <div className="flex h-full flex-col">
      <div className="px-3 pt-4">
        {showBrand && <Brand onNavigate={onNavigate} />}
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="mt-4 flex h-9 w-full items-center justify-center gap-2 rounded-md bg-primary text-[13px] font-semibold text-primary-foreground transition-[filter] duration-150 hover:brightness-[1.08]"
        >
          <Plus className="size-4" aria-hidden />
          {t.sidebar.newNote}
        </Link>
      </div>

      <div className="scroll-slim mt-4 flex-1 overflow-y-auto px-3 pb-4">
        <NoteList onNavigate={onNavigate} />
      </div>

      <div className="border-t border-border px-3 py-2.5">
        <div className="flex items-center gap-2">
          <ProfileMenu />
          <span className="ms-auto shrink-0">
            <PreferencesMenu />
          </span>
          <button
            type="button"
            onClick={() => void signOut()}
            aria-label={t.sidebar.logout}
            title={t.sidebar.logout}
            className="grid size-10 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-surface hover:text-ink"
          >
            <LogOut className="size-[18px]" aria-hidden />
          </button>
        </div>
      </div>
    </div>
  );
}

/** Sidebar 260px on desktop, drawer on mobile (PRD §4). */
export function AppShell({ children }: { children: React.ReactNode }) {
  const { t } = useLocale();
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const drawer = useRef<HTMLDivElement>(null);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    drawer.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus();
    };
  }, [open]);

  return (
    <div className="flex min-h-dvh bg-background">
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] border-r border-border bg-sidebar lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile drawer: only mounted while open, so its links never take keyboard focus when hidden. */}
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={t.sidebar.notesList}>
          <button type="button" tabIndex={-1} aria-label={t.common.closeMenu} onClick={() => setOpen(false)} className="absolute inset-0 bg-black/40" />
          <div
            ref={drawer}
            tabIndex={-1}
            className="panel-in absolute inset-y-0 left-0 flex w-[min(280px,86vw)] flex-col border-r border-border bg-sidebar outline-none"
          >
            <div className="flex items-center justify-between px-3 pt-3">
              <Brand onNavigate={() => setOpen(false)} />
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label={t.common.closeMenu}
                className="grid size-9 place-items-center rounded-md text-muted-foreground hover:bg-background"
              >
                <X className="size-4" />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <SidebarContent showBrand={false} onNavigate={() => setOpen(false)} />
            </div>
          </div>
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex h-14 items-center gap-2 border-b border-border bg-background/90 px-3 backdrop-blur lg:hidden">
          <button
            type="button"
            onClick={() => setOpen(true)}
            aria-label={t.common.openMenu}
            aria-expanded={open}
            className="grid size-10 place-items-center rounded-md text-muted-foreground hover:bg-muted"
          >
            <Menu className="size-5" />
          </button>
          <Brand />
          <span className="ml-auto shrink-0">
            <PreferencesMenu placement="down" align="right" />
          </span>
          <ProfileMenu placement="down" />
        </header>
        <main id="main" className="min-w-0 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
