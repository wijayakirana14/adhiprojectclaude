import { UserSessionProvider } from "@/components/user/UserSession";
import { AppShell } from "@/components/user/AppShell";
import { SupportChat } from "@/components/user/SupportChat";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <UserSessionProvider>
      <AppShell>{children}</AppShell>
      <SupportChat />
    </UserSessionProvider>
  );
}
