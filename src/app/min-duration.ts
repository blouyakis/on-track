// Settles like the work, but never before `ms` milliseconds have passed,
// whether the work succeeds or fails. Used where a fast answer would give
// something away (#43).
export async function atLeast<T>(ms: number, work: Promise<T>): Promise<T> {
  const [result] = await Promise.allSettled([
    work,
    new Promise((resolve) => setTimeout(resolve, ms)),
  ]);
  if (result.status === "rejected") throw result.reason;
  return result.value;
}
