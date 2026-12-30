import type { Metadata } from "next";
import { LegalView } from "@/components/LegalView";
import { env } from "@/shared/config/env";
import { TERMS_UPDATED, terms } from "./content";

export const metadata: Metadata = {
  title: "Terms of service",
  description: "The terms for using RecordCraft: accounts, plans and payment, refunds, recordings and AI results.",
  alternates: { canonical: "/terms" },
  robots: { index: true, follow: true },
};
// The contact address is read at request time, not baked in by `next build`.
export const dynamic = "force-dynamic";

export default function TermsPage() {
  return <LegalView document={terms} updated={TERMS_UPDATED} contact={env.privacyContact()} />;
}
