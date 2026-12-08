import { expect, test, type Browser, type Page } from "@playwright/test";

// The full #81 path: the overseer removes a contributor (once keeping the
// invite code, once replacing it), the contributor loses the project, the
// old code is refused, rejoining with the current code brings them back
// with their entry no longer marked, and the overseer replaces the code.
//
// It uses its own seeded contributor and project from supabase/seed.sql
// ("Membership Demo Project"), so it never races the other tests, which
// share the demo contributor. It ends with the contributor back in the
// project, so it can run again against the same local database. These are
// local-only demo credentials: they exist only in a database built from the
// seed file and protect nothing real.
const PASSWORD = "ontrack-local-demo";
const OVERSEER_EMAIL = "demo.overseer@ontrack.local";
const MEMBER_EMAIL = "demo.member@ontrack.local";
const PROJECT_NAME = "Membership Demo Project";
const PROJECT_PATH = "/projects/66666666-6666-4666-8666-666666666666";
const ENTRY_DETAILS = "Drafted the membership page.";
const NOT_FOUND = "This project does not exist, or you are not a member of it.";
const REPLACE_BOX = "Also replace the invite code so they cannot rejoin";

async function signedIn(browser: Browser, email: string): Promise<Page> {
  // Each user gets their own browser context, so their sessions stay apart.
  const page = await (await browser.newContext()).newPage();
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL("/");
  return page;
}

async function inviteCode(overseer: Page): Promise<string> {
  const code = overseer
    .getByRole("region", { name: "Invite code" })
    .locator("code");
  await expect(code).toHaveText(/^[A-Z0-9]+-[A-Z0-9]+$/);
  return code.innerText();
}

// The entry, found by its details, in the project log.
function entryItem(page: Page) {
  return page
    .getByRole("region", { name: "Project log" })
    .getByRole("listitem")
    .filter({ hasText: ENTRY_DETAILS });
}

async function removeMember(overseer: Page, replaceCode: boolean) {
  await overseer.goto(PROJECT_PATH);
  const contributors = overseer.getByRole("region", { name: "Contributors" });
  await contributors
    .getByRole("button", { name: `Remove ${MEMBER_EMAIL}` })
    .click();
  // The confirmation warns that they can rejoin with the current code.
  await expect(
    contributors.getByText("They can rejoin with the current invite code"),
  ).toBeVisible();
  const box = contributors.getByLabel(REPLACE_BOX);
  await expect(box).not.toBeChecked();
  if (replaceCode) await box.check();
  await contributors
    .getByRole("button", { name: `Confirm removing ${MEMBER_EMAIL}` })
    .click();
  await expect(
    contributors.getByText(
      replaceCode
        ? "The contributor was removed and the invite code was replaced."
        : "The contributor was removed.",
    ),
  ).toBeVisible();
  await expect(
    contributors.getByText(`${MEMBER_EMAIL} (removed)`),
  ).toBeVisible();
  // Their entry stays in the log, marked as from a removed member.
  await expect(entryItem(overseer)).toContainText(`${MEMBER_EMAIL} (removed)`);
}

async function expectShutOut(member: Page) {
  await member.goto("/");
  await expect(
    member.getByRole("link", { name: PROJECT_NAME, exact: true }),
  ).toHaveCount(0);
  await member.goto(PROJECT_PATH);
  await expect(member.getByText(NOT_FOUND)).toBeVisible();
  await expect(member.getByText(PROJECT_NAME)).toHaveCount(0);
  await expect(member.getByText(ENTRY_DETAILS)).toHaveCount(0);
}

async function join(member: Page, code: string) {
  await member.goto("/");
  await member.getByLabel("Invite code").fill(code);
  await member.getByRole("button", { name: "Join project" }).click();
}

async function expectBack(member: Page, overseer: Page) {
  await expect(member).toHaveURL(PROJECT_PATH);
  await expect(
    member.getByRole("heading", { name: PROJECT_NAME, level: 2, exact: true }),
  ).toBeVisible();
  // Their entry is theirs again: not marked, and they can edit or delete it.
  const item = entryItem(member);
  await expect(item).toContainText(`${MEMBER_EMAIL} (you)`);
  await expect(item).not.toContainText("(removed)");
  await expect(item.getByRole("button", { name: "Edit" })).toBeVisible();
  await expect(item.getByRole("button", { name: "Delete" })).toBeVisible();

  await overseer.goto(PROJECT_PATH);
  await expect(entryItem(overseer)).not.toContainText("(removed)");
  await expect(
    overseer
      .getByRole("region", { name: "Contributors" })
      .getByRole("button", { name: `Remove ${MEMBER_EMAIL}` }),
  ).toBeVisible();
}

test("the overseer removes a contributor, who rejoins only with the current code", async ({
  browser,
}) => {
  const overseer = await signedIn(browser, OVERSEER_EMAIL);
  const member = await signedIn(browser, MEMBER_EMAIL);

  await overseer.goto(PROJECT_PATH);
  const firstCode = await inviteCode(overseer);

  // 1. Removed, keeping the code: they can rejoin with it.
  await removeMember(overseer, false);
  expect(await inviteCode(overseer)).toBe(firstCode);
  await expectShutOut(member);
  await join(member, firstCode);
  await expectBack(member, overseer);

  // 2. Removed, replacing the code: the old code joins nothing, the new
  // one brings them back.
  await removeMember(overseer, true);
  const secondCode = await inviteCode(overseer);
  expect(secondCode).not.toBe(firstCode);
  await expectShutOut(member);
  await join(member, firstCode);
  await expect(
    member.getByText("That invite code is not valid."),
  ).toBeVisible();
  await expect(member).toHaveURL("/");
  await join(member, secondCode);
  await expectBack(member, overseer);

  // 3. Replace code on its own: the code changes again.
  const invite = overseer.getByRole("region", { name: "Invite code" });
  await invite.getByRole("button", { name: "Replace code" }).click();
  await invite.getByRole("button", { name: "Replace the code" }).click();
  await expect(
    invite.getByText(
      "The invite code was replaced. The old code no longer works.",
    ),
  ).toBeVisible();
  await expect(invite.locator("code")).not.toHaveText(secondCode);
});
