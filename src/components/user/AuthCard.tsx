import type { ReactNode } from "react";
import { Logo } from "@/components/ui/Logo";

export function AuthCard({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center px-4 py-12">
      <div className="flex w-full max-w-[420px] flex-col gap-6 rounded-[20px] border border-line bg-surface px-6 py-9 shadow-pop motion-safe:animate-enter sm:px-8">
        <Logo />
        {children}
      </div>
      {footer && <p className="mt-5 max-w-[420px] text-center text-[13px] text-subtle">{footer}</p>}
    </main>
  );
}

export function AuthHeading({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col gap-2">
      <h1 className="font-display text-[26px] font-medium leading-tight">{title}</h1>
      {children && <p className="text-base leading-[1.55] text-muted">{children}</p>}
    </div>
  );
}

export function IconTile({ tone, children }: { tone: "warn" | "error"; children: ReactNode }) {
  return (
    <div className={`flex size-11 items-center justify-center rounded-xl ${tone === "warn" ? "bg-warn-soft text-warn" : "bg-err-soft text-err"}`}>
      {children}
    </div>
  );
}
