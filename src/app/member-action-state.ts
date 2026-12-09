// What the replace-code and remove-member actions return to their forms. It
// lives outside member-actions.ts because a "use server" file may only
// export async functions.

export type MemberActionState = {
  status: "idle" | "done" | "error";
  message: string | null;
};

export const initialMemberActionState: MemberActionState = {
  status: "idle",
  message: null,
};
