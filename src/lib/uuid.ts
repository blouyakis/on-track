// A UUID in its usual text form: 8-4-4-4-12 hexadecimal digits, in either
// case, with nothing around it. Project and user ids come from the browser
// as bound action arguments, so they are checked on the server with this
// before the database is asked.
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}
