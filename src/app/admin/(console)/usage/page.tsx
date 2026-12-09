import type { Metadata } from "next";
import { UsageView } from "./UsageView";

export const metadata: Metadata = { title: "Usage" };

export default function AdminUsagePage() {
  return <UsageView />;
}
