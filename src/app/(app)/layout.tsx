import { UserSessionProvider } from "@/components/user/UserSession";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return <UserSessionProvider>{children}</UserSessionProvider>;
}
