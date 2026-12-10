import { expect, test } from "@playwright/test";

// The contributor that supabase/seed.sql creates, a member of "Demo Project".
// These are local-only demo credentials: they exist only in a database built
// from that seed file and protect nothing real.
const CONTRIBUTOR = {
  email: "demo.contributor@ontrack.local",
  password: "ontrack-local-demo",
};
const PROJECT_NAME = "Demo Project";

// The digest route without an API key (#48): nothing is sent to a model, so
// this never spends a digest. With a key set it would call the real model,
// so the test does not run then.
test.skip(
  Boolean(process.env.ANTHROPIC_API_KEY),
  "Runs only without ANTHROPIC_API_KEY, so it never calls the model.",
);

test("a contributor asks for a digest: a readable message, and the page keeps working; another site is refused", async ({
  page,
}) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(CONTRIBUTOR.email);
  await page.getByLabel("Password").fill(CONTRIBUTOR.password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/");
  await page.getByRole("link", { name: PROJECT_NAME, exact: true }).click();
  await expect(
    page.getByRole("heading", { name: PROJECT_NAME, level: 2, exact: true }),
  ).toBeVisible();
  const projectId = new URL(page.url()).pathname.split("/")[2];

  // A recent entry, so the digest gets past "no recent entries". Today in
  // UTC is never after today at UTC+14 and never more than a day before it.
  const details = `E2E digest entry ${Date.now()}`;
  const form = page.getByRole("region", { name: "Add an entry" });
  await form
    .getByLabel("Date", { exact: true })
    .fill(new Date().toISOString().slice(0, 10));
  await form.getByLabel("Hours", { exact: true }).fill("1");
  await form.getByRole("combobox").selectOption({ label: "Work" });
  await form.getByLabel("Details", { exact: true }).fill(details);
  await form.getByRole("button", { name: "Add entry" }).click();
  await expect(form.getByText("Entry added.")).toBeVisible();

  const digest = page.getByRole("region", { name: "Project digest" });
  const countBefore = await digest.getByText(/left today/).textContent();
  await digest.getByRole("button", { name: "Get digest" }).click();
  await expect(digest.getByRole("alert")).toHaveText(
    "The digest is not available right now. Try again later.",
  );
  // It did not count, and the rest of the page still works.
  await expect(digest.getByText(/left today/)).toHaveText(countBefore ?? "");
  await expect(
    page.getByRole("region", { name: "Project log" }).getByText(details),
  ).toBeVisible();

  // The same session, from another site: refused before anything is read.
  const crossSite = await page.request.post(`/api/digest/${projectId}`, {
    headers: { Origin: "https://evil.example" },
  });
  expect(crossSite.status()).toBe(403);
  expect(await crossSite.json()).toMatchObject({ status: "error" });

  // Only POST is answered.
  const get = await page.request.get(`/api/digest/${projectId}`);
  expect(get.status()).toBe(405);
});
