import { expect, test } from "@playwright/test";

// The overseer that supabase/seed.sql creates, overseeing "Overseen Demo
// Project", where the seeded contributor has logged 4 hours (3 Work, 1
// Meeting). These are local-only demo credentials: they exist only in a
// database built from that seed file and protect nothing real.
const OVERSEER = {
  email: "demo.overseer@ontrack.local",
  password: "ontrack-local-demo",
};
const CONTRIBUTOR_EMAIL = "demo.contributor@ontrack.local";
const PROJECT_NAME = "Overseen Demo Project";
const LOGGED_HOURS = 4;

test("an overseer opens the dashboard and sets a contributor's planned hours", async ({
  page,
}) => {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(OVERSEER.email);
  await page.getByLabel("Password").fill(OVERSEER.password);
  await page.getByRole("button", { name: "Sign in" }).click();

  await expect(page).toHaveURL("/");
  await page.getByRole("link", { name: PROJECT_NAME, exact: true }).click();
  await page
    .getByRole("link", { name: "Dashboard: planned and logged hours" })
    .click();
  await expect(
    page.getByRole("heading", { name: `${PROJECT_NAME}: dashboard` }),
  ).toBeVisible();

  const row = page.getByRole("row").filter({
    has: page.getByRole("rowheader", { name: CONTRIBUTOR_EMAIL }),
  });
  await expect(row.getByRole("cell").nth(1)).toHaveText(String(LOGGED_HOURS));
  await expect(row.getByRole("cell").nth(3)).toHaveText("100%");
  await expect(row.getByRole("cell").nth(4)).toHaveText("Work 1 · Meeting 1");

  // One more than what is saved now (10 when unset), so the value always
  // changes, even on a rerun against the same local database, and the
  // checks below can only pass if this save worked.
  const field = row.getByLabel(`Planned hours for ${CONTRIBUTOR_EMAIL}`, {
    exact: true,
  });
  const current = await field.inputValue();
  const planned =
    current === "" || Number(current) >= 9000 ? 10 : Number(current) + 1;
  expect(String(planned)).not.toBe(current);
  await field.fill(String(planned));
  await row
    .getByRole("button", {
      name: `Save planned hours for ${CONTRIBUTOR_EMAIL}`,
    })
    .click();

  await expect(row.getByRole("status")).toHaveText("Planned hours saved.");
  await expect(row.getByRole("cell").nth(2)).toHaveText(
    String(planned - LOGGED_HOURS),
  );

  // The plan is saved in the database, not only in the page.
  await page.reload();
  await expect(
    page.getByLabel(`Planned hours for ${CONTRIBUTOR_EMAIL}`, { exact: true }),
  ).toHaveValue(String(planned));
});
