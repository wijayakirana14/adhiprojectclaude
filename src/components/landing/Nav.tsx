"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useSpring } from "motion/react";
import { ChevronDown, Menu, X } from "lucide-react";
import { homePath, pricingPath } from "@/lib/i18n/config";
import { useLocale } from "@/lib/i18n/locale-provider";
import { PreferencesMenu } from "@/components/PreferencesMenu";
import { Logo } from "@/components/ui/Logo";

export function LandingNav({ signedIn }: { signedIn: boolean }) {
  const { t, locale } = useLocale();
  const n = t.landing.nav;
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.3 });

  const links = [
    { label: n.product, href: "#product" },
    { label: n.features, href: "#features" },
    { label: n.workflow, href: "#workflow" },
    { label: n.pricing, href: pricingPath(locale) },
    { label: n.faq, href: "#faq" },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 18);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [open]);

  return (
    <header
      className={`sticky top-0 z-40 transition-[background-color,box-shadow,backdrop-filter] duration-300 ${
        scrolled || open ? "border-b border-border bg-background/85 backdrop-blur-xl" : "bg-transparent"
      }`}
    >
      <div className="wrap flex h-16 items-center gap-6">
        <Link href={homePath(locale)} aria-label="RecordCraft">
          <Logo size={28} />
        </Link>

        <nav aria-label={n.primary} className="hidden items-center gap-1 lg:flex">
          {links.map((l) => (
            <a
              key={l.href}
              href={l.href}
              className="flex items-center gap-1 rounded-md px-2.5 py-2 text-[14px] text-foreground/80 transition-colors hover:bg-foreground/5 hover:text-foreground"
            >
              {l.label}
            </a>
          ))}
        </nav>

        <div className="ml-auto flex items-center gap-1 sm:gap-2">
          <span className="hidden sm:block">
            <PreferencesMenu placement="down" align="right" />
          </span>
          {!signedIn && (
            <Link href="/login" className="hidden rounded-full px-3 py-2 text-[14px] text-foreground/80 transition-colors hover:text-foreground sm:block">
              {n.signIn}
            </Link>
          )}
          <Link
            href={signedIn ? "/dashboard" : "/login"}
            className="inline-flex h-9 items-center rounded-full bg-primary px-4 text-[13px] font-medium text-primary-foreground transition-[transform,box-shadow] duration-200 hover:-translate-y-px hover:shadow-[0_12px_24px_-14px_var(--primary)]"
          >
            {signedIn ? n.openDashboard : n.getStarted}
          </Link>
          <button
            type="button"
            aria-label={open ? t.common.closeMenu : t.common.openMenu}
            aria-expanded={open}
            onClick={() => setOpen((v) => !v)}
            className="grid size-10 place-items-center rounded-lg text-foreground lg:hidden"
          >
            {open ? <X className="size-5" /> : <Menu className="size-5" />}
          </button>
        </div>
      </div>

      <motion.span
        aria-hidden
        style={{ scaleX: reduced ? 1 : progress }}
        className="absolute inset-x-0 bottom-0 block h-[2px] origin-left bg-accent opacity-80"
      />

      {open && (
        <div className="border-b border-border bg-background lg:hidden">
          <nav aria-label={n.primary} className="wrap flex flex-col py-2">
            {links.map((l) => (
              <a
                key={l.href}
                href={l.href}
                onClick={() => setOpen(false)}
                className="flex items-center justify-between border-b border-border/70 py-3 text-[15px] text-ink"
              >
                {l.label}
                <ChevronDown className="size-4 -rotate-90 text-muted-foreground" />
              </a>
            ))}
            <Link href={signedIn ? "/dashboard" : "/login"} onClick={() => setOpen(false)} className="border-b border-border/70 py-3 text-[15px] text-ink">
              {signedIn ? n.openDashboard : n.signIn}
            </Link>
            <div className="py-2">
              <PreferencesMenu placement="up" />
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
