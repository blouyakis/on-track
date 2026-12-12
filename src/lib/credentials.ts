// Validation for the sign-up and sign-in forms. The server actions run it on
// every submission; the browser's own checks are for convenience only.

export type CredentialField = "email" | "password";

export type CredentialsInput = Record<CredentialField, string>;

export type CredentialsMode = "sign-up" | "sign-in";

export type CredentialError = {
  field: CredentialField;
  message: string;
};

// The longest address the mail standards allow.
const EMAIL_MAX_LENGTH = 254;
export const PASSWORD_MIN_LENGTH = 8;
// Supabase Auth hashes passwords with bcrypt, which reads at most 72 bytes.
const PASSWORD_MAX_BYTES = 72;

// One @, something on each side of it, and a dot in the domain. Whether the
// address exists is for the auth provider to find out.
const EMAIL_SHAPE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function emailError(email: string): string | null {
  const trimmed = email.trim();
  if (trimmed === "") return "Email is required.";
  if (trimmed.length > EMAIL_MAX_LENGTH || !EMAIL_SHAPE.test(trimmed)) {
    return "Enter a valid email address.";
  }
  return null;
}

// The password is never trimmed: spaces are legitimate characters in one.
function passwordError(password: string, mode: CredentialsMode): string | null {
  if (password === "") return "Password is required.";
  // An existing account's password is whatever it already is, so the length
  // rules apply only when a password is being chosen.
  if (mode === "sign-in") return null;
  if (password.length < PASSWORD_MIN_LENGTH) {
    return `Password must be at least ${PASSWORD_MIN_LENGTH} characters.`;
  }
  // More characters than bytes allowed is always too long, and this message
  // is the clearer one for the usual case of plain letters and digits.
  if (password.length > PASSWORD_MAX_BYTES) {
    return `Password must be ${PASSWORD_MAX_BYTES} characters or fewer.`;
  }
  // The limit is in bytes, and a character outside plain ASCII takes two to
  // four of them, so a password can be over it with fewer characters.
  if (new TextEncoder().encode(password).length > PASSWORD_MAX_BYTES) {
    return "Password is too long. Accented letters and emoji count as more than one character.";
  }
  return null;
}

// Errors come back in form order: email, then password.
export function validateCredentials(
  input: CredentialsInput,
  mode: CredentialsMode,
): CredentialError[] {
  const errors: CredentialError[] = [];

  const email = emailError(input.email);
  if (email) errors.push({ field: "email", message: email });

  const password = passwordError(input.password, mode);
  if (password) errors.push({ field: "password", message: password });

  return errors;
}

// #43: changing a password on the Account page, and choosing a new one after
// a reset link, where the current password is not known.
export type PasswordChangeField = "current" | "password" | "confirm";

export type PasswordChangeInput = Record<PasswordChangeField, string>;

export type PasswordChangeMode = "change" | "reset";

export type PasswordChangeError = {
  field: PasswordChangeField;
  message: string;
};

// Errors come back in form order: current, new, confirmation.
export function validatePasswordChange(
  input: PasswordChangeInput,
  mode: PasswordChangeMode,
): PasswordChangeError[] {
  const errors: PasswordChangeError[] = [];

  if (mode === "change" && input.current === "") {
    errors.push({ field: "current", message: "Current password is required." });
  }

  const password =
    input.password === ""
      ? "New password is required."
      : passwordError(input.password, "sign-up");
  if (password) {
    errors.push({ field: "password", message: password });
  } else if (mode === "change" && input.password === input.current) {
    errors.push({
      field: "password",
      message: "Choose a password different from your current one.",
    });
  }

  if (input.password !== "" && input.confirm !== input.password) {
    errors.push({ field: "confirm", message: "The passwords do not match." });
  }

  return errors;
}
