import type { Metadata } from "next";
import { EmailsView } from "./EmailsView";

export const metadata: Metadata = { title: "Email log" };

export default function AdminEmailsPage() {
  return <EmailsView />;
}
