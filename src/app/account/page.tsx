import { AccountContent } from "@/app/account/account-content";
import { AppShell } from "@/components/app-shell";

// The session is read inside the shell's Suspense boundary.
export default function AccountPage() {
  return (
    <AppShell>
      <AccountContent />
    </AppShell>
  );
}
