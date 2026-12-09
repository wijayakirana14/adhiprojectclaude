import type { Metadata } from "next";
import { DashboardView } from "./DashboardView";

export const metadata: Metadata = { title: "Your notes" };

export default function DashboardPage() {
  return <DashboardView />;
}
