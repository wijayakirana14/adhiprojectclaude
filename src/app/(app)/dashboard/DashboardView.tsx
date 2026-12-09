"use client";

import { useCallback, useState } from "react";
import { AppHeader } from "@/components/user/AppHeader";
import { Drawer } from "@/components/user/Drawer";
import { Dropzone } from "@/components/user/Dropzone";
import { NoteHistory } from "@/components/user/NoteHistory";

export function DashboardView() {
  const [open, setOpen] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader onMenu={() => setOpen(true)} menuOpen={open} />
      <div className="flex flex-1 items-stretch">
        <aside className="hidden w-[300px] flex-none border-r border-line bg-surface-2 px-3 py-6 lg:block">
          <div className="sticky top-[84px]">
            <NoteHistory />
          </div>
        </aside>
        <Drawer open={open} onClose={close} id="note-history" label="Note history">
          <NoteHistory onNavigate={close} />
        </Drawer>

        <main id="main" className="flex min-w-0 flex-1 flex-col gap-6 px-4 py-8 sm:px-8 lg:px-12 lg:py-10">
          <div className="flex max-w-[760px] flex-col gap-2 motion-safe:animate-enter">
            <h1 className="font-display text-[36px] font-medium leading-[1.05] tracking-[-0.035em] sm:text-[44px]">New note</h1>
            <p className="text-base leading-[1.6] text-ink-2">
              Upload a meeting recording. We&apos;ll email you when your notes are ready — you don&apos;t need to keep this page open.
            </p>
          </div>
          <Dropzone />
        </main>
      </div>
    </div>
  );
}
