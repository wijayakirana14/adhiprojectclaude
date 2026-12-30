"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import type { PlanCode } from "@/shared/contracts/api";
import { FREE_QUOTA_SEC, PLAN_CODES, PLANS } from "@/shared/billing/plans";
import { formatIdr } from "@/lib/format";
import { fill, useLocale } from "@/lib/i18n/locale-provider";
import { cn } from "@/lib/utils";
import { useQuotaText } from "./user/useQuotaText";

/** The plan catalogue, shared by the public pricing page and /billing so both always show the same prices. */
export function PlanGrid({ free, action }: { free: ReactNode; action: (code: PlanCode, name: string) => ReactNode }) {
  const { t } = useLocale();
  const quotaText = useQuotaText();
  const b = t.billing;
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      <PlanCard name={b.plans.FREE.name} text={b.plans.FREE.text} price={formatIdr(0)} period={b.perMonth} quota={fill(b.quotaOf, { time: quotaText(FREE_QUOTA_SEC) })}>
        {free}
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
          {action(code, b.plans[code].name)}
        </PlanCard>
      ))}
    </div>
  );
}

/** Buyers see the refund rule next to the prices, before they pay. */
export function RefundNote() {
  const { t } = useLocale();
  return (
    <>
      {t.billing.noRefund}{" "}
      <Link href="/terms#refund" className="underline underline-offset-4 hover:text-ink">
        {t.billing.refundLink}
      </Link>
    </>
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

export function BillingCard({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <article className={cn("rounded-xl border border-border bg-surface p-6 shadow-[0_18px_40px_-34px_rgba(16,48,47,0.35)]", className)}>
      {children}
    </article>
  );
}
