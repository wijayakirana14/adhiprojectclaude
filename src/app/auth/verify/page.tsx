import type { Metadata } from "next";
import { VerifyLink } from "./VerifyLink";

export const metadata: Metadata = { title: "Confirm sign-in" };

export default function VerifyPage() {
  return <VerifyLink />;
}
