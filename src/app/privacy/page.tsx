import type { Metadata } from "next";
import { env } from "@/shared/config/env";
import { PrivacyView } from "./PrivacyView";

export const metadata: Metadata = { title: "Privacy policy" };
// The contact address is read at request time, not baked in by `next build`.
export const dynamic = "force-dynamic";

export default function PrivacyPage() {
  return <PrivacyView contact={env.privacyContact()} />;
}
