"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft, ArrowUpRight, Check, ChevronRight, Layers, ReceiptText, UserRound } from "lucide-react";
import type { BillingResponse, GrantView, PlanCode } from "@/shared/contracts/api";
import { FREE_QUOTA_SEC, PLAN_CODES, PLANS } from "@/shared/billing/plans";
import { api } from "@/lib/api/endpoints";
import { formatIdr } from "@/lib/format";
import { cn } from "@/lib/utils";
import { fill, useLocale } from "@/lib/i18n/locale-provider";
import { Alert } from "@/components/ui/Alert";
import { buttonClass } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { useQuotaText } from "./useQuotaText";
import { useSession } from "./UserSession";

const DATE = { day: "numeric", month: "long", year: "numeric" } as const;

export function BillingView() {
  const { t, formatDate } = useLocale();
  const { me } = useSession();
  const quotaText = useQuotaText();
  const [data, setData] = useState<BillingResponse | null>(null);
  const [failed, setFailed] = useState(false);
  const b = t.billing;
  const email = me.user.email;

  const load = useCallback(async () => {
    setFailed(false);
    try {
      setData(await api.billing());
    } catch {
      setFailed(true);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const active = data?.grants.filter((g) => g.status === "active") ?? [];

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

      <header className="mt-8">
        <Eyebrow>{b.eyebrow}</Eyebrow>
        <h1 className="mt-2 text-[34px] font-medium leading-none tracking-[-0.035em] text-ink sm:text-[42px]">{b.title}</h1>
        <p className="mt-3 text-[14px] text-muted-foreground">{b.description}</p>
      </header>

      {failed && (
        <Alert className="mt-8">
          {b.loadError}{" "}
          <button type="button" className="font-medium underline underline-offset-4" onClick={() => void load()}>
            {t.common.tryAgain}
          </button>
        </Alert>
      )}

      <section className="mt-8 grid gap-4 lg:grid-cols-[1.6fr_1fr]">
        <BillingCard>
          <CardTop icon={Layers} label={b.quotaTitle} primary />
          {data ? (
            <>
              <p className="tabular mt-5 text-[28px] font-medium leading-tight tracking-[-0.025em] text-ink">{quotaText(data.availableSec)}</p>
              <p className="mt-1 text-[13.5px] text-muted-foreground">{b.quotaLeft}</p>
              {data.reservedSec > 0 && <p className="mt-1 text-[12.5px] text-muted-foreground">{fill(b.reserved, { time: quotaText(data.reservedSec) })}</p>}
              <div className="my-5 border-t border-border" aria-hidden />
              <ul className="space-y-5">
                {active.map((g) => (
                  <Meter
                    key={g.id}
                    name={b.plans[g.plan].name}
                    used={g.usedSec}
                    limit={g.quotaSec}
                    note={fill(b.validUntil, { date: formatDate(g.expiresAt, DATE) })}
                  />
                ))}
                <Meter name={b.plans.FREE.name} used={data.free.usedSec} limit={data.free.limitSec} note={fill(b.resetsOn, { date: formatDate(data.free.resetsAt, DATE) })} />
              </ul>
            </>
          ) : (
            !failed && (
              <p className="mt-6 flex items-center gap-2 text-sm text-muted-foreground" role="status">
                <Spinner /> {t.common.loading}
              </p>
            )
          )}
        </BillingCard>

        <BillingCard>
          <CardTop icon={UserRound} label={b.account} />
          <div className="mt-5 flex items-center gap-3 rounded-lg border border-border bg-muted/60 p-3.5">
            <span className="grid size-9 shrink-0 place-items-center rounded-full bg-primary text-[14px] font-semibold text-primary-foreground">
              {email.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0">
              <p className="text-[12px] text-muted-foreground">{t.sidebar.signedInAs}</p>
              <p className="truncate text-[13.5px] font-semibold text-ink">{email}</p>
            </div>
          </div>
          <ul className="mt-5 space-y-2.5 text-[13px] leading-relaxed text-muted-foreground">
            {b.rules.map((rule) => (
              <li key={rule} className="flex gap-2">
                <Check className="mt-1 size-3.5 shrink-0 text-accent" aria-hidden />
                {rule}
              </li>
            ))}
          </ul>
        </BillingCard>
      </section>

      <Section eyebrow={b.plansEyebrow} title={b.plansTitle} description={b.plansDescription}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <PlanCard name={b.plans.FREE.name} text={b.plans.FREE.text} price={formatIdr(0)} period={b.perMonth} quota={fill(b.quotaOf, { time: quotaText(FREE_QUOTA_SEC) })}>
            <p className="text-[12.5px] text-muted-foreground">{b.freeIncluded}</p>
          </PlanCard>
          {PLAN_CODES.map((code) => (
            <PlanCard
              key={code}
              name={b.plans[code].name}
              text={b.plans[code].text}
              price={formatIdr(PLANS[code].priceIdr)}
              period={fill(b.forDays, { days: PLANS[code].days })}
              quota={fill(b.quotaOf, { time: quotaText(PLANS[code].quotaSec) })}
              perHour={fill(b.perHour, { price: formatIdr((PLANS[code].priceIdr * 3600) / PLANS[code].quotaSec) })}
            >
              <BuyLink contact={data?.contact ?? null} name={b.plans[code].name} />
            </PlanCard>
          ))}
        </div>
        {data && <p className="mt-4 text-[13px] leading-relaxed text-muted-foreground">{data.contact ? b.howToBuy : b.salesClosed}</p>}
      </Section>

      <Section eyebrow={b.historyEyebrow} title={b.historyTitle} description={b.historyDescription}>
        {data && data.grants.length > 0 ? (
          <History grants={data.grants} />
        ) : data ? (
          <BillingCard className="flex flex-col items-center px-6 py-10 text-center">
            <span className="grid size-11 place-items-center rounded-xl bg-muted text-ink">
              <ReceiptText className="size-5" aria-hidden />
            </span>
            <p className="mt-4 text-[14px] text-muted-foreground">{b.historyEmpty}</p>
          </BillingCard>
        ) : null}
      </Section>
    </div>
  );
}

function Meter({ name, used, limit, note }: { name: string; used: number; limit: number; note: string }) {
  const { t } = useLocale();
  const quotaText = useQuotaText();
  const percent = Math.min(100, Math.round((used / limit) * 100));
  const label = fill(t.billing.usedOf, { used: quotaText(used), limit: quotaText(limit) });
  return (
    <li>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
        <span className="text-[13.5px] font-semibold text-ink">{name}</span>
        <span className="tabular text-[12.5px] text-muted-foreground">{label}</span>
      </div>
      <div role="progressbar" aria-label={`${name}: ${label}`} aria-valuenow={percent} aria-valuemin={0} aria-valuemax={100} className="mt-2 h-1.5 overflow-hidden rounded-full bg-border">
        <div className={cn("h-full rounded-full", percent >= 80 ? "bg-danger" : "bg-primary")} style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1.5 text-[12px] text-muted-foreground">{note}</p>
    </li>
  );
}

function PlanCard({
  name,
  text,
  price,
  period,
  quota,
  perHour,
  children,
}: {
  name: string;
  text: string;
  price: string;
  period: string;
  quota: string;
  perHour?: string;
  children: ReactNode;
}) {
  return (
    <BillingCard className="flex flex-col p-5">
      <h3 className="text-[15px] font-semibold text-ink">{name}</h3>
      <p className="mt-1 text-[12.5px] leading-relaxed text-muted-foreground lg:min-h-[3.25em]">{text}</p>
      <p className="tabular mt-4 text-[24px] font-medium leading-none tracking-[-0.025em] text-ink">{price}</p>
      <p className="mt-1.5 text-[12.5px] text-muted-foreground">{period}</p>
      <p className="mt-4 text-[13.5px] font-medium text-ink">{quota}</p>
      {perHour && <p className="tabular mt-0.5 text-[12.5px] text-muted-foreground">{perHour}</p>}
      <div className="mt-auto pt-5">{children}</div>
    </BillingCard>
  );
}

function BuyLink({ contact, name }: { contact: BillingResponse["contact"]; name: string }) {
  const { t } = useLocale();
  const b = t.billing;
  if (!contact) return <p className="text-[12.5px] text-muted-foreground">{b.soon}</p>;
  // The account address is never put in the link; the buyer types it.
  const message = encodeURIComponent(fill(b.buyMessage, { plan: name }));
  const href = contact.kind === "whatsapp" ? `https://wa.me/${contact.value}?text=${message}` : `mailto:${contact.value}?subject=${encodeURIComponent(`RecordCraft ${name}`)}&body=${message}`;
  return (
    <a href={href} target={contact.kind === "whatsapp" ? "_blank" : undefined} rel="noopener noreferrer" aria-label={`${b.buy}: ${name}`} className={buttonClass({ block: true })}>
      {b.buy}
      <ArrowUpRight className="size-4" aria-hidden />
    </a>
  );
}

function History({ grants }: { grants: GrantView[] }) {
  const { t, formatDate } = useLocale();
  const quotaText = useQuotaText();
  const b = t.billing;
  const heads = [b.columns.plan, b.columns.period, b.columns.usage, b.columns.price, b.columns.status];
  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface" tabIndex={0} role="region" aria-label={b.historyTitle}>
      <table className="w-full min-w-[680px] border-collapse text-left text-[13.5px]">
        <thead className="text-[12px] text-muted-foreground">
          <tr>
            {heads.map((head) => (
              <th key={head} scope="col" className="px-4 py-3 font-medium">
                {head}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {grants.map((g) => (
            <tr key={g.id} className="border-t border-border">
              <td className="px-4 py-3 font-medium text-ink">{b.plans[g.plan as PlanCode].name}</td>
              <td className="px-4 py-3">
                {formatDate(g.startsAt, { ...DATE, month: "short" })} – {formatDate(g.expiresAt, { ...DATE, month: "short" })}
              </td>
              <td className="tabular px-4 py-3">{fill(b.usedOf, { used: quotaText(g.usedSec), limit: quotaText(g.quotaSec) })}</td>
              <td className="tabular px-4 py-3">{formatIdr(g.priceIdr)}</td>
              <td className="px-4 py-3">{b.status[g.status]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  return <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">{children}</p>;
}

function BillingCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <article className={cn("rounded-xl border border-border bg-surface p-6 shadow-[0_18px_40px_-34px_rgba(16,48,47,0.35)]", className)}>
      {children}
    </article>
  );
}

function CardTop({ icon: Icon, label, primary }: { icon: LucideIcon; label: string; primary?: boolean }) {
  return (
    <div className="flex items-center gap-3">
      <span className={cn("grid size-10 place-items-center rounded-lg", primary ? "bg-primary text-primary-foreground" : "bg-muted text-ink")}>
        <Icon className="size-[18px]" aria-hidden />
      </span>
      <h2 className="font-mono text-[11px] uppercase tracking-[0.14em] text-accent">{label}</h2>
    </div>
  );
}

function Section({ eyebrow, title, description, children }: { eyebrow: string; title: string; description: string; children: ReactNode }) {
  return (
    <section className="mt-12">
      <div className="mb-4">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h2 className="mt-2 text-[22px] font-medium tracking-[-0.025em] text-ink">{title}</h2>
        <p className="mt-1 text-[13px] text-muted-foreground">{description}</p>
      </div>
      {children}
    </section>
  );
}
