// The minutes ("notulen") layout shared by the page, the copied text and the downloads.
import type { ActionItem } from "@/shared/contracts/api";
import { markdownToText } from "./note-export";

export interface DocumentHeader {
  heading: string;
  title: string;
  rows: Array<[label: string, value: string]>;
}

export interface TaskLabels {
  number: string;
  task: string;
  assignee: string;
  due: string;
  status: string;
  done: string;
  open: string;
  none: string;
}

export interface FollowUp {
  heading: string;
  items: ActionItem[];
  labels: TaskLabels;
}

export interface TranscriptParagraph {
  time: string | null;
  text: string;
}

const letter = (index: number) => String.fromCharCode(65 + (index % 26));

const headingLevel = (line: string) => /^\s{0,3}(#{1,6})\s+\S/.exec(line)?.[1]!.length ?? 0;

const headingText = (line: string) =>
  line
    .replace(/^\s{0,3}#{1,6}\s+/, "")
    .replace(/\s+#+\s*$/, "")
    .replace(/^(\*\*|__)(.+)\1$/, "$2")
    .replace(/^(?:\d{1,2}|[A-Z])[.)]\s+/, "")
    .replace(/:\s*$/, "")
    .trim();

/** Letters the main sections (A, B, C) and numbers their top-level bullets. */
export function toMinutes(md: string): { markdown: string; sections: number } {
  const lines = md.replace(/\r\n?/g, "\n").replace(/\t/g, "    ").split("\n");
  let levels = lines.map(headingLevel).filter(Boolean);
  const first = lines.findIndex((l) => l.trim());
  // A single "#" on the first line repeats the title, which the header already shows.
  if (levels.length > 1 && headingLevel(lines[first]!) === 1 && levels.filter((l) => l === 1).length === 1) {
    lines.splice(first, 1);
    levels = levels.slice(1);
  }
  const top = Math.min(...levels);
  let sections = 0;
  let count = 0;
  let previousBlank = true;
  const out = lines.map((line) => {
    const afterBlank = previousBlank;
    previousBlank = !line.trim();
    if (previousBlank) return "";
    const level = headingLevel(line);
    if (level) {
      count = 0;
      return level === top ? `## ${letter(sections++)}. ${headingText(line)}` : `### ${headingText(line)}`;
    }
    const bullet = /^ ?[-*+]\s+(.+)$/.exec(line);
    if (bullet) return `${++count}. ${bullet[1]}`;
    if (count && /^\s{2,}/.test(line)) return `  ${line}`;
    if (afterBlank) count = 0;
    return line;
  });
  return { markdown: out.join("\n").trim(), sections };
}

export function followUpHeading(sections: number, label: string): string {
  return sections ? `${letter(sections)}. ${label}` : label;
}

export const sortItems = (items: ActionItem[]) => [...items].sort((a, b) => a.position - b.position);

export function formatTimestamp(seconds: number): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  const h = Math.floor(seconds / 3600);
  const rest = `${pad(Math.floor((seconds % 3600) / 60))}:${pad(Math.floor(seconds % 60))}`;
  return h ? `${pad(h)}:${rest}` : rest;
}

/** Times are shown only when there is exactly one per paragraph; older notes have none. */
export function transcriptParagraphs(text: string, starts: number[]): TranscriptParagraph[] {
  const paragraphs = text.split(/\n{2,}/).filter((p) => p.trim());
  const timed = starts.length === paragraphs.length;
  return paragraphs.map((p, i) => ({ time: timed ? formatTimestamp(starts[i]!) : null, text: p }));
}

function headerText({ heading, title, rows }: DocumentHeader): string {
  return [heading.toUpperCase(), title, "", ...rows.map(([label, value]) => `${label}: ${value}`)].join("\n").trim();
}

export function minutesText(header: DocumentHeader, markdown: string, followUp: FollowUp): string {
  const { labels } = followUp;
  const tasks = sortItems(followUp.items).map((item, i) => {
    const details = [
      `${labels.assignee}: ${item.assignee ?? "-"}`,
      `${labels.due}: ${item.dueText ?? "-"}`,
      `${labels.status}: ${item.isDone ? labels.done : labels.open}`,
    ];
    return `${i + 1}. ${item.text}\n   ${details.join(" | ")}`;
  });
  return [headerText(header), markdownToText(markdown), `${followUp.heading}\n${tasks.join("\n") || labels.none}`].filter(Boolean).join("\n\n");
}

export function transcriptText(header: DocumentHeader, paragraphs: TranscriptParagraph[]): string {
  return [headerText(header), ...paragraphs.map((p) => (p.time ? `[${p.time}] ${p.text}` : p.text))].join("\n\n");
}

export function checklistText(header: DocumentHeader, checklist: string): string {
  return `${headerText(header)}\n\n${checklist}`;
}
