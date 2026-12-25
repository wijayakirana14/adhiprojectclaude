import { OG_SIZE, ogImage } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "RecordCraft: AI meeting notes from your recordings";

export default function OpengraphImage() {
  return ogImage("AI meeting notes from your recordings", "Transcript · Summary · Mind map · Action items");
}
