import { AuthForm } from "@/components/auth-form";
import { AppFrame } from "@/components/app-frame";
import { cardClass, cardTitleClass } from "@/components/ui";
import type { CredentialsMode } from "@/lib/credentials";
import type { ReactNode } from "react";

// The shell of the signed-out pages: a card in the narrow app panel. It
// reads nothing about the visitor, so the page is static.
export function AuthFrame({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <AppFrame panel="narrow">
      <main className="flex w-full flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <section className={cardClass}>
          <h2 className={cardTitleClass}>{title}</h2>
          {children}
        </section>
      </main>
    </AppFrame>
  );
}

// Sign in and sign up.
export function AuthPage({
  title,
  mode,
}: {
  title: string;
  mode: CredentialsMode;
}) {
  return (
    <AuthFrame title={title}>
      <AuthForm mode={mode} />
    </AuthFrame>
  );
}
