import type { Metadata } from "next";
import { LoginFlow } from "./LoginFlow";

export const metadata: Metadata = { title: "Sign in" };

export default function LoginPage() {
  return <LoginFlow />;
}
