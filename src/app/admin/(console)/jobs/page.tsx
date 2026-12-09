import type { Metadata } from "next";
import { JobsView } from "./JobsView";

export const metadata: Metadata = { title: "Jobs" };

export default function AdminJobsPage() {
  return <JobsView />;
}
