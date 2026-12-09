// How a member is named in the log, on the dashboard and in the reports: by
// their email, marked "(removed)" when the overseer removed them (#81). A
// removed contributor's entries stay, marked as from a removed member.
export function memberLabel(member: {
  email: string;
  removed?: boolean;
}): string {
  return member.removed === true ? `${member.email} (removed)` : member.email;
}
