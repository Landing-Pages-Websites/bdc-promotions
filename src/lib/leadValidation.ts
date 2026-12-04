import { MAX_UPLOAD_FILES, UPLOAD_KEYS_FIELD } from "./leadUploads";
/**
 * Website lead-field contract — same email/phone rules as landing-page-forms
 * Hard Rules #4 and #4b. Shared by the form UI, the submit hook, and `/api/lead`.
 */

export const EMAIL_PATTERN =
  "[A-Za-z0-9._%+\\-]+@[A-Za-z0-9.\\-]+\\.[A-Za-z]{2,}";
export const EMAIL_REGEX = new RegExp(`^${EMAIL_PATTERN}$`);

export const HONEYPOT_FIELD_NAME = "company_website";

export const isValidEmail = (value: unknown): boolean =>
  typeof value === "string" && EMAIL_REGEX.test(value.trim());

export function formatPhone(value: string): string {
  const digits = value.replace(/\D/g, "").slice(0, 10);
  if (digits.length === 0) return "";
  if (digits.length <= 3) return `(${digits}`;
  if (digits.length <= 6) return `(${digits.slice(0, 3)}) ${digits.slice(3)}`;
  return `(${digits.slice(0, 3)}) ${digits.slice(3, 6)}-${digits.slice(6)}`;
}

export function isValidPhone(value: string): boolean {
  return value.replace(/\D/g, "").length === 10;
}

export function phoneDigits(value: string): string {
  return value.replace(/\D/g, "").slice(0, 10);
}

export interface ValidatedLeadFields {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  extra: Record<string, string>;
  /** Storage keys for files already uploaded, in the order they were chosen. */
  uploadKeys: string[];
}

/**
 * What MEGA stamps a submission with when it declares no usable form key.
 *
 * Also what `<LeadForm />` sends by default, so a site that never declares a
 * second form keeps the registry row and routing rule it already has.
 */
export const DEFAULT_FORM_KEY = "contact-form";

/**
 * Which of the site's forms produced this lead.
 *
 * The browser is the only thing that can send this, so it is checked against
 * what the site itself declared: an unconstrained value would let a visitor
 * choose which of the customer's inboxes receives their submission. Anything
 * unrecognised falls back rather than rejecting, matching MEGA's own stance
 * that the lead is worth more than the precision of its label.
 */
export function resolveFormKey(
  declared: readonly string[],
  payload: Record<string, unknown>,
): string {
  // Both spellings are accepted. `formKey` is what this template's own
  // <LeadForm /> sends; `form_key` is the wire name MEGA uses downstream and
  // what a hand-written client or a provisioning bot naturally reaches for.
  // Accepting one and not the other means the other silently resolves to
  // contact-form, which reads as routing not working rather than as a typo.
  // Selected on PRESENCE, not on truthiness. `??` treats an explicitly sent
  // `"formKey": null` as absent, so `{"formKey": null, "form_key": "x"}`
  // would resolve to `x` — the alias overriding an explicit refusal.
  const value = "formKey" in payload ? payload.formKey : payload.form_key;
  if (typeof value !== "string") return DEFAULT_FORM_KEY;
  return declared.includes(value) ? value : DEFAULT_FORM_KEY;
}

const MAX_NAME = 200;

/**
 * Storage keys the browser reports having uploaded.
 *
 * Only shape is checked. Whether a key really belongs to this site is not
 * knowable here and is not guessed at: MEGA attaches a file to a lead only when
 * the key's own customer segment matches the lead's customer, so a key from
 * anywhere else is discarded there rather than trusted here.
 *
 * Anything unexpected yields no keys, which costs the attachments and never the
 * enquiry.
 */
function parseUploadKeys(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const keys: string[] = [];
  for (const entry of value) {
    if (typeof entry !== "string") continue;
    if (entry.length === 0 || entry.length > 512) continue;
    if (!entry.startsWith("lead-uploads/")) continue;
    if (entry.includes("..")) continue;
    keys.push(entry);
    if (keys.length >= MAX_UPLOAD_FILES) break;
  }
  return keys;
}

/**
 * Fields that are never lead data, so never forwarded inside `form_data`.
 * Everything else a client sends as a string is forwarded as an extra field.
 */
const RESERVED_LEAD_FIELDS: ReadonlySet<string> = new Set([
  "firstName",
  "lastName",
  "email",
  "phone",
  // Both spellings are reserved. `captchaToken` is canonical; `turnstileToken`
  // is the legacy wire name, still sent by every deployed site and by the
  // go-live form-registration curl. Reserving only the canonical one would let
  // the legacy field ride into `form_data` and render as a lead field called
  // "Turnstile Token" in the customer's notification email.
  "captchaToken",
  "turnstileToken",
  "context",
  "uploadKeys",
  "uploadCapability",
  "uploadSignedKeys",
  // Reserved so it can never arrive as an ordinary extra field. Upload keys
  // are forwarded under this name, and a client that could set it directly
  // would be naming stored objects rather than describing its own files.
  UPLOAD_KEYS_FIELD,
  HONEYPOT_FIELD_NAME,
  // Form identity is transport, not lead data. Left in `extra` it would ride
  // inside `form_data` and render as a field called "Form Key" in the
  // customer's notification email, on top of travelling correctly top-level.
  "formKey",
  "form_key",
  // Verification, attached and judged by the server. `spamCheck` is reserved
  // so a client can never forge the label the server writes for the customer.
  "captchaAction",
  "powNonce",
  "powIssuedAt",
  "spamCheck",
]);

/**
 * The server-written label must not be imitable under a lookalike name either:
 * a notification email that humanises keys would render `spam_check` or
 * "Spam Check" beside the real label. Any extra whose name normalises to this
 * is dropped.
 */
const LABEL_KEY_NORMALISED = "spamcheck";

function isLabelLookalike(key: string): boolean {
  return key.toLowerCase().replace(/[^a-z0-9]/g, "") === LABEL_KEY_NORMALISED;
}


/**
 * Names of the client-sent string fields forwarded as extras, in the order the
 * client sent them: that order is the field order of the customer's
 * notification email, so it must not change.
 */
function extraFieldNames(input: Record<string, unknown>): string[] {
  return Object.keys(input).filter(
    (key) => isExtraFieldName(key) && typeof input[key] === "string",
  );
}

/**
 * Whether a field of this name, sent as a string, reaches the lead record as an
 * extra (`form_data.<name>`). The route's rule, and the base of every
 * client-side helper's, so no helper can send a name the route would drop.
 */
export function isExtraFieldName(name: string): boolean {
  return !RESERVED_LEAD_FIELDS.has(name) && !isLabelLookalike(name);
}

const SENDABLE_NAME_PATTERN = /^[A-Za-z][A-Za-z0-9_]{0,39}$/;

/**
 * The names this template's own forms and links send as extra fields: an extra
 * field name (above) that is also camelCase-style letters, digits and `_`.
 * Narrower than the route on purpose, so the inputs a captcha injects
 * (`cf-turnstile-response`) are never sent, while deployed forms that already
 * send other names keep being forwarded.
 */
export function isSendableFieldName(name: string): boolean {
  // `constructor`, `toString` and the like would read as present on any
  // plain object, so a form could never tell them apart from a real answer.
  return (
    SENDABLE_NAME_PATTERN.test(name) &&
    !(name in Object.prototype) &&
    isExtraFieldName(name)
  );
}

/** The four fields every lead must carry, in the order a form asks for them. */
export const REQUIRED_LEAD_FIELDS: readonly string[] = [
  "firstName",
  "lastName",
  "email",
  "phone",
];

const REQUIRED_FIELD_ERRORS: Readonly<Record<string, string>> = {
  firstName: "Please enter your first name.",
  lastName: "Please enter your last name.",
  email: "Enter a valid email address (e.g. you@company.com).",
  phone: "Please enter a valid 10-digit phone number.",
};

/**
 * Why a required field's value is refused, or null when it is fine. The one
 * statement of the contact-field rules, asked by this route and by every form.
 */
export function requiredFieldError(name: string, value: unknown): string | null {
  const text = typeof value === "string" ? value.trim() : "";
  const ok =
    name === "email"
      ? isValidEmail(text)
      : name === "phone"
        ? isValidPhone(text)
        : text !== "" && text.length <= MAX_NAME;
  return ok ? null : (REQUIRED_FIELD_ERRORS[name] ?? `Please fill in ${name}.`);
}

export function parseLeadFields(input: Record<string, unknown>):
  | {
      ok: true;
      fields: ValidatedLeadFields;
    }
  | { ok: false; error: string } {
  for (const name of REQUIRED_LEAD_FIELDS) {
    const error = requiredFieldError(name, input[name]);
    if (error !== null) return { ok: false, error };
  }
  const read = (name: string): string => (input[name] as string).trim();
  const firstName = read("firstName");
  const lastName = read("lastName");
  const email = read("email");
  const phoneRaw = input.phone as string;

  const extra: Record<string, string> = {};
  for (const name of extraFieldNames(input)) {
    extra[name] = input[name] as string;
  }

  return {
    ok: true,
    fields: {
      firstName,
      lastName,
      email,
      phone: phoneDigits(phoneRaw),
      extra,
      uploadKeys: parseUploadKeys(input.uploadKeys),
    },
  };
}

/**
 * The challenge token this submission presents, under either wire name.
 *
 * `captchaToken` is canonical. `turnstileToken` is accepted because every
 * deployed site, and the go-live form-registration `curl` in the provisioning
 * runbook, still send that name; dropping it would break lead capture on the
 * whole existing fleet the moment this file is synced.
 *
 * Selected on PRESENCE, exactly as `resolveFormKey` above selects its own alias,
 * and for the same reason: `??` would treat an explicitly sent
 * `"captchaToken": null` as absent, so `{"captchaToken": null,
 * "turnstileToken": "x"}` would resolve to `x` — the legacy alias overriding an
 * explicit refusal. Presence also makes an empty `captchaToken` fail closed
 * rather than falling through.
 */
export function readCaptchaToken(payload: Record<string, unknown>): unknown {
  return "captchaToken" in payload
    ? payload.captchaToken
    : payload.turnstileToken;
}
