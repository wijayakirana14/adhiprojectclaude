import type { DocumentHeader } from "@/lib/minutes";

/** Title block at the top of the minutes and the transcript. */
export function DocumentHeading({ header }: { header: DocumentHeader }) {
  return (
    <header className="border-b border-border pb-5">
      <p className="text-center text-[13px] font-semibold uppercase tracking-[0.08em] text-muted-foreground">{header.heading}</p>
      <h3 className="mt-1 text-center text-[18px] font-semibold leading-snug text-ink [overflow-wrap:anywhere]">{header.title}</h3>
      <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-1.5 text-[13.5px]">
        {header.rows.map(([label, value]) => (
          <div key={label} className="contents">
            <dt className="font-medium text-muted-foreground">{label}</dt>
            <dd suppressHydrationWarning className="min-w-0 text-foreground [overflow-wrap:anywhere]">
              {value}
            </dd>
          </div>
        ))}
      </dl>
    </header>
  );
}
