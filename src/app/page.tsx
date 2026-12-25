import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LandingPage } from "@/components/landing/LandingPage";
import { LOCALE_COOKIE, parseLocale } from "@/lib/i18n/config";
import { landingMetadata } from "@/lib/seo";

export const metadata = landingMetadata("en");

export default async function Landing() {
  // Visitors who chose Indonesian go to its own address; crawlers send no cookie and stay here.
  if (parseLocale((await cookies()).get(LOCALE_COOKIE)?.value) === "id") redirect("/id");
  return <LandingPage locale="en" />;
}
