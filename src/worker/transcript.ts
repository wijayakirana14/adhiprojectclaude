// Turns timed speech segments into readable paragraphs with a start time.
import type { Segment } from "../shared/ai/client";

export interface Paragraph {
  /** Whole seconds from the start of the recording. */
  start: number;
  text: string;
}

const TARGET_SECONDS = 45;
const MAX_SECONDS = 90;

const clean = (s: string) => s.replace(/\u0000/g, "").replace(/\s+/g, " ").trim();

/** Breaks at the first sentence end after 45 seconds, or at 90 seconds regardless. */
export function groupParagraphs(text: string, segments: Segment[] | null, offset: number): Paragraph[] {
  const paragraphs: Paragraph[] = [];
  let current: Paragraph | null = null;
  for (const segment of segments ?? []) {
    const part = clean(segment.text);
    if (!part) continue;
    const start = Math.floor(offset + segment.start);
    if (current) {
      const length = start - current.start;
      if (length >= MAX_SECONDS || (length >= TARGET_SECONDS && /[.?!…。？！]["')\]]?$/.test(current.text))) current = null;
    }
    if (current) current.text += ` ${part}`;
    else paragraphs.push((current = { start, text: part }));
  }
  if (paragraphs.length) return paragraphs;
  // No usable timing: the part is one paragraph that begins where the part begins.
  const whole = clean(text);
  return whole ? [{ start: offset, text: whole }] : [];
}
