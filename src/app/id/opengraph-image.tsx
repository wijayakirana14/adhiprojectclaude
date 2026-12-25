import { OG_SIZE, ogImage } from "@/lib/og";

export const size = OG_SIZE;
export const contentType = "image/png";
export const alt = "RecordCraft: notulen rapat AI dari rekaman audio";

export default function OpengraphImage() {
  return ogImage("Notulen rapat AI dari rekaman audio", "Transkrip · Ringkasan · Peta pikiran · Daftar tugas");
}
