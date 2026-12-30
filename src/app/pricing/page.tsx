import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { PricingView } from "@/components/PricingView";
import { LOCALE_COOKIE, parseLocale, pricingPath } from "@/lib/i18n/config";
import { pricingMetadata } from "@/lib/seo";
import { env } from "@/shared/config/env";

export const metadata = pricingMetadata("en");

export default async function Pricing() {
  const jar = await cookies();
  // Same rule as the landing page: visitors who chose Indonesian go to its own address.
  if (parseLocale(jar.get(LOCALE_COOKIE)?.value) === "id") redirect(pricingPath("id"));
  return <PricingView salesOpen={env.billingContact() !== null} signedIn={jar.has("an_user")} />;
}
