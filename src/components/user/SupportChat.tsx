"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { MessageCircle, SendHorizontal, X } from "lucide-react";
import { SUPPORT_MAX_LENGTH, type SupportView } from "@/shared/contracts/api";
import { ApiError } from "@/lib/api/client";
import { api } from "@/lib/api/endpoints";
import { useInterval } from "@/lib/hooks";
import { fill, useLocale } from "@/lib/i18n/locale-provider";
import { cn } from "@/lib/utils";
import { Alert } from "@/components/ui/Alert";
import { ChatMark } from "@/components/ui/Logo";
import { Spinner } from "@/components/ui/Spinner";

/** Help chat (PRD §4): the AI answers first; a person can take over from Telegram. */
export function SupportChat() {
  const { t } = useLocale();
  const s = t.support;
  const [view, setView] = useState<SupportView | null>(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const sending = useRef(false);
  const list = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLTextAreaElement>(null);
  const opener = useRef<HTMLButtonElement>(null);

  const load = useCallback(async () => {
    if (sending.current) return;
    try {
      const next = await api.support();
      // A poll that started before a send must not hide the message being sent.
      if (!sending.current) setView(next);
    } catch {
      // The chat is an extra: keep what is shown and try again on the next poll.
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);
  // Fast while the panel is open, slow otherwise so a reply still lights up the badge.
  useInterval(load, open ? 5000 : 60_000, !!view?.enabled);

  const count = view?.messages.length ?? 0;
  const unread = view?.unread ?? 0;

  useEffect(() => {
    if (open && unread > 0) void api.readSupport().then(() => setView((v) => v && { ...v, unread: 0 }), () => undefined);
  }, [open, unread]);

  useEffect(() => {
    if (open) list.current?.scrollTo({ top: list.current.scrollHeight });
  }, [open, count, pending]);

  useEffect(() => {
    if (open) field.current?.focus();
  }, [open]);

  if (!view?.enabled) return null;

  const close = () => {
    setOpen(false);
    opener.current?.focus();
  };

  const send = async () => {
    const message = draft.trim();
    if (!message || sending.current) return;
    sending.current = true;
    setPending(message);
    setDraft("");
    setError(null);
    try {
      setView(await api.sendSupport(message));
    } catch (e) {
      setDraft((current) => current || message);
      setError(e instanceof ApiError && e.code === "SUPPORT_LIMIT" ? s.limit : s.sendError);
    } finally {
      sending.current = false;
      setPending(null);
    }
  };

  const bubble = "max-w-[85%] whitespace-pre-wrap break-words rounded-lg px-3 py-2 text-[13px] leading-relaxed";
  const mine = "self-end bg-primary text-primary-foreground";

  return (
    <>
      <button
        ref={opener}
        type="button"
        onClick={() => (open ? close() : setOpen(true))}
        aria-expanded={open}
        aria-label={unread > 0 && !open ? fill(s.openUnread, { count: unread }) : s.open}
        title={s.title}
        className={cn(
          "fixed bottom-4 right-4 z-30 grid size-12 place-items-center rounded-full bg-primary text-primary-foreground shadow-[0_10px_28px_-10px_rgba(16,48,47,0.6)] transition-[filter] duration-150 hover:brightness-[1.08]",
          open && "max-sm:hidden",
        )}
      >
        {open ? <X className="size-5" aria-hidden /> : <MessageCircle className="size-5" aria-hidden />}
        {unread > 0 && !open && (
          <span aria-hidden className="tabular absolute -right-0.5 -top-0.5 grid h-5 min-w-5 place-items-center rounded-full bg-danger px-1 text-[11px] font-semibold text-white">
            {unread}
          </span>
        )}
      </button>

      {open && (
        <section
          role="dialog"
          aria-label={s.title}
          onKeyDown={(e) => e.key === "Escape" && close()}
          className="panel-in fixed inset-x-0 bottom-0 z-30 flex h-[min(560px,85dvh)] flex-col rounded-t-xl border border-border bg-surface shadow-[0_24px_60px_-24px_rgba(16,48,47,0.5)] sm:inset-x-auto sm:bottom-20 sm:right-4 sm:h-[min(520px,calc(100dvh-7rem))] sm:w-[360px] sm:rounded-xl"
        >
          <header className="flex items-center gap-3 border-b border-border px-4 py-3">
            <ChatMark />
            <div className="min-w-0 flex-1">
              <h2 className="text-[14px] font-semibold text-ink">{s.title}</h2>
              <p className="text-[12px] text-muted-foreground">{view.human ? s.withTeam : s.withAi}</p>
            </div>
            <button type="button" onClick={close} aria-label={s.close} className="grid size-8 shrink-0 place-items-center rounded-md text-muted-foreground hover:bg-muted sm:hidden">
              <X className="size-4" aria-hidden />
            </button>
          </header>

          <div ref={list} role="log" aria-live="polite" tabIndex={0} aria-label={s.messages} className="scroll-slim flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 py-3">
            <p className={cn(bubble, "self-start bg-muted text-foreground")}>{s.welcome}</p>
            {view.messages.map((m) => (
              <div key={m.id} className={cn("flex flex-col gap-0.5", m.sender === "USER" ? "items-end" : "items-start")}>
                {m.sender === "TEAM" && <span className="text-[11px] font-medium text-muted-foreground">{s.team}</span>}
                <p className={cn(bubble, m.sender === "USER" ? mine : "bg-muted text-foreground", m.sender === "TEAM" && "border border-primary/30")}>
                  {m.sender === "USER" && <span className="sr-only">{s.you}: </span>}
                  {m.body}
                </p>
              </div>
            ))}
            {pending && (
              <>
                <p className={cn(bubble, mine, "opacity-70")}>{pending}</p>
                <p className="flex items-center gap-2 text-[12px] text-muted-foreground">
                  <Spinner size={12} /> {view.human ? s.sending : s.thinking}
                </p>
              </>
            )}
            {view.human && !pending && <p className="py-1 text-center text-[12px] leading-relaxed text-muted-foreground">{s.handedOff}</p>}
          </div>

          <form
            className="border-t border-border p-3"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            {error && <Alert className="mb-2">{error}</Alert>}
            <div className="flex items-end gap-2">
              <textarea
                ref={field}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
                    e.preventDefault();
                    void send();
                  }
                }}
                rows={2}
                maxLength={SUPPORT_MAX_LENGTH}
                aria-label={s.placeholder}
                placeholder={s.placeholder}
                className="min-w-0 flex-1 resize-none rounded-md border border-border bg-background px-3 py-2 text-base text-ink placeholder:text-muted-foreground sm:text-[13px]"
              />
              <button
                type="submit"
                disabled={!draft.trim() || !!pending}
                aria-label={s.send}
                className="grid size-10 shrink-0 place-items-center rounded-md bg-primary text-primary-foreground hover:brightness-[1.08] disabled:opacity-50"
              >
                <SendHorizontal className="size-4" aria-hidden />
              </button>
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{s.notice}</p>
          </form>
        </section>
      )}
    </>
  );
}
