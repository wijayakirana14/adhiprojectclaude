"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ACCEPTED_EXTENSIONS } from "@/shared/contracts/api";
import { ApiError, uploadFile, type UploadHandle } from "@/lib/api/client";
import { formatBytes } from "@/lib/format";
import { Alert } from "@/components/ui/Alert";
import { IconMusic, IconUpload } from "@/components/ui/Icons";
import { cx } from "@/components/ui/cx";
import { useSession } from "./UserSession";

type Upload = { name: string; loaded: number; total: number };

function extOf(name: string) {
  const i = name.lastIndexOf(".");
  return i < 0 ? "" : name.slice(i).toLowerCase();
}

export function Dropzone() {
  const router = useRouter();
  const { me, refreshMe, bumpHistory } = useSession();
  const input = useRef<HTMLInputElement>(null);
  const handle = useRef<UploadHandle | null>(null);
  const depth = useRef(0);
  const [drag, setDrag] = useState(false);
  const [upload, setUpload] = useState<Upload | null>(null);
  const [error, setError] = useState<React.ReactNode | null>(null);

  const aiReady = me.aiReady;
  const maxMb = Math.round(me.maxUploadSize / 1_048_576);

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

  const start = (file: File) => {
    setError(null);
    const name = <strong className="font-medium">{file.name}</strong>;
    if (!(ACCEPTED_EXTENSIONS as readonly string[]).includes(extOf(file.name))) {
      setError(<>{name} isn&apos;t a supported format. Upload an MP3, M4A, WAV or MPEG file.</>);
      return;
    }
    if (file.size > me.maxUploadSize) {
      setError(<>{name} is {formatBytes(file.size)}. The limit is {maxMb} MB.</>);
      return;
    }
    if (file.size === 0) {
      setError(<>{name} is empty.</>);
      return;
    }

    setUpload({ name: file.name, loaded: 0, total: file.size });
    const h = uploadFile(file, (loaded, total) => setUpload({ name: file.name, loaded, total }));
    handle.current = h;
    h.promise
      .then(({ jobId }) => {
        bumpHistory();
        router.push(`/notes/${jobId}`);
      })
      .catch((e: unknown) => {
        setUpload(null);
        if (!(e instanceof ApiError)) return setError("The upload failed. Please try again.");
        switch (e.code) {
          case "ABORTED":
            return;
          case "AI_NOT_CONFIGURED":
            void refreshMe();
            return;
          case "UNSUPPORTED_FORMAT":
            return setError(<>{name} isn&apos;t a supported format. Upload an MP3, M4A, WAV or MPEG file.</>);
          case "FILE_TOO_LARGE":
            return setError(<>{name} is larger than {maxMb} MB.</>);
          case "QUEUE_UNAVAILABLE":
            return setError("Processing is temporarily unavailable, so the upload wasn't saved. Please try again in a few minutes.");
          default:
            return setError(e.message);
        }
      })
      .finally(() => {
        handle.current = null;
      });
  };

  const onFiles = (files: FileList | null) => {
    if (!files || files.length === 0 || !aiReady || upload) return;
    if (files.length > 1) {
      setError("Drop one recording at a time.");
      return;
    }
    start(files[0]!);
  };

  const pct = upload ? Math.floor((upload.loaded / Math.max(upload.total, 1)) * 100) : 0;
  const disabled = !aiReady;

  return (
    <div className="flex max-w-[760px] flex-col gap-6">
      {disabled && (
        <Alert tone="warn" title="Uploads are paused." live="status">
          Processing hasn&apos;t been set up for this service yet. Please check back later.
        </Alert>
      )}

      <div
        onDragEnter={(e) => {
          e.preventDefault();
          if (disabled || upload) return;
          depth.current += 1;
          setDrag(true);
        }}
        onDragOver={(e) => {
          e.preventDefault();
          e.dataTransfer.dropEffect = disabled || upload ? "none" : "copy";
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
        className={cx(
          "relative flex min-h-[300px] flex-col items-center justify-center gap-4 rounded-[20px] border-2 border-dashed px-6 py-10 text-center transition-[border-color,background-color] duration-150 sm:min-h-[340px]",
          drag ? "border-accent bg-accent-wash" : error ? "border-err-line bg-surface" : disabled ? "border-line-strong bg-surface-2" : "border-line-strong bg-surface hover:border-ink/40",
        )}
      >
        {upload ? (
          <div className="flex w-full max-w-[440px] flex-col gap-3 text-left">
            <div className="flex items-center gap-3">
              <div className="flex size-10 flex-none items-center justify-center rounded-[8px] bg-accent-soft text-accent">
                <IconMusic size={20} />
              </div>
              <div className="min-w-0 flex-1">
                <div className="truncate text-[15px] font-medium">{upload.name}</div>
                <div className="text-[13px] text-subtle">
                  {pct >= 100 ? "Finishing…" : `Uploading · ${formatBytes(upload.loaded)} of ${formatBytes(upload.total)}`}
                </div>
              </div>
              <span className="text-sm font-medium tabular-nums text-accent-ink">{pct}%</span>
            </div>
            <div
              role="progressbar"
              aria-label="Upload progress"
              aria-valuenow={pct}
              aria-valuemin={0}
              aria-valuemax={100}
              className="h-2 overflow-hidden rounded-full bg-line"
            >
              <div className="h-full rounded-full bg-accent transition-[width] duration-200" style={{ width: `${pct}%` }} />
            </div>
            <button
              type="button"
              onClick={() => handle.current?.abort()}
              className="min-h-11 cursor-pointer self-start py-2.5 text-sm text-muted underline underline-offset-2 hover:text-ink"
            >
              Cancel upload
            </button>
          </div>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <div
              className={cx(
                "flex size-14 items-center justify-center rounded-[20px] transition-colors",
                drag ? "bg-accent text-white" : disabled ? "bg-surface text-faint" : "bg-field-sky text-ink",
              )}
            >
              <IconUpload size={26} className={cx(drag && "motion-safe:-translate-y-0.5 transition-transform")} />
            </div>
            <div className={cx("font-display text-[22px] font-medium tracking-[-0.02em]", disabled ? "text-subtle" : "text-ink")}>
              {drag ? "Release to upload" : disabled ? "Uploads unavailable" : (
                <>
                  <span className="hidden sm:inline">Drop an audio file here</span>
                  <span className="sm:hidden">Upload an audio file</span>
                </>
              )}
            </div>
            {!disabled && !drag && (
              <div className="flex flex-col items-center gap-3">
                <span className="hidden text-sm text-subtle sm:inline">or</span>
                <label
                  htmlFor="file"
                  className="btn-motion inline-flex min-h-11 cursor-pointer items-center rounded-[8px] bg-accent px-6 text-base font-medium text-white hover:bg-accent-hover has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
                >
                  Choose file
                  <input
                    ref={input}
                    id="file"
                    type="file"
                    accept=".mp3,.m4a,.wav,.mpeg,audio/mpeg,audio/mp4,audio/x-m4a,audio/wav"
                    className="sr-only"
                    onChange={(e) => {
                      onFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
            )}
            <div className="text-[13px] text-subtle">MP3, M4A, WAV or MPEG · up to {maxMb} MB</div>
          </div>
        )}
      </div>

      {error && <Alert>{error}</Alert>}

      <div className="flex flex-col gap-3">
        <span className="text-[13px] font-medium text-subtle">Every recording gives you</span>
        <ul className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {[
            ["Transcript", "bg-field-sky", "Full text to copy"],
            ["Summary", "bg-field-sand", "Overview and decisions"],
            ["Mind map", "bg-field-sage", "Topics to explore"],
            ["Action items", "bg-field-peach", "A checklist that saves"],
          ].map(([t, bg, d]) => (
            <li key={t} className={cx("flex flex-col gap-0.5 rounded-[12px] border border-line px-4 py-3", bg)}>
              <span className="text-[15px] font-medium">{t}</span>
              <span className="text-[13px] text-muted">{d}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
