import { ButtonLink } from "@/components/ui/Button";
import { Logo } from "@/components/ui/Logo";

export default function NotFound() {
  return (
    <main id="main" className="flex min-h-dvh flex-col items-center justify-center gap-6 px-4 text-center">
      <Logo />
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-[28px] font-medium">Page not found</h1>
        <p className="text-[15px] text-muted">The page you&apos;re looking for doesn&apos;t exist.</p>
      </div>
      <ButtonLink href="/">Go home</ButtonLink>
    </main>
  );
}
