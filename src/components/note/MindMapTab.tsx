"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Maximize2, Minus, MousePointer2, Network, Plus } from "lucide-react";
import { useLocale } from "@/lib/i18n/locale-provider";
import { mindMapPng } from "@/lib/mindmap-image";
import { outlineToText, parseOutline } from "@/lib/note-export";
import { Spinner } from "@/components/ui/Spinner";
import { CopyButton } from "./CopyButton";
import { DownloadButton } from "./DownloadButton";

// Mid-tone branch colours from the Teal Treasury palette: readable on cream and on dark teal.
const PALETTE = ["#3f7d74", "#a8842f", "#a65a4c", "#5f7f4a", "#5d7590", "#8a7a3e"];
const ROOT = "#898447";

/** Markmap renders node labels as HTML, so any raw tag in model output is escaped
 *  to inert text before transformation (PRD §12). */
function neutralizeHtml(md: string): string {
  return md.replace(/</g, "&lt;");
}

type MarkmapInstance = { fit: () => Promise<void> | void; rescale: (scale: number) => Promise<void> | void; destroy: () => void };

export function MindMapTab({ title, markdown }: { title: string; markdown: string }) {
  const { t } = useLocale();
  const outline = useMemo(() => parseOutline(markdown, title), [markdown, title]);
  const svgRef = useRef<SVGSVGElement>(null);
  const mmRef = useRef<MarkmapInstance | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    if (!markdown.trim()) return;
    let cancelled = false;
    (async () => {
      try {
        const [{ Transformer }, { Markmap }] = await Promise.all([import("markmap-lib"), import("markmap-view")]);
        if (cancelled || !svgRef.current) return;
        const { root } = new Transformer().transform(neutralizeHtml(markdown));
        const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
        const mm = Markmap.create(
          svgRef.current,
          {
            duration: reduce ? 0 : 350,
            maxWidth: 280,
            paddingX: 12,
            spacingVertical: 10,
            spacingHorizontal: 90,
            autoFit: false,
            color: (node: { state?: { path?: string } }) => {
              const parts = node.state?.path?.split(".") ?? [];
              if (parts.length <= 1) return ROOT;
              return PALETTE[Number(parts[1]) % PALETTE.length] ?? PALETTE[0]!;
            },
          },
          root,
        );
        mmRef.current = mm as unknown as MarkmapInstance;
        await mm.fit();
        if (!cancelled) setStatus("ready");
      } catch {
        if (!cancelled) setStatus("error");
      }
    })();
    return () => {
      cancelled = true;
      mmRef.current?.destroy();
      mmRef.current = null;
    };
  }, [markdown]);

  if (!markdown.trim()) {
    return (
      <div className="mx-auto flex w-full max-w-[760px] flex-col items-center px-5 py-20 text-center">
        <span className="grid size-10 place-items-center rounded-full bg-muted text-muted-foreground">
          <Network className="size-5" aria-hidden />
        </span>
        <p className="mt-3 max-w-[320px] text-sm leading-relaxed text-muted-foreground">{t.mindMap.empty}</p>
      </div>
    );
  }

  const ctrl = "grid size-8 place-items-center rounded text-muted-foreground hover:bg-muted hover:text-foreground disabled:opacity-40";

  return (
    <div
      className="relative h-[calc(100dvh-210px)] min-h-[480px] w-full overflow-hidden bg-sidebar/40"
      style={{ backgroundImage: "radial-gradient(circle, var(--border) 1px, transparent 1px)", backgroundSize: "20px 20px" }}
    >
      <div className="markmap-host h-full w-full">
        <svg ref={svgRef} role="img" aria-label={t.mindMap.label} />
      </div>

      <div
        role="toolbar"
        aria-label={t.mindMap.controls}
        className="absolute bottom-4 left-4 flex items-center gap-1 rounded-md border border-border bg-background px-1 py-1 shadow-[0_1px_2px_rgba(0,0,0,.04)]"
      >
        <button type="button" aria-label={t.mindMap.zoomOut} className={ctrl} disabled={status !== "ready"} onClick={() => void mmRef.current?.rescale(0.8)}>
          <Minus className="size-3.5" />
        </button>
        <button type="button" aria-label={t.mindMap.zoomIn} className={ctrl} disabled={status !== "ready"} onClick={() => void mmRef.current?.rescale(1.25)}>
          <Plus className="size-3.5" />
        </button>
        <span className="mx-0.5 h-4 w-px bg-border" aria-hidden />
        <button type="button" aria-label={t.mindMap.fit} title={t.mindMap.fit} className={ctrl} disabled={status !== "ready"} onClick={() => void mmRef.current?.fit()}>
          <Maximize2 className="size-3.5" />
        </button>
      </div>

      <p className="pointer-events-none absolute bottom-5 right-4 hidden items-center gap-1.5 text-[11px] text-muted-foreground sm:flex">
        <MousePointer2 className="size-3" aria-hidden /> {t.mindMap.hint}
      </p>

      {status === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center gap-2 bg-background text-sm text-muted-foreground" role="status">
          <Spinner /> {t.mindMap.drawing}
        </div>
      )}
      {status === "error" && (
        <div className="absolute inset-0 flex items-center justify-center bg-background px-6 text-center text-sm text-danger" role="alert">
          {t.mindMap.error}
        </div>
      )}

      {/* Last, so it stays usable above the loading and error covers. */}
      <div className="absolute right-4 top-4 flex gap-2">
        <div className="rounded-md bg-background">
          <CopyButton text={outlineToText(outline)} label={t.mindMap.copy} />
        </div>
        <div className="rounded-md bg-background">
          <DownloadButton title={title} section={t.note.mindMap} label={t.mindMap.download} formats={[{ ext: "png", label: "PNG", create: () => mindMapPng(outline) }]} />
        </div>
      </div>
    </div>
  );
}
