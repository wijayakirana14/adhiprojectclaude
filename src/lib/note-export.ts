// Plain-text versions of a note's outputs, for copying and downloading.
import type { ActionItem } from "@/shared/contracts/api";

export interface OutlineNode {
  text: string;
  children: OutlineNode[];
}

export function stripInline(s: string): string {
  return s
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/(\*\*|__)(?=\S)(.+?)\1/g, "$2")
    .replace(/\*(?=\S)([^*]+?)\*/g, "$1")
    .replace(/(^|[^\w])_(?=\S)([^_]+?)_(?!\w)/g, "$1$2")
    .replace(/`([^`]+)`/g, "$1")
    .replace(/\\([\\`*_{}[\]()#+\-.!>|~])/g, "$1");
}

/** Removes Markdown symbols so the text reads well in chat, email or a text editor. */
export function markdownToText(md: string): string {
  return md
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .filter((line) => !/^\s*(\|?\s*:?-{3,}:?\s*)+\|?\s*$/.test(line))
    .map((line) => stripInline(line.replace(/^\s{0,3}#{1,6}\s+/, "").replace(/^\s{0,3}>\s?/, "").replace(/^(\s*)[-*+]\s+/, "$1• ")).trimEnd())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** Headings rank above bullets; deeper indentation ranks lower. */
export function parseOutline(md: string, fallbackTitle: string): OutlineNode {
  const top: OutlineNode = { text: fallbackTitle, children: [] };
  const stack: Array<{ rank: number; node: OutlineNode }> = [{ rank: -1, node: top }];
  for (const line of md.replace(/\t/g, "  ").split(/\r?\n/)) {
    const heading = /^\s{0,3}(#{1,6})\s+(.+)$/.exec(line);
    const bullet = /^(\s*)(?:[-*+]|\d+[.)])\s+(.+)$/.exec(line);
    if (!heading && !bullet) continue;
    const rank = heading ? heading[1]!.length : 10 + bullet![1]!.length;
    const node: OutlineNode = { text: stripInline((heading ?? bullet)![2]!.trim()), children: [] };
    while (stack.at(-1)!.rank >= rank) stack.pop();
    stack.at(-1)!.node.children.push(node);
    stack.push({ rank, node });
  }
  return top.children.length === 1 ? top.children[0]! : top;
}

export function outlineToText(root: OutlineNode): string {
  const lines = [root.text];
  const walk = (nodes: OutlineNode[], depth: number) => {
    for (const node of nodes) {
      lines.push(`${"  ".repeat(depth)}• ${node.text}`);
      walk(node.children, depth + 1);
    }
  };
  walk(root.children, 0);
  return lines.join("\n");
}

export function actionItemsToText(items: ActionItem[], labels: { assignee: string; due: string }): string {
  return [...items]
    .sort((a, b) => a.position - b.position)
    .map((item) => {
      const details = [item.assignee && `${labels.assignee}: ${item.assignee}`, item.dueText && `${labels.due}: ${item.dueText}`].filter(Boolean);
      return `[${item.isDone ? "x" : " "}] ${item.text}${details.length ? ` (${details.join("; ")})` : ""}`;
    })
    .join("\n");
}

/** "Title - Section.ext" without characters that Windows, macOS or Android reject. */
export function exportFilename(title: string, section: string, ext: string): string {
  const clean = title.replace(/[\u0000-\u001f\u007f<>:"/\\|?*]+/g, " ").replace(/\s+/g, " ").replace(/^[\s.]+/, "").trim();
  const short = Array.from(clean).slice(0, 80).join("").trim();
  return `${short || "RecordCraft"} - ${section}.${ext}`;
}

export const textBlob = (text: string) => new Blob([`${text}\n`], { type: "text/plain;charset=utf-8" });

export function saveBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.append(a);
  a.click();
  a.remove();
  // Safari may still be reading the URL right after the click.
  setTimeout(() => URL.revokeObjectURL(url), 30_000);
}
