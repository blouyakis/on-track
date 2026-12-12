// Resolves with the work's result, but never before `ms` milliseconds have
// passed. Used where a fast answer would give something away (#43).
export async function atLeast<T>(ms: number, work: Promise<T>): Promise<T> {
  const [result] = await Promise.all([
    work,
    new Promise((resolve) => setTimeout(resolve, ms)),
  ]);
  return result;
}
