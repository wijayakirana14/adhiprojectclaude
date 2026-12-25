import Link from "next/link";
import { RememberLocale } from "@/components/landing/RememberLocale";
import { Logo } from "@/components/ui/Logo";
import { ARTICLES_PATH } from "@/content/articles";

// No language switch here: the articles exist in Indonesian only.
export default function ArticlesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-background px-5 pb-20 pt-5 sm:px-8">
      <RememberLocale locale="id" />
      <header className="mx-auto flex max-w-[720px] items-center justify-between gap-4">
        <Link href="/id" aria-label="RecordCraft">
          <Logo size={28} />
        </Link>
        <nav aria-label="Utama" className="flex items-center gap-4 text-[14px]">
          <Link href={ARTICLES_PATH} className="text-foreground/80 underline-offset-4 hover:text-ink hover:underline">
            Artikel
          </Link>
          <Link href="/login" className="inline-flex h-9 items-center rounded-full bg-primary px-4 font-medium text-primary-foreground">
            Mulai
          </Link>
        </nav>
      </header>
      <main id="main" className="mx-auto mt-12 max-w-[720px]">
        {children}
      </main>
    </div>
  );
}
