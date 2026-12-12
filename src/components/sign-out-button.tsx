import { signOut } from "@/app/auth-actions";
import { buttonSmallClass } from "@/components/ui";

// A plain form, so it needs no client JavaScript to work.
export function SignOutButton() {
  return (
    <form action={signOut}>
      <button type="submit" className={buttonSmallClass}>
        Sign out
      </button>
    </form>
  );
}
