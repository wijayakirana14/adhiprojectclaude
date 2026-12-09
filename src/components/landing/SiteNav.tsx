"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Logo } from "@/components/ui/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { IconClose, IconMenu } from "@/components/ui/Icons";

const LINKS = [
  { href: "#outputs", label: "Outputs" },
  { href: "#process", label: "Process" },
  { href: "#privacy", label: "Privacy" },
];

export const PRIMARY_ACTION = "Start your first note";

/** nav-centre: logo on the left line, plain nouns centred, Sign in and the one button on the right line.
 *  Fixed, opaque, a hairline from the first paint; no blur, shrink or hide. */
export function SiteNav() {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header className="fixed inset-x-0 top-0 z-50 border-b border-line bg-canvas">
      <div className="mx-auto grid h-14 max-w-[1440px] grid-cols-[1fr_auto] items-center gap-4 px-6 sm:h-[72px] lg:grid-cols-[1fr_auto_1fr] lg:px-20">
        <Link href="/" className="justify-self-start rounded-md no-underline" aria-label="AI Notetaker home">
          <Logo />
        </Link>

        <nav aria-label="Main" className="hidden items-center gap-9 lg:flex">
          {LINKS.map((l) => (
            <a key={l.href} href={l.href} className="link-bare text-[15px] font-medium text-ink hover:text-ink">
              {l.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center gap-2 justify-self-end sm:gap-5">
          <Link href="/login" className="link-bare hidden text-[15px] font-medium text-ink hover:text-ink lg:inline">
            Sign in
          </Link>
          <span className="hidden sm:inline-flex">
            <ButtonLink href="/login">{PRIMARY_ACTION}</ButtonLink>
          </span>
          <button
            type="button"
            className="btn-motion inline-flex size-11 cursor-pointer items-center justify-center rounded-[8px] border border-line-strong bg-canvas text-ink lg:hidden"
            aria-label={open ? "Close menu" : "Open menu"}
            aria-expanded={open}
            aria-controls="site-menu"
            onClick={() => setOpen((o) => !o)}
          >
            {open ? <IconClose size={20} /> : <IconMenu size={20} />}
          </button>
        </div>
      </div>

      {open && (
        <div
          id="site-menu"
          className="fixed inset-x-0 bottom-0 top-14 z-40 flex flex-col bg-canvas px-6 pb-8 sm:top-[72px] lg:hidden"
          onClick={() => setOpen(false)}
        >
          <nav aria-label="Menu" className="flex flex-col">
            {[...LINKS, { href: "/login", label: "Sign in" }].map((l) => (
              <a key={l.href} href={l.href} className="flex h-14 items-center border-b border-line text-[20px] font-medium text-ink no-underline hover:text-ink">
                {l.label}
              </a>
            ))}
          </nav>
          <ButtonLink href="/login" size="lg" block className="mt-auto">
            {PRIMARY_ACTION}
          </ButtonLink>
        </div>
      )}
    </header>
  );
}
