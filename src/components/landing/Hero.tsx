"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { FileText, ListChecks, Network, Sparkles } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { WordsRise } from "./Motion";
import { DeviceFrame, FloatCard, WorkspacePreview } from "./WorkspacePreview";

export function Hero({ signedIn }: { signedIn: boolean }) {
  const { t } = useLocale();
  const h = t.landing.hero;
  const reduced = useReducedMotion();
  const [wide, setWide] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 96%", "start 18%"] });
  const rotateX = useTransform(scrollYProgress, [0, 1], [wide ? 24 : 12, 0]);
  const scale = useTransform(scrollYProgress, [0, 1], [wide ? 0.9 : 0.96, 1]);
  const glowY = useTransform(scrollYProgress, [0, 1], ["0%", "30%"]);
  const glowScale = useTransform(scrollYProgress, [0, 1], [1, 1.25]);
  const floatAY = useTransform(scrollYProgress, [0, 1], [0, -70]);
  const floatARotate = useTransform(scrollYProgress, [0, 1], [0, -2]);
  const floatBY = useTransform(scrollYProgress, [0, 1], [0, -130]);
  const floatBRotate = useTransform(scrollYProgress, [0, 1], [0, 2]);

  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const strip = [FileText, Sparkles, Network, ListChecks];

  return (
    <section ref={ref} id="top" className="relative pb-4 pt-12 sm:pt-16">
      <span aria-hidden className="grid-field absolute inset-x-0 top-0 -z-10 h-[560px]" />

      <div className="wrap flex flex-col items-center text-center">
        <motion.p
          initial={reduced ? undefined : { opacity: 0, y: 10 }}
          animate={reduced ? undefined : { opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="eyebrow"
        >
          {h.eyebrow}
        </motion.p>

        <h1 className="display-1 mt-5 max-w-[880px] text-balance text-ink">
          <WordsRise key={h.title} text={h.title} goldWords={[h.goldWord]} once />
        </h1>

        <motion.p
          initial={reduced ? undefined : { opacity: 0, y: 14 }}
          animate={reduced ? undefined : { opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.35 }}
          className="mt-6 max-w-[560px] text-[17px] leading-[1.6] text-muted-foreground"
        >
          {h.lead}
        </motion.p>

        <motion.div
          initial={reduced ? undefined : { opacity: 0, y: 14 }}
          animate={reduced ? undefined : { opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.45 }}
          className="mt-7 flex flex-wrap items-center justify-center gap-2.5"
        >
          <Link
            href={signedIn ? "/dashboard" : "/login"}
            className="inline-flex h-11 items-center rounded-full bg-primary px-6 text-[14px] font-medium text-primary-foreground transition-[transform,box-shadow] duration-200 hover:-translate-y-px hover:shadow-[0_16px_32px_-18px_rgba(22,60,58,0.8)]"
          >
            {signedIn ? t.landing.nav.openDashboard : h.cta}
          </Link>
          <a
            href="#product"
            className="inline-flex h-11 items-center rounded-full border border-border bg-surface px-6 text-[14px] font-medium text-ink transition-colors duration-200 hover:border-ink/25"
          >
            {h.secondary}
          </a>
        </motion.div>
      </div>

      <motion.span
        aria-hidden
        className="pointer-events-none absolute left-1/2 top-[260px] -z-10 h-[640px] w-[min(1100px,120vw)] -translate-x-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_srgb,var(--accent)_22%,transparent),transparent_72%)]"
        style={reduced ? undefined : { y: glowY, scale: glowScale, transformOrigin: "center" }}
      />

      <div className="relative mx-auto mt-14 max-w-[1080px] px-5 sm:mt-16 sm:px-6">
        <motion.div
          style={reduced ? undefined : { rotateX, scale }}
          initial={reduced ? undefined : { opacity: 0, y: 140 }}
          animate={reduced ? undefined : { opacity: 1, y: 0 }}
          transition={{ duration: 1.3, ease: [0.16, 1, 0.3, 1], delay: 0.15 }}
          className="origin-bottom [perspective:1800px]"
        >
          <DeviceFrame>
            <WorkspacePreview className="h-[480px] sm:h-[540px]" />
          </DeviceFrame>
        </motion.div>

        <motion.div className="pointer-events-none absolute -right-2 top-24 hidden xl:block" style={reduced ? undefined : { y: floatAY, rotate: floatARotate }}>
          <motion.div
            animate={reduced ? undefined : { y: [0, -12, 0], rotate: [0, -1.2, 0] }}
            transition={{ duration: 4.5, ease: "easeInOut", repeat: Infinity }}
          >
            <FloatCard label={h.floatSummaryLabel} title={h.floatSummaryTitle} meta={h.floatSummaryMeta} icon={<Sparkles className="size-3" aria-hidden />} />
          </motion.div>
        </motion.div>

        <motion.div className="pointer-events-none absolute -left-6 bottom-16 hidden xl:block" style={reduced ? undefined : { y: floatBY, rotate: floatBRotate }}>
          <motion.div
            animate={reduced ? undefined : { y: [0, 10, 0], rotate: [0, 1.2, 0] }}
            transition={{ duration: 5.2, delay: 0.8, ease: "easeInOut", repeat: Infinity }}
          >
            <FloatCard label={h.floatActionsLabel} title={h.floatActionsTitle} meta={h.floatActionsMeta} icon={<ListChecks className="size-3" aria-hidden />} />
          </motion.div>
        </motion.div>
      </div>

      <div className="wrap mt-12 hidden items-center justify-center gap-8 text-[12px] text-muted-foreground sm:flex">
        {h.strip.map((label, i) => {
          const Icon = strip[i] ?? FileText;
          return (
            <span key={label} className="flex items-center gap-8">
              {i > 0 && <span className="h-3 w-px bg-border" aria-hidden />}
              <span className="flex items-center gap-1.5">
                <Icon className="size-3.5 text-accent" aria-hidden /> {label}
              </span>
            </span>
          );
        })}
      </div>
    </section>
  );
}
