import { AuthFrame } from "@/components/auth-page";
import { ForgotPasswordForm } from "@/components/forgot-password-form";

export default function ForgotPasswordPage() {
  return (
    <AuthFrame title="Reset your password">
      <ForgotPasswordForm />
    </AuthFrame>
  );
}
