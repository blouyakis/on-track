import { ResetPasswordContent } from "@/app/reset-password/reset-password-content";
import { AppShell } from "@/components/app-shell";

// The session is read inside the shell's Suspense boundary.
export default function ResetPasswordPage() {
  return (
    <AppShell>
      <ResetPasswordContent />
    </AppShell>
  );
}
