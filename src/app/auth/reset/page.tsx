import { Suspense } from "react";
import { AuthFrame } from "@/components/auth-page";
import { OpenResetLinkForm } from "@/components/open-reset-link-form";

// The page a password reset email links to (#43). It is static and contacts
// nobody when opened; the Continue button verifies the link.
export default function ResetLinkPage() {
  return (
    <AuthFrame title="Reset your password">
      <Suspense fallback={null}>
        <OpenResetLinkForm />
      </Suspense>
    </AuthFrame>
  );
}
