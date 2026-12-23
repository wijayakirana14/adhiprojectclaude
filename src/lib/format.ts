import type { JobStage, JobStatus, ProviderUsed } from "@/shared/contracts/api";

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${(n / 1024).toFixed(0)} KB`;
  return `${(n / 1_000_000).toFixed(1)} MB`;
}

/** 2531 -> "42:11", 3725 -> "1:02:05" */
export function formatClock(sec: number | null | undefined): string {
  if (sec === null || sec === undefined) return "—";
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  const pad = (x: number) => String(x).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${m}:${pad(s)}`;
}

/** 372 -> "6m 12s", 5520 -> "1h 32m" */
export function formatDuration(sec: number | null | undefined): string {
  if (sec === null || sec === undefined) return "—";
  if (sec >= 3600) return `${Math.floor(sec / 3600)}h ${Math.floor((sec % 3600) / 60)}m`;
  return `${Math.floor(sec / 60)}m ${String(Math.floor(sec % 60)).padStart(2, "0")}s`;
}

export function formatMinutes(sec: number | null | undefined): string | null {
  if (!sec) return null;
  return `${Math.max(1, Math.round(sec / 60))} min`;
}

function sameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** "Today", "Yesterday", "Dec 3" */
export function formatDay(iso: string, now = new Date()): string {
  const d = new Date(iso);
  if (sameDay(d, now)) return "Today";
  const y = new Date(now);
  y.setDate(now.getDate() - 1);
  if (sameDay(d, y)) return "Yesterday";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", ...(d.getFullYear() !== now.getFullYear() ? { year: "numeric" } : {}) });
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
}

/** Admin tables: "14:16" today, otherwise "Dec 7, 16:22". */
export function formatStamp(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const hm = d.toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
  if (sameDay(d, now)) return hm;
  return `${d.toLocaleDateString("en-US", { month: "short", day: "numeric" })}, ${hm}`;
}

export function formatRelative(iso: string, now = Date.now()): string {
  const diff = Math.max(0, now - new Date(iso).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)} min ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)} h ago`;
  if (diff < 172800) return "Yesterday";
  return formatDay(iso);
}

export function formatUsd(v: string | number): string {
  return `$${Number(v).toFixed(2)}`;
}

/** 49000 -> "Rp49.000" */
export function formatIdr(n: number): string {
  return `Rp${Math.round(n).toLocaleString("id-ID")}`;
}

/** Quota in admin tables: 5400 -> "1.5 h" */
export function formatHours(sec: number): string {
  return `${(sec / 3600).toLocaleString("en-US", { maximumFractionDigits: 1 })} h`;
}

export const STATUS_LABEL: Record<JobStatus, string> = {
  queued: "Queued",
  processing: "Processing",
  completed: "Completed",
  failed: "Failed",
};

export const STAGES: Array<{ key: JobStage; label: string; headline: string }> = [
  { key: "transcription", label: "Transcribing", headline: "Transcribing" },
  { key: "summary", label: "Summarizing", headline: "Summarizing" },
  { key: "action_items", label: "Finding action items", headline: "Finding action items" },
  { key: "mind_map", label: "Building mind map", headline: "Building mind map" },
];

export const STAGE_LABEL: Record<JobStage, string> = {
  transcription: "Transcription",
  summary: "Summary",
  action_items: "Action items",
  mind_map: "Mind map",
};

export const PROVIDER_LABEL: Record<ProviderUsed, string> = {
  PRIMARY: "Primary",
  FALLBACK: "Fallback",
  MIXED: "Mixed",
};

export function countWords(text: string): number {
  const m = text.trim().match(/\S+/g);
  return m ? m.length : 0;
}
