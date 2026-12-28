"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUp } from "lucide-react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { homePath } from "@/lib/i18n/config";
import { useLocale } from "@/lib/i18n/locale-provider";
import { cn } from "@/lib/utils";
import { Logo } from "@/components/ui/Logo";
import { WordsRise } from "./Motion";

export function CallToAction({ signedIn }: { signedIn: boolean }) {
  const { t } = useLocale();
  const c = t.landing.cta;
  const reduced = useReducedMotion();
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 98%", "start 45%"] });
  const scale = useTransform(scrollYProgress, [0, 1], [0.9, 1]);
  const radius = useTransform(scrollYProgress, [0, 1], [44, 10]);

  return (
    <section className="wrap pb-24">
      <motion.div
        ref={ref}
        initial={reduced ? undefined : { opacity: 0, y: 24 }}
        whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
        viewport={{ once: false, amount: 0.35 }}
        transition={{ duration: 0.85, ease: [0.16, 1, 0.3, 1] }}
        style={reduced ? undefined : { scale, borderRadius: radius }}
        className="on-deep relative origin-bottom overflow-hidden rounded-[10px] bg-deep px-6 py-16 text-center text-deep-ink sm:px-12 sm:py-20"
      >
        <span
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-0 h-[420px] w-[720px] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(137,132,71,0.35),transparent_72%)]"
        />
        <span
          aria-hidden
          className="pointer-events-none absolute -bottom-24 right-0 size-[320px] rounded-full bg-[radial-gradient(closest-side,rgba(201,211,184,0.16),transparent_70%)]"
        />
        <div className="relative">
          <p className="text-[11px] uppercase tracking-[0.1em] text-deep-muted">{c.eyebrow}</p>
          <h2 className="display-2 mx-auto mt-5 max-w-[560px] text-balance text-deep-ink">
            <WordsRise key={c.title} text={c.title} goldWords={[c.goldWord]} />
          </h2>
          <p className="mx-auto mt-5 max-w-[440px] text-[14.5px] leading-[1.7] text-deep-muted">{c.body}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
            <Link
              href={signedIn ? "/dashboard" : "/login"}
              className="inline-flex h-11 items-center gap-2 rounded-full bg-[#f5f3eb] px-6 text-[14px] font-medium text-[#163c3a] transition-transform duration-200 hover:-translate-y-px"
            >
              {signedIn ? t.landing.nav.openDashboard : c.primary}
              <ArrowRight className="size-4" aria-hidden />
            </Link>
            {!signedIn && (
              <Link
                href="/dashboard"
                className="inline-flex h-11 items-center rounded-full border border-white/15 px-6 text-[14px] text-deep-ink transition-colors hover:bg-white/5"
              >
                {c.secondary}
              </Link>
            )}
          </div>
        </div>
      </motion.div>
    </section>
  );
}

export function Footer() {
  const { t, locale, setLocale } = useLocale();
  const other = locale === "id" ? "en" : "id";
  const f = t.landing.footer;
  const reduced = useReducedMotion();
  const wordRef = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: wordRef, offset: ["start end", "end end"] });
  const wordY = useTransform(scrollYProgress, [0, 1], ["105%", "0%"]);
  const [year, setYear] = useState<number | null>(null);

  useEffect(() => setYear(new Date().getFullYear()), []);

  return (
    <footer className="border-t border-border pt-16">
      <div className="wrap">
        <div className={cn("grid gap-10 pb-14 sm:grid-cols-2", f.columns.length > 3 ? "lg:grid-cols-[1.4fr_repeat(4,1fr)]" : "lg:grid-cols-[1.4fr_repeat(3,1fr)]")}>
          <div>
            <Link href={homePath(locale)} aria-label="RecordCraft">
              <Logo size={28} />
            </Link>
            <p className="mt-4 max-w-[260px] text-[13px] leading-[1.7] text-muted-foreground">{f.tagline}</p>
          </div>

          {f.columns.map((col) => (
            <div key={col.title}>
              <p className="text-[11px] uppercase tracking-[0.08em] text-muted-foreground">{col.title}</p>
              <ul className="mt-3 space-y-2">
                {col.links.map(([label, href]) => (
                  <li key={label}>
                    <Link href={href ?? "/"} className="text-[13.5px] text-foreground/80 transition-colors hover:text-ink">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="flex flex-col gap-3 border-t border-border py-6 text-[11.5px] text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <span>© {year ?? ""} RecordCraft</span>
          {/* A plain link, so crawlers find the other language; the cookie is set first to avoid being sent back. */}
          <a href={homePath(other)} hrefLang={other} lang={other} onClick={() => setLocale(other)} className="underline-offset-4 hover:text-ink hover:underline">
            {other === "id" ? "Bahasa Indonesia" : "English"}
          </a>
          <span>{f.builtWith}</span>
        </div>
      </div>

      <div ref={wordRef} aria-hidden className="overflow-hidden px-4 pb-6">
        <motion.p
          style={reduced ? undefined : { y: wordY }}
          className="select-none text-center text-[clamp(52px,14vw,190px)] font-medium leading-[0.8] tracking-[-0.05em] text-ink/10"
        >
          RecordCraft
        </motion.p>
      </div>
    </footer>
  );
}

export function BackToTop() {
  const { t } = useLocale();
  const [show, setShow] = useState(false);
  const reduced = useReducedMotion();

  useEffect(() => {
    const onScroll = () => setShow(window.scrollY > 700);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <motion.button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: reduced ? "auto" : "smooth" })}
      aria-label={t.landing.backToTop}
      aria-hidden={!show}
      tabIndex={show ? 0 : -1}
      initial={false}
      animate={{ opacity: show ? 1 : 0, y: show ? 0 : 12 }}
      style={{ pointerEvents: show ? "auto" : "none" }}
      transition={{ duration: 0.2 }}
      className="fixed bottom-6 right-5 z-30 grid size-10 place-items-center rounded-full border border-border bg-surface text-ink shadow-soft transition-colors hover:border-ink/30 sm:right-8"
    >
      <ArrowUp className="size-4" aria-hidden />
    </motion.button>
  );
}
