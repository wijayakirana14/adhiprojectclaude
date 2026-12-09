"use client";

import Link from "next/link";
import { Logo } from "@/components/ui/Logo";
import { Button } from "@/components/ui/Button";
import { IconMenu } from "@/components/ui/Icons";
import { useSession } from "./UserSession";

export function AppHeader({ onMenu, menuOpen }: { onMenu?: () => void; menuOpen?: boolean }) {
  const { me, signOut } = useSession();
  return (
    <header className="sticky top-0 z-30 border-b border-line bg-canvas">
      <div className="flex items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <div className="flex items-center gap-2">
          {onMenu && (
            <button
              type="button"
              onClick={onMenu}
              aria-label="Open note history"
              aria-expanded={menuOpen}
              aria-controls="note-history"
              className="btn-motion -ml-1 inline-flex size-11 cursor-pointer items-center justify-center rounded-[8px] border border-line-strong text-ink lg:hidden"
            >
              <IconMenu size={20} />
            </button>
          )}
          <Link href="/dashboard" className="rounded-lg no-underline" aria-label="AI Notetaker — your notes">
            <Logo />
          </Link>
        </div>
        <div className="flex min-w-0 items-center gap-2 text-sm text-muted">
          <span className="hidden truncate sm:inline">{me.user.email}</span>
          <Button variant="secondary" size="sm" onClick={() => void signOut()}>
            Sign out
          </Button>
        </div>
      </div>
    </header>
  );
}
