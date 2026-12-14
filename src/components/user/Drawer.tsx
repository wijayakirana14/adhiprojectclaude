"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { IconClose } from "@/components/ui/Icons";

/** Off-canvas panel for < lg screens (PRD §4: sidebar collapses into a drawer on mobile). */
export function Drawer({
  open,
  onClose,
  id,
  label,
  dark,
  children,
}: {
  open: boolean;
  onClose: () => void;
  id: string;
  label: string;
  dark?: boolean;
  children: ReactNode;
}) {
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const prev = document.activeElement as HTMLElement | null;
    panel.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
      prev?.focus();
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label={label} id={id}>
      <button type="button" aria-label="Close" tabIndex={-1} className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div
        ref={panel}
        tabIndex={-1}
        className={`absolute inset-y-0 left-0 flex w-[min(320px,86vw)] flex-col overflow-y-auto px-3 py-4 shadow-2xl outline-none motion-safe:animate-[enter_220ms_ease-out] ${
          dark ? "bg-night text-night-text" : "bg-surface"
        }`}
      >
        <div className="mb-2 flex justify-end">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close menu"
            className={`inline-flex size-11 cursor-pointer items-center justify-center rounded-lg ${dark ? "text-white hover:bg-night-2" : "text-ink hover:bg-chip"}`}
          >
            <IconClose size={20} />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
