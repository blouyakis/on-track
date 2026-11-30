import { expect, test } from "@playwright/test";

// The contributor that supabase/seed.sql creates, a member of "Demo Project".
// These are local-only demo credentials: they exist only in a database built
// from that seed file and protect nothing real.
const CONTRIBUTOR = {
  email: "demo.contributor@ontrack.local",
  password: "ontrack-local-demo",
};
const PROJECT_NAME = "Demo Project";
// An entry supabase/seed.sql adds to "Demo Project", so the log is known to
// have rendered before the test checks what is missing from it.
const SEEDED_ENTRY = "Kickoff meeting to agree on scope.";

// Issue #14: an entry form posted before the page hydrates is checked on the
// server, and a rejected entry is not saved. The test does not check that the
// error is shown: in Next.js 16.4 a form post to this partially prerendered
// page is answered by resuming the prerender, and React's resume takes no
// form state, so the form renders its initial state and the error is only in
// the RSC payload that hydration applies. See README "Known issues".
test("an invalid entry posted before hydration is rejected and not saved", async ({
  browser,
}) => {
  // Sign in normally, then carry the session into a context where the app's
  // JavaScript bundles never load. React's inline scripts still run, so the
  // streamed page appears, but it never hydrates and the form posts natively.
  const signInContext = await browser.newContext();
  let storageState;
  try {
    const signInPage = await signInContext.newPage();
    await signInPage.goto("/sign-in");
    await signInPage.getByLabel("Email").fill(CONTRIBUTOR.email);
    await signInPage.getByLabel("Password").fill(CONTRIBUTOR.password);
    await signInPage.getByRole("button", { name: "Sign in" }).click();
    await expect(signInPage).toHaveURL("/");
    storageState = await signInContext.storageState();
  } finally {
    await signInContext.close();
  }

  const context = await browser.newContext({ storageState });
  try {
    // Counted so the test proves the bundles really were blocked; if the
    // pattern stopped matching, the page would hydrate and the test would no
    // longer be about the before-hydration path.
    let blockedScripts = 0;
    await context.route("**/_next/static/**/*.js", (route) => {
      blockedScripts += 1;
      return route.abort();
    });
    const page = await context.newPage();

    // Unique per run and shown in the project log when an entry is saved, so
    // its absence proves this submission saved nothing.
    const marker = `https://example.com/e2e-before-hydration-${Date.now()}`;

    await page.goto("/");
    await page.getByRole("link", { name: PROJECT_NAME, exact: true }).click();
    await expect(
      page.getByRole("heading", { name: PROJECT_NAME, level: 2, exact: true }),
    ).toBeVisible();
    expect(blockedScripts).toBeGreaterThan(0);
    const projectUrl = page.url();

    const form = page.getByRole("region", { name: "Add an entry" });
    // A fixed past date, so the PRD rule against future dates never rejects it.
    await form.getByLabel("Date", { exact: true }).fill("2026-11-20");
    await form.getByLabel("Hours", { exact: true }).fill("1.5");
    // Found by role, not label: the select's accessible name includes its
    // option labels, and "Async update" contains "date".
    await form.getByRole("combobox").selectOption({ label: "Work" });
    // Whitespace only, not empty: the browser's native `required` check blocks
    // an empty textarea before it is posted, so the server would never see it.
    // Spaces get past the browser; the server trims them and rejects the entry.
    await form.getByLabel("Details", { exact: true }).fill("   ");
    await form.getByLabel("Link (optional)").fill(marker);

    const post = page.waitForResponse(
      (response) =>
        response.request().method() === "POST" && response.url() === projectUrl,
    );
    await form.getByRole("button", { name: "Add entry" }).click();
    const response = await post;
    expect(response.status()).toBe(200);
    // A native form post. A hydrated form would call the action with fetch,
    // which sends this header.
    expect(await response.request().headerValue("next-action")).toBeNull();
    // The server's validation ran and rejected the details. This checks the
    // response body, where the action's result travels in the RSC payload,
    // not the rendered page, which does not show it before hydration.
    expect(await response.text()).toContain("Details are required.");

    // Nothing was saved: a fresh load of the page has the log, without the
    // marker.
    await page.goto(projectUrl);
    const log = page.getByRole("region", { name: "Project log" });
    await expect(log.getByText(SEEDED_ENTRY)).toBeVisible();
    await expect(log.getByText(marker)).toHaveCount(0);
  } finally {
    await context.close();
  }
});
