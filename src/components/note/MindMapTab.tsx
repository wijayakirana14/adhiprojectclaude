"use client";

import { useEffect, useRef, useState } from "react";
import { Card } from "@/components/ui/Card";
import { IconFit, IconMinus, IconPlus } from "@/components/ui/Icons";
import { Spinner } from "@/components/ui/Spinner";

// Branch colours: deep tones that sit with the swap-pastels fields; no violet.
const PALETTE = ["#0F5257", "#B4532A", "#5F6B2E", "#A8445E", "#2F5D86", "#8A6A2F"];

/** Markmap renders node labels as HTML, so any raw tag in model output is escaped
 *  to inert text before transformation (PRD §12). */
function neutralizeHtml(md: string): string {
  return md.replace(/</g, "&lt;");
}

type MarkmapInstance = { fit: () => Promise<void> | void; rescale: (scale: number) => Promise<void> | void; destroy: () => void };

export function MindMapTab({ markdown }: { markdown: string }) {
  const svgRef = useRef<SVGSVGElement>(null);
  const mmRef = useRef<MarkmapInstance | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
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
              if (parts.length <= 1) return "#17181C";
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

  const ctrl =
    "flex size-10 cursor-pointer items-center justify-center rounded-lg text-ink transition-colors hover:bg-chip active:scale-95 disabled:opacity-40";

  if (!markdown.trim()) {
    return (
      <Card className="px-6 py-12 text-center text-[15px] text-subtle">No mind map was generated for this recording.</Card>
    );
  }

  return (
    <Card className="relative overflow-hidden">
      <div className="absolute right-3 top-3 z-10 flex gap-1 rounded-[8px] border border-line bg-surface p-1 shadow-sm" role="toolbar" aria-label="Mind map controls">
        <button type="button" aria-label="Zoom in" className={ctrl} disabled={status !== "ready"} onClick={() => void mmRef.current?.rescale(1.25)}>
          <IconPlus />
        </button>
        <button type="button" aria-label="Zoom out" className={ctrl} disabled={status !== "ready"} onClick={() => void mmRef.current?.rescale(0.8)}>
          <IconMinus />
        </button>
        <button type="button" aria-label="Fit to screen" className={ctrl} disabled={status !== "ready"} onClick={() => void mmRef.current?.fit()}>
          <IconFit />
        </button>
      </div>

      <div className="markmap-host h-[60vh] min-h-[420px] w-full sm:h-[560px]">
        <svg ref={svgRef} role="img" aria-label="Interactive mind map of the meeting" />
      </div>

      {status === "loading" && (
        <div className="absolute inset-0 flex items-center justify-center gap-2 bg-surface text-sm text-subtle" role="status">
          <Spinner /> Drawing mind map…
        </div>
      )}
      {status === "error" && (
        <div className="absolute inset-0 flex items-center justify-center bg-surface px-6 text-center text-sm text-err-pill" role="alert">
          The mind map couldn&apos;t be drawn. The other tabs still have everything.
        </div>
      )}

      <p className="border-t border-line px-4 py-2.5 text-[13px] text-subtle sm:px-5">
        Drag to pan, scroll or pinch to zoom, and click a node&apos;s dot to collapse or expand it.
      </p>
    </Card>
  );
}
