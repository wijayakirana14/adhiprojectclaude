"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, FileQuestion, WifiOff } from "lucide-react";
import type { JobDetail, JobStatusView } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
import { useInterval } from "@/lib/hooks";
import { useLocale } from "@/lib/i18n/locale-provider";
import { useSession } from "@/components/user/UserSession";
import { Spinner } from "@/components/ui/Spinner";
import { ProcessingView } from "@/components/note/ProcessingView";
import { ResultView } from "@/components/note/ResultView";

const POLL_MS = 4000; // PRD §11 frontend polling

type Load = { kind: "loading" } | { kind: "notFound" } | { kind: "error" } | { kind: "ready"; detail: JobDetail; live: JobStatusView };

function toLive(d: JobDetail): JobStatusView {
  const j = d.job;
  return { status: j.status, stage: j.stage, progress: j.progress, queuePosition: null, retryCount: j.retryCount, errorCode: j.errorCode, errorMessage: j.errorMessage };
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid min-h-[calc(100dvh-3.5rem)] place-items-center px-5 lg:min-h-dvh">
      <div className="max-w-[380px] text-center">{children}</div>
    </div>
  );
}

export function NoteView({ jobId }: { jobId: string }) {
  const { bumpHistory } = useSession();
  const { t } = useLocale();
  const [state, setState] = useState<Load>({ kind: "loading" });

  const loadFull = useCallback(async () => {
    try {
      const detail = await api.getJob(jobId);
      setState({ kind: "ready", detail, live: toLive(detail) });
      return detail;
    } catch (e) {
      setState(e instanceof ApiError && e.status === 404 ? { kind: "notFound" } : { kind: "error" });
      return null;
    }
  }, [jobId]);

  useEffect(() => {
    setState({ kind: "loading" });
    void loadFull().then(async (d) => {
      // Fetch queue position right away instead of waiting for the first poll.
      if (d && (d.job.status === "queued" || d.job.status === "processing")) {
        const live = await api.jobStatus(jobId).catch(() => null);
        if (live) setState((s) => (s.kind === "ready" ? { ...s, live } : s));
      }
    });
  }, [jobId, loadFull]);

  const active = state.kind === "ready" && (state.live.status === "queued" || state.live.status === "processing");

  useInterval(
    async () => {
      let live: JobStatusView;
      try {
        live = await api.jobStatus(jobId);
      } catch (e) {
        if (e instanceof ApiError && e.status === 404) setState({ kind: "notFound" });
        return; // transient: keep polling
      }
      if (live.status === "completed" || live.status === "failed") {
        bumpHistory();
        await loadFull();
      } else {
        setState((s) => (s.kind === "ready" ? { ...s, live } : s));
      }
    },
    POLL_MS,
    active,
  );

  useEffect(() => {
    if (state.kind === "ready") document.title = `${state.detail.job.title} · RecordCraft`;
  }, [state]);

  if (state.kind === "loading") {
    return (
      <Centered>
        <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground" role="status">
          <Spinner /> {t.note.loading}
        </p>
      </Centered>
    );
  }

  if (state.kind === "notFound") {
    return (
      <Centered>
        <span className="mx-auto grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
          <FileQuestion className="size-5" aria-hidden />
        </span>
        <h1 className="mt-3 text-[17px] font-semibold text-ink">{t.note.notFoundTitle}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.note.notFoundHint}</p>
        <Link href="/dashboard" className="mt-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-primary hover:underline">
          <ArrowLeft className="size-4" aria-hidden /> {t.common.backToDashboard}
        </Link>
      </Centered>
    );
  }

  if (state.kind === "error") {
    return (
      <Centered>
        <span className="mx-auto grid size-11 place-items-center rounded-full bg-muted text-muted-foreground">
          <WifiOff className="size-5" aria-hidden />
        </span>
        <h1 className="mt-3 text-[17px] font-semibold text-ink">{t.note.loadErrorTitle}</h1>
        <p className="mt-1 text-sm text-muted-foreground">{t.note.loadErrorHint}</p>
        <button type="button" className="mt-4 text-[13px] font-medium text-primary hover:underline" onClick={() => void loadFull()}>
          {t.common.tryAgain}
        </button>
      </Centered>
    );
  }

  return state.live.status === "completed" ? <ResultView detail={state.detail} /> : <ProcessingView job={state.detail.job} live={state.live} />;
}
