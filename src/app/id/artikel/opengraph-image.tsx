import { OG_SIZE, ogImage } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "Artikel RecordCraft";

export default function OpengraphImage() {
  return ogImage("Panduan notulen dan transkrip rapat", "Artikel RecordCraft");
}
