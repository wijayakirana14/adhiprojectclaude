import { cookies } from "next/headers";
import { RememberLocale } from "@/components/landing/RememberLocale";
import { PricingView } from "@/components/PricingView";
import { pricingMetadata } from "@/lib/seo";
import { env } from "@/shared/config/env";

export const metadata = pricingMetadata("id");

export default async function PricingId() {
  return (
    <>
      <RememberLocale locale="id" />
      <PricingView salesOpen={env.billingContact() !== null} signedIn={(await cookies()).has("an_user")} />
    </>
  );
}
