"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import type { JobDetail, JobStatusView } from "@/shared/contracts/api";
import { api } from "@/lib/api/endpoints";
import { ApiError } from "@/lib/api/client";
import { useInterval } from "@/lib/hooks";
import { AppHeader } from "@/components/user/AppHeader";
import { useSession } from "@/components/user/UserSession";
import { ButtonLink } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { IconBack } from "@/components/ui/Icons";
import { Spinner } from "@/components/ui/Spinner";
import { ProgressPanel } from "@/components/note/ProgressPanel";
import { ResultView } from "@/components/note/ResultView";

const POLL_MS = 4000; // PRD §11 frontend polling

type Load = { kind: "loading" } | { kind: "notFound" } | { kind: "error" } | { kind: "ready"; detail: JobDetail; live: JobStatusView };

function toLive(d: JobDetail): JobStatusView {
  const j = d.job;
  return { status: j.status, stage: j.stage, progress: j.progress, queuePosition: null, retryCount: j.retryCount, errorCode: j.errorCode, errorMessage: j.errorMessage };
}

export function NoteView({ jobId }: { jobId: string }) {
  const { bumpHistory } = useSession();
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
    if (state.kind === "ready") document.title = `${state.detail.job.title} · AI Notetaker`;
  }, [state]);

  const completed = state.kind === "ready" && state.live.status === "completed";

  return (
    <div className="flex min-h-dvh flex-col">
      <AppHeader />
      <main id="main" className={`mx-auto flex w-full flex-1 flex-col gap-5 px-4 pb-12 pt-6 sm:px-6 sm:pt-8 ${completed ? "max-w-[960px]" : "max-w-[760px]"}`}>
        <Link href="/dashboard" className="inline-flex min-h-11 items-center gap-1.5 self-start text-sm font-medium no-underline">
          <IconBack size={16} /> All notes
        </Link>

        {state.kind === "loading" && (
          <div className="flex items-center gap-2 py-10 text-sm text-subtle" role="status">
            <Spinner /> Loading note…
          </div>
        )}

        {state.kind === "notFound" && (
          <Card className="flex flex-col items-start gap-3 px-6 py-10 sm:px-8">
            <h1 className="font-display text-[28px] font-medium">Note not found</h1>
            <p className="text-base leading-[1.55] text-muted">This note doesn&apos;t exist, or it belongs to another account.</p>
            <ButtonLink href="/dashboard" className="mt-2 px-5 text-[15px]">
              Go to your notes
            </ButtonLink>
          </Card>
        )}

        {state.kind === "error" && (
          <Card className="flex flex-col items-start gap-3 px-6 py-10 sm:px-8">
            <h1 className="font-display text-2xl font-medium">Couldn&apos;t load this note</h1>
            <p className="text-[15px] text-muted">Check your connection and try again.</p>
            <button type="button" className="min-h-11 cursor-pointer font-medium text-accent" onClick={() => void loadFull()}>
              Try again
            </button>
          </Card>
        )}

        {state.kind === "ready" &&
          (completed ? <ResultView detail={state.detail} /> : <ProgressPanel job={state.detail.job} live={state.live} />)}
      </main>
    </div>
  );
}
