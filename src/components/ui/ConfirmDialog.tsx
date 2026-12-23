"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";
import { Alert } from "./Alert";
import { Button } from "./Button";

/** Native modal dialog: the browser traps focus, handles Escape and restores focus on close. */
export function ConfirmDialog({
  title,
  children,
  confirmLabel,
  cancelLabel,
  tone = "danger",
  busy,
  error,
  onConfirm,
  onClose,
}: {
  title: string;
  children: ReactNode;
  confirmLabel: string;
  cancelLabel: string;
  tone?: "danger" | "primary";
  busy: boolean;
  error: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={ref}
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-body`}
      // Keeps Escape from also closing the mobile drawer behind the dialog.
      onKeyDown={(e) => e.stopPropagation()}
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) onClose();
      }}
      className="m-auto w-[min(400px,calc(100vw-32px))] rounded-xl border border-border bg-surface p-6 text-foreground shadow-soft backdrop:bg-black/40"
    >
      <h2 id={`${id}-title`} className="text-[17px] font-semibold tracking-[-0.015em] text-ink">
        {title}
      </h2>
      <div id={`${id}-body`} className="mt-2 break-words text-sm leading-relaxed text-muted-foreground">
        {children}
      </div>
      {error && <Alert className="mt-4">{error}</Alert>}
      <div className="mt-6 flex justify-end gap-2">
        <Button variant="secondary" onClick={onClose} disabled={busy} autoFocus>
          {cancelLabel}
        </Button>
        <Button variant={tone} onClick={onConfirm} loading={busy}>
          {confirmLabel}
        </Button>
      </div>
    </dialog>
  );
}
