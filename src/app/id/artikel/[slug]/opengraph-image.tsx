import { findArticle } from "@/content/articles";
import { OG_SIZE, ogImage } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";

export default async function OpengraphImage({ params }: { params: Promise<{ slug: string }> }) {
  return ogImage(findArticle((await params).slug)?.title ?? "RecordCraft", "Artikel RecordCraft");
}
