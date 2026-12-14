import type { Metadata } from "next";
import { UploadView } from "@/components/user/UploadView";

export const metadata: Metadata = { title: "Your notes" };

export default function DashboardPage() {
  return (
    <div className="dashboard-backdrop min-h-full">
      <UploadView />
    </div>
  );
}
