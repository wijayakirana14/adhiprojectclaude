import type { CSSProperties, ReactNode } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";
import { cx } from "@/components/ui/cx";
import { EnterTitle } from "@/components/landing/EnterTitle";
import { HeroCollage } from "@/components/landing/HeroCollage";
import { OutputsDemo } from "@/components/landing/OutputsDemo";
import { PipelineDiagram } from "@/components/landing/PipelineDiagram";
import { PRIMARY_ACTION, SiteNav } from "@/components/landing/SiteNav";

/* tasteskill plan
   kind: software · deal: palette swap-pastels (a calm pastel field per chapter suits a tool people read
   from, and the teal button stays the only colour that asks for a click), onest, hero triptych,
   nav-centre, footer-columns, close-type, buttons solid, mark arc.
   hero (sky, 1 screen): h1 + lead · collage of the product's outputs (the dealt moment) · one button
   outputs (sand, 1 screen): the app's own result view, live, in one app-frame
   process (sage, 1 screen): four steps + the pipeline diagram card (one input, one processor, three lanes)
   privacy (pink, 1 screen): passwordless sign-in, notes private to the account
   close (peach): type close + the xl button · footer-columns */

const wrap = "mx-auto w-full max-w-[1440px] px-6 lg:px-20";
const section = "flex flex-col pt-24 pb-12 lg:min-h-svh lg:pt-[120px] lg:pb-[72px]";
const h2 = "font-display text-[32px] font-medium leading-[1.08] sm:text-[44px] lg:text-[52px]";

function Muted({ children }: { children: ReactNode }) {
  return <span className="text-subtle">{children}</span>;
}

export default async function Landing() {
  // Signed-in users go straight to the dashboard (PRD §4 screen inventory).
  if ((await cookies()).has("an_user")) redirect("/dashboard");

  return (
    <>
      <SiteNav />
      <main id="main">
        {/* ---------- hero: triptych ---------- */}
        <section aria-labelledby="hero-h" className="bg-field-sky pt-14 sm:pt-[72px]">
          <div className={cx(wrap, "grid grid-cols-1 gap-8 py-10 lg:h-[calc(100svh-72px)] lg:min-h-[700px] lg:grid-cols-12 lg:gap-6 lg:py-12")}>
            <div className="flex flex-col justify-center gap-4 lg:col-span-3">
              <EnterTitle
                id="hero-h"
                text="AI notes for recorded meetings"
                className="font-display text-[40px] font-medium leading-[1.04] tracking-[-0.04em] lg:text-[52px]"
              />
              <p className="enter-up max-w-[34ch] text-base leading-6 text-ink-2" style={{ "--i": 0 } as CSSProperties}>
                Upload a recording up to 100 MB. You get a transcript, a summary, a mind map and action items, plus an email when they&apos;re ready.
              </p>
            </div>

            <div className="enter-up lg:col-span-6 lg:col-start-4 lg:self-center lg:h-[min(100%,660px)]" style={{ "--i": 1 } as CSSProperties}>
              <HeroCollage />
            </div>

            <div className="enter-up flex items-end lg:col-span-3 lg:col-start-10 lg:items-center lg:justify-end" style={{ "--i": 2 } as CSSProperties}>
              <ButtonLink href="/login" size="xl" className="w-full max-sm:h-14 max-sm:text-lg lg:w-auto">
                {PRIMARY_ACTION}
              </ButtonLink>
            </div>
          </div>
        </section>

        {/* ---------- outputs ---------- */}
        <section id="outputs" aria-labelledby="outputs-h" className={cx(section, "scroll-mt-14 bg-field-sand sm:scroll-mt-[72px]")}>
          <div className={cx(wrap, "grid flex-1 grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-6")}>
            <div className="flex flex-col gap-5 lg:col-span-4">
              <h2 id="outputs-h" className={h2}>
                Four outputs, each in its own tab
              </h2>
              <p className="max-w-[44ch] text-[17px] leading-[1.6] text-ink-2">
                Read the summary in a minute, tick off action items as they get done, and copy the full transcript when you need an exact quote.
              </p>
            </div>
            <div className="lg:col-span-8 lg:self-center">
              <OutputsDemo />
            </div>
          </div>
        </section>

        {/* ---------- process ---------- */}
        <section id="process" aria-labelledby="process-h" className={cx(section, "scroll-mt-14 bg-field-sage sm:scroll-mt-[72px]")}>
          <div className={cx(wrap, "grid flex-1 grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-6")}>
            <div className="flex flex-col gap-8 lg:col-span-5">
              <h2 id="process-h" className={h2}>
                From upload to inbox in four steps
              </h2>
              <ol className="flex flex-col">
                {[
                  ["Upload the recording", "MP3, M4A, WAV or MPEG, up to 100 MB."],
                  ["Transcribe it in parts", "Audio is split into 10-minute parts, so a 90-minute meeting works too."],
                  ["Write the notes", "Summary, action items and mind map, in the language spoken."],
                  ["Email you the result", "Or the reason, if a file can't be read."],
                ].map(([t, d], i) => (
                  <li key={t} className="grid grid-cols-[40px_1fr] gap-x-3 border-t border-line py-4 last:border-b">
                    <span className="font-mono text-[15px] text-subtle">0{i + 1}</span>
                    <div>
                      <div className="text-[17px] font-medium">{t}</div>
                      <div className="mt-1 text-base leading-[1.5] text-ink-2">{d}</div>
                    </div>
                  </li>
                ))}
              </ol>
            </div>
            <div className="lg:col-span-7 lg:self-center">
              <PipelineDiagram />
            </div>
          </div>
        </section>

        {/* ---------- privacy ---------- */}
        <section id="privacy" aria-labelledby="privacy-h" className={cx(section, "scroll-mt-14 bg-field-pink sm:scroll-mt-[72px]")}>
          <div className={cx(wrap, "grid flex-1 grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-6")}>
            <div className="flex flex-col gap-5 lg:col-span-5">
              <h2 id="privacy-h" className={h2}>
                Sign-in without a password. <Muted>Notes only you can open.</Muted>
              </h2>
              <p className="max-w-[44ch] text-[17px] leading-[1.6] text-ink-2">
                We email you a 6-digit code and a one-time link. Both expire after 10 minutes. Each note is visible only to the account that uploaded it.
              </p>
            </div>
            <div className="flex flex-col gap-4 lg:col-span-6 lg:col-start-7 lg:self-center" aria-hidden="true">
              <div className="rounded-[20px] border border-line bg-surface p-6 shadow-pop">
                <div className="flex items-center justify-between text-[13px] text-subtle">
                  <span>From AI Notetaker</span>
                  <span>2:14 PM</span>
                </div>
                <div className="mt-3 text-[20px] font-medium">Your sign-in code</div>
                <div className="mt-4 grid grid-cols-6 gap-2">
                  {"482917".split("").map((d, i) => (
                    <span key={i} className="grid h-14 place-items-center rounded-[8px] border border-line-strong font-display text-[26px] font-medium">
                      {d}
                    </span>
                  ))}
                </div>
                <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-4 text-[15px]">
                  <span className="text-ink-2">Or open the sign-in link</span>
                  <span className="rounded-[8px] bg-accent px-4 py-2 font-medium text-white">Sign in</span>
                </div>
              </div>
              <div className="flex items-center gap-3 self-end rounded-[12px] border border-line bg-surface px-4 py-3 text-[15px] shadow-pop">
                <span className="grid size-8 place-items-center rounded-full bg-ink text-[13px] text-canvas">10</span>
                Expires in 10 minutes · single use
              </div>
            </div>
          </div>
        </section>

        {/* ---------- close: type ---------- */}
        <section aria-labelledby="close-h" className="bg-field-peach py-24 lg:py-[120px]">
          <div className={cx(wrap, "flex flex-col items-start gap-10")}>
            <h2 id="close-h" className="max-w-[16ch] font-display text-[44px] font-medium leading-[1.02] tracking-[-0.04em] sm:text-[72px] lg:text-[96px]">
              Your next meeting, already written up.
            </h2>
            <div className="flex w-full flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-[17px] text-ink-2">Recordings up to 4 hours. No password to set up.</p>
              <ButtonLink href="/login" size="xl" className="max-sm:h-14 max-sm:w-full max-sm:text-lg">
                {PRIMARY_ACTION}
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      {/* ---------- footer-columns ---------- */}
      <footer className="bg-field-sky">
        <div className={cx(wrap, "grid grid-cols-2 gap-10 py-16 lg:grid-cols-12 lg:gap-6")}>
          <div className="col-span-2 flex flex-col gap-3 lg:col-span-6">
            <Logo />
            <p className="max-w-[36ch] text-base text-ink-2">AI notes for recorded meetings: transcript, summary, mind map and action items.</p>
          </div>
          <FooterCol title="Product" className="lg:col-span-3" links={[["#outputs", "Outputs"], ["#process", "Process"], ["#privacy", "Privacy"]]} />
          <FooterCol title="Account" className="lg:col-span-3" links={[["/login", "Sign in"], ["/admin/login", "Admin console"]]} />
        </div>
        <div className={cx(wrap, "flex flex-wrap justify-between gap-3 border-t border-line py-6 text-[13px] text-subtle")}>
          <span>© 2026 AI Notetaker</span>
        </div>
      </footer>
    </>
  );
}

function FooterCol({ title, links, className }: { title: string; links: Array<[string, string]>; className?: string }) {
  return (
    <div className={cx("flex flex-col gap-1", className)}>
      <span className="mb-1 text-[13px] font-medium text-subtle">{title}</span>
      {links.map(([href, label]) =>
        href.startsWith("#") ? (
          <a key={href} href={href} className="link-bare inline-flex min-h-11 items-center self-start text-base text-ink hover:text-ink">
            {label}
          </a>
        ) : (
          <Link key={href} href={href} className="link-bare inline-flex min-h-11 items-center self-start text-base text-ink hover:text-ink">
            {label}
          </Link>
        ),
      )}
    </div>
  );
}
