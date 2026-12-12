import { AuthForm } from "@/components/auth-form";
import { AppFrame } from "@/components/app-frame";
import { cardClass, cardTitleClass } from "@/components/ui";
import type { CredentialsMode } from "@/lib/credentials";

// The shell both auth pages share. It reads nothing about the visitor, so
// the whole page is static.
export function AuthPage({
  title,
  mode,
}: {
  title: string;
  mode: CredentialsMode;
}) {
  return (
    <AppFrame panel="narrow">
      <main className="flex w-full flex-1 flex-col gap-6 px-4 py-8 sm:px-6">
        <section className={cardClass}>
          <h2 className={cardTitleClass}>{title}</h2>
          <AuthForm mode={mode} />
        </section>
      </main>
    </AppFrame>
  );
}
