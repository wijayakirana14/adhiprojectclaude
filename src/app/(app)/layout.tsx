import { UserSessionProvider } from "@/components/user/UserSession";
import { AppShell } from "@/components/user/AppShell";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <UserSessionProvider>
      <AppShell>{children}</AppShell>
    </UserSessionProvider>
  );
}
