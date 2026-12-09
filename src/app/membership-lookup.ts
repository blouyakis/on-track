import type { Membership } from "@/lib/visibility";
import type { createClient } from "@/utils/supabase/server";

type SupabaseClient = Awaited<ReturnType<typeof createClient>>;

// The Supabase client is not typed against the schema yet, so each row is
// checked here instead of being trusted. A role the app does not know is no
// membership at all. A row with removed_at set is a removed contributor
// (#81), which the rules in src/lib/visibility.ts treat as no membership.
function toMembership(row: unknown): Membership | null {
  if (typeof row !== "object" || row === null) return null;
  const { user_id, project_id, role, removed_at } = row as Record<
    string,
    unknown
  >;
  if (typeof user_id !== "string" || typeof project_id !== "string") {
    return null;
  }
  if (role !== "contributor" && role !== "overseer") return null;
  const removed = removed_at !== null && removed_at !== undefined;
  return { userId: user_id, projectId: project_id, role, removed };
}

// The memberships of these users in the requested project, looked up on the
// server for the visibility rules. Members of a project can read its
// memberships, so this needs no special access; a user who is not a current
// member reads none, not even their own row.
export async function loadMemberships(
  supabase: SupabaseClient,
  projectId: string,
  userIds: string[],
): Promise<Membership[]> {
  const { data, error } = await supabase
    .from("memberships")
    .select("user_id, project_id, role, removed_at")
    .eq("project_id", projectId)
    .in("user_id", userIds);

  if (error) console.error("Loading memberships failed:", error.message);
  if (!Array.isArray(data)) return [];
  return data
    .map(toMembership)
    .filter((membership): membership is Membership => membership !== null);
}
