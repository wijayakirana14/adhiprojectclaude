import type { Metadata } from "next";
import { NoteView } from "./NoteView";

export const metadata: Metadata = { title: "Note" };

export default async function NotePage({ params }: { params: Promise<{ jobId: string }> }) {
  const { jobId } = await params;
  return <NoteView jobId={jobId} />;
}
