import { LandingPage } from "@/components/landing/LandingPage";
import { RememberLocale } from "@/components/landing/RememberLocale";
import { landingMetadata } from "@/lib/seo";

export const metadata = landingMetadata("id");

export default function LandingId() {
  return (
    <>
      <RememberLocale locale="id" />
      <LandingPage locale="id" />
    </>
  );
}
