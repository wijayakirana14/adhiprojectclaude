import { createElement, type CSSProperties } from "react";

/** An h1/h2 whose words rise once out of their masks (motion.md, the hero's entrance). */
export function EnterTitle({ as = "h1", text, className, id }: { as?: "h1" | "h2"; text: string; className?: string; id?: string }) {
  const words = text.split(" ");
  return createElement(
    as,
    { className, id, "aria-label": text },
    words.map((w, i) => (
      <span key={i} aria-hidden="true">
        <span className="enter-word">
          <span style={{ "--w": i } as CSSProperties}>{w}</span>
        </span>
        {i < words.length - 1 ? " " : ""}
      </span>
    )),
  );
}
