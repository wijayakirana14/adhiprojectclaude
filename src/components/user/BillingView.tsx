"use client";

import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import {
  ArrowLeft,
  ArrowUpRight,
  AudioLines,
  ChevronRight,
  CreditCard,
  Database,
  Download,
  Info,
  Layers,
  Package,
  Plus,
  ReceiptText,
  Sparkles,
  UserRound,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocale } from "@/lib/i18n/locale-provider";
import { useSession } from "./UserSession";

/**
 * Plan & Billing, from the design. Billing is not part of the PRD yet, so this page only
 * shows interface status: it never invents a plan, price, invoice or usage figure.
 */
export function BillingView() {
  const { t } = useLocale();
  const { me } = useSession();
  const b = t.billing;
  const email = me.user.email;

  return (
    <div className="mx-auto w-full max-w-[1000px] px-5 py-8 lg:px-8 lg:py-10">
      <div className="flex items-center justify-between gap-4">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13px]">
          <Link href="/dashboard" className="text-muted-foreground transition-colors hover:text-ink">
            {b.breadcrumb}
          </Link>
          <ChevronRight className="size-3.5 text-muted-foreground" aria-hidden />
          <span aria-current="page" className="font-medium text-ink">
            {b.title}
          </span>
        </nav>
        <Link
          href="/dashboard"
          className="hidden items-center gap-1.5 rounded-md px-2 py-1 text-[13px] text-muted-foreground transition-colors hover:text-ink sm:inline-flex"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {b.back}
        </Link>
      </div>

      <header className="mt-8 flex flex-wrap items-end justify-between gap-4">
        <div>
          <Eyebrow>{b.eyebrow}</Eyebrow>
          <h1 className="mt-2 text-[34px] font-medium leading-none tracking-[-0.035em] text-ink sm:text-[42px]">{b.title}</h1>
          <p className="mt-3 text-[14px] text-muted-foreground">{b.description}</p>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-3 py-1 text-[12px] text-muted-foreground">
          <span className="size-1.5 rounded-full bg-accent" aria-hidden />
          {b.notConfigured}
        </span>
      </header>

      <section className="mt-8 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <BillingCard>
          <CardTop icon={Layers} label={b.currentPlan} primary />
          <h2 className="mt-5 text-[20px] font-medium tracking-[-0.02em] text-ink">{b.noPlan}</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{b.noPlanDescription}</p>
          <div className="my-5 border-t border-border" aria-hidden />
          <dl className="space-y-3 text-[13px]">
            <Row label={b.billingCycle} value={b.notAvailable} />
            <Row label={b.nextBilling} value={b.notAvailable} />
          </dl>
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <button
              type="button"
              disabled
              className="inline-flex h-10 items-center gap-2 rounded-lg bg-primary px-4 text-[14px] font-medium text-primary-foreground opacity-45"
            >
              {b.changePlan}
              <ArrowUpRight className="size-4" aria-hidden />
            </button>
            <span className="text-[12px] text-muted-foreground">{b.actionsUnavailable}</span>
          </div>
        </BillingCard>

        <BillingCard>
          <CardTop icon={UserRound} label={b.account} />
          <h2 className="mt-5 text-[20px] font-medium tracking-[-0.02em] text-ink">{b.accountTitle}</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{b.accountDescription}</p>
          <div className="mt-5 flex items-center gap-3 rounded-lg border border-border bg-muted/60 p-3.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-[14px] font-semibold text-primary-foreground">
              {email.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="text-[12px] text-muted-foreground">{t.sidebar.signedInAs}</p>
              <p className="truncate text-[13.5px] font-semibold text-ink">{email}</p>
            </div>
          </div>
        </BillingCard>
      </section>

      <Section eyebrow={b.usageEyebrow} title={b.usageTitle} description={b.usageDescription}>
        <div className="grid gap-4 sm:grid-cols-3">
          {[
            { icon: AudioLines, label: b.usageMeetings },
            { icon: Database, label: b.usageStorage },
            { icon: Sparkles, label: b.usageAi },
          ].map(({ icon: Icon, label }) => (
            <BillingCard key={label} className="p-5">
              <span className="grid size-9 place-items-center rounded-lg bg-muted text-ink">
                <Icon className="size-4" aria-hidden />
              </span>
              <p className="mt-4 text-[12.5px] text-muted-foreground">{label}</p>
              <p className="mt-1 text-[19px] font-medium tracking-[-0.02em] text-ink">{b.notAvailable}</p>
              <p className="mt-2 text-[11.5px] text-muted-foreground">{b.awaitingIntegration}</p>
            </BillingCard>
          ))}
        </div>
      </Section>

      <section className="mt-4 grid gap-4 lg:grid-cols-2">
        <BillingCard>
          <CardTop icon={CreditCard} label={b.paymentEyebrow} />
          <h2 className="mt-5 text-[20px] font-medium tracking-[-0.02em] text-ink">{b.paymentTitle}</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{b.paymentDescription}</p>
          <InlineEmpty icon={Wallet} title={b.paymentNone} body={b.paymentNoneDescription} />
          <button
            type="button"
            disabled
            className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg border border-border bg-surface px-3.5 text-[13.5px] text-ink opacity-50"
          >
            <Plus className="size-4" aria-hidden />
            {b.paymentAdd}
          </button>
        </BillingCard>

        <BillingCard>
          <CardTop icon={Package} label={b.plansEyebrow} />
          <h2 className="mt-5 text-[20px] font-medium tracking-[-0.02em] text-ink">{b.plansTitle}</h2>
          <p className="mt-2 text-[13.5px] leading-relaxed text-muted-foreground">{b.plansDescription}</p>
          <InlineEmpty icon={Layers} title={b.plansNone} body={b.plansNoneDescription} />
          <p className="mt-2 text-[12px] text-muted-foreground">{b.plansNote}</p>
        </BillingCard>
      </section>

      <Section
        eyebrow={b.historyEyebrow}
        title={b.historyTitle}
        description={b.historyDescription}
        action={
          <button type="button" disabled className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground opacity-60">
            <Download className="size-4" aria-hidden />
            {b.historyDownload}
          </button>
        }
      >
        <BillingCard className="flex flex-col items-center px-6 py-12 text-center">
          <span className="grid size-11 place-items-center rounded-xl bg-muted text-ink">
            <ReceiptText className="size-5" aria-hidden />
          </span>
          <h3 className="mt-4 text-[15px] font-semibold text-ink">{b.historyEmpty}</h3>
          <p className="mt-1.5 max-w-md text-[12.5px] leading-relaxed text-muted-foreground">{b.historyEmptyDescription}</p>
        </BillingCard>
      </Section>

      <p className="mt-6 flex items-start gap-2 text-[11.5px] leading-relaxed text-muted-foreground">
        <Info className="mt-px size-3.5 shrink-0" aria-hidden />
        {b.footnote}
      </p>
    </div>
  );
}

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">{children}</p>;
}

function BillingCard({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <article className={cn("rounded-xl border border-border bg-surface p-6 shadow-[0_18px_40px_-34px_rgba(16,48,47,0.35)]", className)}>
      {children}
    </article>
  );
}

function CardTop({ icon: Icon, label, primary }: { icon: LucideIcon; label: string; primary?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span
        className={cn(
          "grid size-10 place-items-center rounded-lg",
          primary ? "bg-primary text-primary-foreground" : "bg-muted text-ink",
        )}
      >
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <Eyebrow>{label}</Eyebrow>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className="font-medium text-ink">{value}</dd>
    </div>
  );
}

function InlineEmpty({ icon: Icon, title, body }: { icon: LucideIcon; title: string; body: string }) {
  return (
    <div className="mt-5 flex items-start gap-3 rounded-lg border border-border bg-muted/60 p-4">
      <Icon className="mt-0.5 size-4 shrink-0 text-muted-foreground" aria-hidden />
      <div>
        <p className="text-[13px] font-semibold text-ink">{title}</p>
        <p className="mt-0.5 text-[12px] leading-relaxed text-muted-foreground">{body}</p>
      </div>
    </div>
  );
}

function Section({
  eyebrow,
  title,
  description,
  action,
  children,
}: {
  eyebrow: string;
  title: string;
  description: string;
  action?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-12">
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div>
          <Eyebrow>{eyebrow}</Eyebrow>
          <h2 className="mt-2 text-[22px] font-medium tracking-[-0.025em] text-ink">{title}</h2>
          <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}
