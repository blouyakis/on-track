import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

// #43: the password reset email must link to /auth/reset with a token_hash,
// the form the route verifies, so the link works in any browser. The hosted
// project's template must say the same (README, "Password reset settings").
const root = process.cwd();
const template = readFileSync(
  join(root, "supabase/templates/recovery.html"),
  "utf8",
);
const config = readFileSync(join(root, "supabase/config.toml"), "utf8");

describe("the password reset email template", () => {
  test("links to the redirect URL with a recovery token_hash", () => {
    expect(template).toContain(
      'href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery"',
    );
  });

  // The default link goes through PKCE, which only works in the browser
  // that asked for it.
  test("does not use the default confirmation link", () => {
    expect(template).not.toContain("{{ .ConfirmationURL }}");
  });

  test("is the template the local Supabase stack sends", () => {
    expect(config).toMatch(
      /\[auth\.email\.template\.recovery\][^[]*content_path = "\.\/supabase\/templates\/recovery\.html"/,
    );
  });
});
