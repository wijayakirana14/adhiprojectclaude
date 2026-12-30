import type { Metadata } from "next";
import { LegalView } from "@/components/LegalView";
import { env } from "@/shared/config/env";
import { PRIVACY_UPDATED, privacy } from "./content";

export const metadata: Metadata = {
  title: "Privacy policy",
  description: "How RecordCraft handles your account, recordings and notes: what is stored, who processes it, and how to delete it.",
  alternates: { canonical: "/privacy" },
  robots: { index: true, follow: true },
};
// The contact address is read at request time, not baked in by `next build`.
export const dynamic = "force-dynamic";

export default function PrivacyPage() {
  return <LegalView document={privacy} updated={PRIVACY_UPDATED} contact={env.privacyContact()} />;
}
