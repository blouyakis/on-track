"use server";

import { refresh } from "next/cache";
import type { MemberActionState } from "@/app/member-action-state";
import { loadMemberships } from "@/app/membership-lookup";
import { canManageMembers, canRemoveMember } from "@/lib/visibility";
import { createClient } from "@/utils/supabase/server";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

const REPLACE_NOT_ALLOWED_MESSAGE =
  "Only the project's overseer can replace the invite code.";
const REPLACE_FAILED_MESSAGE =
  "The invite code could not be replaced. Try again.";
const REMOVE_NOT_ALLOWED_MESSAGE =
  "Only the project's overseer can remove a contributor.";
const REMOVE_FAILED_MESSAGE =
  "The contributor could not be removed. Try again.";

const error = (message: string): MemberActionState => ({
  status: "error",
  message,
});

// Who is asking? Every action checks for itself and never assumes the page
// already did.
async function signedIn(): Promise<{
  supabase: SupabaseClient;
  userId: string | null;
}> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return { supabase, userId: user?.id ?? null };
}

// Calls replace_invite_code. True when the project got a new code. The
// database function checks the overseer again.
async function replaceCode(
  supabase: SupabaseClient,
  projectId: string,
): Promise<boolean> {
  const { data, error: rpcError } = await supabase.rpc("replace_invite_code", {
    p_project_id: projectId,
  });
  const code: unknown = data;

  if (rpcError || typeof code !== "string") {
    // Only the error message goes to the server log, never the code.
    console.error(
      "Replacing the invite code failed:",
      rpcError?.message ?? "the change was refused",
    );
    return false;
  }
  return true;
}

// Gives the project a new invite code; the old one stops working at once.
// The project is bound by the page and treated as a request only: who is
// asking comes from the session, and whether they may comes from their
// membership, looked up here. Used as a form action, which also passes the
// previous state and the form data; neither is needed.
export async function replaceInviteCode(
  projectId: string,
): Promise<MemberActionState> {
  const { supabase, userId } = await signedIn();
  if (!userId) return error("Sign in to replace the invite code.");

  const memberships = projectId
    ? await loadMemberships(supabase, projectId, [userId])
    : [];
  if (!canManageMembers(userId, projectId, memberships)) {
    return error(REPLACE_NOT_ALLOWED_MESSAGE);
  }

  if (!(await replaceCode(supabase, projectId))) {
    return error(REPLACE_FAILED_MESSAGE);
  }

  refresh();
  return {
    status: "done",
    message: "The invite code was replaced. The old code no longer works.",
  };
}

// Removes one contributor from the project. Their entries stay, marked as
// from a removed member. With "replace_code" checked, the invite code is
// replaced too, so they cannot rejoin with the code they had.
export async function removeMember(
  projectId: string,
  contributorId: string,
  _previous: MemberActionState,
  formData: FormData,
): Promise<MemberActionState> {
  const { supabase, userId } = await signedIn();
  if (!userId) return error("Sign in to remove a contributor.");

  // Only the project's overseer, and only for a current contributor.
  const memberships =
    projectId && contributorId
      ? await loadMemberships(supabase, projectId, [userId, contributorId])
      : [];
  if (!canRemoveMember(userId, projectId, contributorId, memberships)) {
    return error(REMOVE_NOT_ALLOWED_MESSAGE);
  }

  // The database function checks the overseer and the contributor again.
  const { data, error: rpcError } = await supabase.rpc("remove_member", {
    p_project_id: projectId,
    p_user_id: contributorId,
  });
  const removed: unknown = data;

  if (rpcError || removed !== true) {
    console.error(
      "Removing a contributor failed:",
      rpcError?.message ?? "the change was refused",
    );
    return error(REMOVE_FAILED_MESSAGE);
  }

  const alsoReplace = formData.get("replace_code") === "on";
  const replaced = alsoReplace && (await replaceCode(supabase, projectId));

  refresh();

  if (alsoReplace && !replaced) {
    return error(
      "The contributor was removed, but the invite code could not be replaced. Replace it under Invite code.",
    );
  }
  return {
    status: "done",
    message: replaced
      ? "The contributor was removed and the invite code was replaced."
      : "The contributor was removed.",
  };
}
