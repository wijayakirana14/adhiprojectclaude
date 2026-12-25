"use client";

import { Fragment, useRef } from "react";
import {
  motion,
  useInView,
  useReducedMotion,
  useScroll,
  useTransform,
} from "motion/react";

/**
 * Entrance reveal. Bidirectional by default: it plays when the element enters
 * the viewport and reverses back to its initial state when the element leaves,
 * so scrolling up restores the previous visual state and scrolling down again
 * replays the entrance. Pass `once` only for elements that must stay revealed.
 */
export function Reveal({
  children,
  delay = 0,
  y = 26,
  className,
  once = false,
}: {
  children: React.ReactNode;
  delay?: number;
  y?: number;
  className?: string;
  once?: boolean;
}) {
  const reduced = useReducedMotion();

  return (
    <motion.div
      className={className}
      initial={reduced ? undefined : { opacity: 0, y }}
      whileInView={reduced ? undefined : { opacity: 1, y: 0 }}
      viewport={{ once, margin: "0px 0px -12% 0px" }}
      transition={{ duration: 0.85, delay, ease: [0.16, 1, 0.3, 1] }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Word-by-word rise from a line mask. Reversible by default: words sink back
 * when the block leaves the viewport and rise again on return. Pass `once`
 * for page-load intros that are not scroll triggers.
 */
export function WordsRise({
  text,
  className,
  goldWords = [],
  once = false,
}: {
  text: string;
  className?: string;
  goldWords?: string[];
  once?: boolean;
}) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once, amount: 0.5 });
  const words = text.split(" ");

  return (
    <span ref={ref} className={className}>
      {words.map((word, i) => {
        const clean = word.replace(/[^\p{L}\p{N}]/gu, "");
        const gold = goldWords.includes(clean);
        return (
          <Fragment key={`${word}-${i}`}>
            <span className="inline-block overflow-hidden pb-[0.08em] align-top">
              <motion.span
                className="inline-block"
                initial={false}
                animate={
                  reduced
                    ? { y: 0, rotate: 0 }
                    : inView
                      ? { y: 0, rotate: 0 }
                      : { y: "118%", rotate: 2 }
                }
                transition={{ duration: 1.05, delay: 0.06 * i, ease: [0.16, 1, 0.3, 1] }}
              >
                <span className={gold ? "gold" : undefined}>{word}</span>
              </motion.span>
            </span>
            {/* A real space, not a margin: search engines read the rendered text. */}
            {i < words.length - 1 && " "}
          </Fragment>
        );
      })}
    </span>
  );
}

/**
 * Scroll-linked line: scaleY follows scroll progress from 0 to 1 and back,
 * tied to this element's own position on the page.
 */
export function ScrollGrowLine({ className }: { className?: string }) {
  const reduced = useReducedMotion();
  const ref = useRef<HTMLSpanElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 85%", "end 65%"],
  });
  const scaleY = useTransform(scrollYProgress, [0, 1], [0, 1]);

  return (
    <motion.span
      ref={ref}
      aria-hidden
      style={reduced ? undefined : { scaleY, transformOrigin: "top" }}
      className={className}
    />
  );
}
