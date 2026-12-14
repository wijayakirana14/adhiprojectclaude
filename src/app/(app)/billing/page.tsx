import type { Metadata } from "next";
import { BillingView } from "@/components/user/BillingView";

export const metadata: Metadata = { title: "Plan & Billing" };

export default function BillingPage() {
  return <BillingView />;
}
