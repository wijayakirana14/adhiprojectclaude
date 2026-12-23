"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FileAudio, FileText, ListChecks, Network, Sparkles, Upload, X } from "lucide-react";
import { ACCEPTED_EXTENSIONS, type BillingResponse } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { ApiError, uploadFile, type UploadHandle } from "@/lib/api/client";
import { formatBytes } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fill, useLocale } from "@/lib/i18n/locale-provider";
import { Alert } from "@/components/ui/Alert";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { useQuotaText } from "./useQuotaText";
import { useSession } from "./UserSession";

type Upload = { name: string; loaded: number; total: number };

function extOf(name: string) {
  const i = name.lastIndexOf(".");
  return i < 0 ? "" : name.slice(i).toLowerCase();
}

/** "andi.pratama@studio.id" -> "Andi" */
function nameFromEmail(email: string) {
  const local = email.split("@")[0] ?? "";
  const first = local.split(/[._+-]/)[0] ?? local;
  return first ? first.charAt(0).toUpperCase() + first.slice(1) : email;
}

export function UploadView() {
  const router = useRouter();
  const { t } = useLocale();
  const { me, refreshMe, bumpHistory } = useSession();
  const input = useRef<HTMLInputElement>(null);
  const handle = useRef<UploadHandle | null>(null);
  const depth = useRef(0);
  const [drag, setDrag] = useState(false);
  const [upload, setUpload] = useState<Upload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [quota, setQuota] = useState<BillingResponse | null>(null);
  const quotaText = useQuotaText();

  const aiReady = me.aiReady;
  const maxMb = Math.round(me.maxUploadSize / 1_048_576);
  const exhausted = quota?.availableSec === 0;
  const disabled = !aiReady || exhausted;
  const quotaTotal = quota ? quota.free.limitSec + quota.grants.filter((g) => g.status === "active" || (g.status === "used" && new Date(g.expiresAt) > new Date())).reduce((n, g) => n + g.quotaSec, 0) : 0;
  const usedPercent = quota ? Math.min(100, Math.max(0, Math.round((1 - quota.availableSec / quotaTotal) * 100))) : 0;
  const low = usedPercent >= 80;

  // Only informative: the server checks the quota on every upload.
  const loadQuota = useCallback(() => {
    api.billing().then(setQuota, () => undefined);
  }, []);
  useEffect(loadQuota, [loadQuota]);

  // A file dropped outside the zone must not navigate the tab away.
  useEffect(() => {
    const stop = (e: DragEvent) => e.preventDefault();
    window.addEventListener("dragover", stop);
    window.addEventListener("drop", stop);
    return () => {
      window.removeEventListener("dragover", stop);
      window.removeEventListener("drop", stop);
      handle.current?.abort();
    };
  }, []);

  // Warn before closing the tab mid-upload.
  useEffect(() => {
    if (!upload) return;
    const guard = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", guard);
    return () => window.removeEventListener("beforeunload", guard);
  }, [upload]);

  const start = (file: File) => {
    setError(null);
    const name = file.name;
    if (!(ACCEPTED_EXTENSIONS as readonly string[]).includes(extOf(name))) {
      setError(fill(t.upload.unsupported, { name }));
      return;
    }
    if (file.size > me.maxUploadSize) {
      setError(fill(t.upload.tooLarge, { name, size: formatBytes(file.size), max: maxMb }));
      return;
    }
    if (file.size === 0) {
      setError(fill(t.upload.empty, { name }));
      return;
    }

    setUpload({ name, loaded: 0, total: file.size });
    const h = uploadFile(file, (loaded, total) => setUpload({ name, loaded, total }));
    handle.current = h;
    h.promise
      .then(({ jobId }) => {
        bumpHistory();
        router.push(`/notes/${jobId}`);
      })
      .catch((e: unknown) => {
        setUpload(null);
        if (!(e instanceof ApiError)) return setError(t.upload.failed);
        switch (e.code) {
          case "ABORTED":
            return;
          case "AI_NOT_CONFIGURED":
            void refreshMe();
            return;
          case "UNSUPPORTED_FORMAT":
            return setError(fill(t.upload.unsupported, { name }));
          case "FILE_TOO_LARGE":
            return setError(fill(t.upload.tooLargeServer, { name, max: maxMb }));
          case "QUOTA_EXCEEDED":
            loadQuota();
            return setError(
              e.neededSec
                ? fill(t.upload.quotaExceeded, { name, needed: quotaText(Math.ceil(e.neededSec / 60) * 60), left: quotaText(e.availableSec ?? 0) })
                : t.upload.quotaEmptyHint,
            );
          case "QUEUE_UNAVAILABLE":
            return setError(t.upload.queueUnavailable);
          default:
            return setError(e.message || t.upload.failed);
        }
      })
      .finally(() => {
        handle.current = null;
      });
  };

  const onFiles = (files: FileList | null) => {
    if (!files || files.length === 0 || disabled || upload) return;
    if (files.length > 1) {
      setError(t.upload.oneAtATime);
      return;
    }
    start(files[0]!);
  };

  const pct = upload ? Math.floor((upload.loaded / Math.max(upload.total, 1)) * 100) : 0;
  const outputs = [
    { icon: FileText, text: t.upload.outputs.transcript },
    { icon: Sparkles, text: t.upload.outputs.summary },
    { icon: Network, text: t.upload.outputs.mindmap },
    { icon: ListChecks, text: t.upload.outputs.actions },
  ];

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-[760px] flex-col justify-center px-5 py-10 lg:min-h-dvh lg:px-8">
      <div className="mx-auto w-full max-w-[600px]">
        <div className="mb-6 text-center sm:text-left">
          <h1 className="text-[26px] font-medium leading-tight tracking-[-0.025em] text-ink sm:text-[30px]">
            {fill(t.upload.greeting, { name: nameFromEmail(me.user.email) })}
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t.upload.subtitle}</p>
        </div>

        {!aiReady && (
          <Alert tone="warn" title={t.upload.unavailableTitle} className="mb-3" live="status">
            {t.upload.unavailableHint}
          </Alert>
        )}

        {aiReady && exhausted && quota && !upload && (
          <Alert tone="warn" title={t.upload.quotaEmptyTitle} className="mb-3" live="status">
            {quota.reservedSec > 0 ? t.upload.quotaReservedHint : t.upload.quotaEmptyHint}
          </Alert>
        )}

        {upload ? (
          <div className="rounded-xl border border-border bg-sidebar p-5">
            <div className="flex items-start gap-3">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg border border-border bg-background">
                <FileAudio className="size-5 text-primary" aria-hidden />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-ink">{upload.name}</p>
                <p className="tabular mt-0.5 text-[12px] text-muted-foreground">
                  {pct >= 100
                    ? t.upload.finishing
                    : `${fill(t.upload.uploadingOf, { loaded: formatBytes(upload.loaded), total: formatBytes(upload.total) })} · ${pct}%`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handle.current?.abort()}
                aria-label={t.upload.cancelUpload}
                className="grid size-8 place-items-center rounded-md text-muted-foreground hover:bg-background hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            </div>

            <div
              role="progressbar"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={t.upload.progressLabel}
              className="mt-4 h-1 w-full overflow-hidden rounded-full bg-border"
            >
              <div className="h-full rounded-full bg-primary transition-[width] duration-200" style={{ width: `${pct}%` }} />
            </div>

            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-[12px] text-muted-foreground">
                <Spinner size={12} /> {t.upload.keepTabOpen}
              </p>
              <Button variant="ghost" size="sm" onClick={() => handle.current?.abort()}>
                {t.common.cancel}
              </Button>
            </div>
          </div>
        ) : (
          <div
            onDragEnter={(e) => {
              e.preventDefault();
              if (disabled) return;
              depth.current += 1;
              setDrag(true);
            }}
            onDragOver={(e) => {
              e.preventDefault();
              e.dataTransfer.dropEffect = disabled ? "none" : "copy";
            }}
            onDragLeave={() => {
              depth.current = Math.max(0, depth.current - 1);
              if (depth.current === 0) setDrag(false);
            }}
            onDrop={(e) => {
              e.preventDefault();
              depth.current = 0;
              setDrag(false);
              onFiles(e.dataTransfer.files);
            }}
            className={cn(
              "relative grid place-items-center rounded-xl border-[1.5px] border-dashed px-6 py-14 text-center transition-colors duration-150",
              disabled
                ? "border-border bg-muted/50"
                : drag
                  ? "border-accent bg-accent-soft"
                  : error
                    ? "border-danger/40 bg-sidebar"
                    : "border-border bg-sidebar hover:border-accent/50 hover:bg-accent-soft/40",
            )}
          >
            <input
              ref={input}
              id="file"
              type="file"
              accept=".mp3,.m4a,.wav,.mpeg,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav"
              className="sr-only"
              disabled={disabled}
              onChange={(e) => {
                onFiles(e.target.files);
                e.target.value = "";
              }}
            />
            <div className="flex flex-col items-center">
              <span
                className={cn(
                  "grid size-12 place-items-center rounded-full border border-border bg-background transition-transform duration-150",
                  drag && "scale-[1.04] border-accent/50",
                )}
              >
                <Upload className={cn("size-5", disabled ? "text-muted-foreground" : "text-primary")} aria-hidden />
              </span>
              <p className={cn("mt-4 text-[15px] font-medium", disabled ? "text-muted-foreground" : "text-ink")}>
                {drag ? (
                  t.upload.release
                ) : (
                  <>
                    <span className="hidden sm:inline">{t.upload.dropTitle}</span>
                    <span className="sm:hidden">{t.upload.dropTitleMobile}</span>
                  </>
                )}
              </p>
              {!disabled && !drag && (
                <p className="mt-1 text-sm text-muted-foreground">
                  <span className="hidden sm:inline">{t.upload.or} </span>
                  <button
                    type="button"
                    onClick={() => input.current?.click()}
                    className="font-medium text-primary underline underline-offset-4 hover:text-primary/80"
                  >
                    {t.upload.browseFiles}
                  </button>{" "}
                  {t.upload.fromDevice}
                </p>
              )}
              <p className="tabular mt-5 text-[12px] text-muted-foreground">{fill(t.upload.formatsLine, { size: maxMb })}</p>
            </div>
          </div>
        )}

        {error && (
          <Alert className="mt-3" live="alert">
            {error}
          </Alert>
        )}

        {quota && (
          <div className="mt-3">
            <div aria-hidden className="h-1.5 overflow-hidden rounded-full bg-border">
              <div className={`h-full rounded-full ${low ? "bg-danger" : "bg-primary"}`} style={{ width: `${usedPercent}%` }} />
            </div>
            <p className="tabular mt-2 flex flex-wrap items-center justify-between gap-x-4 gap-y-1 text-[13px] text-muted-foreground">
              <span>
                {fill(t.upload.quotaLeft, { time: quotaText(quota.availableSec) })}
                {low && !exhausted && <span className="font-medium text-ink"> · {t.upload.quotaLow}</span>}
              </span>
              <Link href="/billing" className="font-medium text-primary underline-offset-4 hover:underline">
                {t.upload.quotaLink}
              </Link>
            </p>
          </div>
        )}

        <div className="mt-8">
          <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-muted-foreground">{t.upload.outputsTitle}</p>
          <ul className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {outputs.map(({ icon: Icon, text: [title, desc] }) => (
              <li key={title} className="rounded-lg border border-border bg-surface px-3 py-2.5">
                <Icon className="size-4 text-accent" strokeWidth={1.7} aria-hidden />
                <p className="mt-2 text-[13px] font-medium text-ink">{title}</p>
                <p className="mt-0.5 text-[12px] leading-snug text-muted-foreground">{desc}</p>
              </li>
            ))}
          </ul>
        </div>

        <p className="mt-6 text-center text-[12px] leading-relaxed text-muted-foreground sm:text-left">{t.upload.privacyNote}</p>
      </div>
    </div>
  );
}
