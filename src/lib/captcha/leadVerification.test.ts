import assert from "node:assert/strict";
import test from "node:test";
import {
  SPAM_CHECK_FALLBACK,
  SPAM_CHECK_RECAPTCHA,
  verifyLeadSubmission,
  type LeadVerification,
  type LeadVerificationDeps,
} from "./leadVerification.ts";
import { LEAD_POW_MAX_AGE_MS, solveLeadProofOfWork } from "./proofOfWork.ts";
import {
  MAX_REMEMBERED_PROOFS,
  createProofReplayGuard,
} from "./proofReplayGuard.ts";
import { solveLeadProof } from "./leadProofClient.ts";
import type { CaptchaResult } from "./verify.ts";
import type { VerificationRoute } from "./route-rule.ts";
import { parseLeadFields } from "../leadValidation.ts";

const BITS = 8;
const ISSUED_AT = 1_800_000_000_000;

const LEAD = {
  firstName: "Jordan",
  lastName: "Rivers",
  email: "jordan@example.com",
  phone: "7045550199",
  budget: "$10k-$25k",
  message: "Please call me.",
  formKey: "contact-form",
  company_website: "",
  captchaToken: "",
};

const RECAPTCHA: VerificationRoute = { kind: "recaptcha" };

function verifier(result: CaptchaResult | Error): {
  verifyToken: NonNullable<LeadVerificationDeps["verifyToken"]>;
  calls: number;
} {
  const probe = {
    calls: 0,
    verifyToken: async (): Promise<CaptchaResult> => {
      probe.calls += 1;
      if (result instanceof Error) throw result;
      return result;
    },
  };
  return probe;
}

const REJECTED: CaptchaResult = {
  ok: false,
  error: "Please complete the security check and try again.",
  reason: "valid=false invalidReason=BROWSER_ERROR",
};

async function withProof(
  lead: Record<string, unknown>,
  issuedAt = ISSUED_AT,
  bits = BITS,
): Promise<Record<string, unknown>> {
  const bound = { ...lead, powIssuedAt: String(issuedAt) };
  return { ...bound, powNonce: await solveLeadProofOfWork(bound, bits) };
}

function deps(
  overrides: Partial<LeadVerificationDeps> = {},
): LeadVerificationDeps {
  return {
    route: () => RECAPTCHA,
    verifyToken: verifier(REJECTED).verifyToken,
    now: () => ISSUED_AT + 1_000,
    replayGuard: createProofReplayGuard(),
    powDifficultyBits: BITS,
    ...overrides,
  };
}

// --- reCAPTCHA route: reCAPTCHA alone never drops a lead ---------------------

const RECAPTCHA_FAILURES: ReadonlyArray<{
  name: string;
  result: CaptchaResult | Error;
}> = [
  {
    name: "an empty token",
    result: {
      ok: false,
      error: "Please complete the security check and try again.",
    },
  },
  { name: "BROWSER_ERROR", result: REJECTED },
  {
    name: "a low score",
    result: {
      ok: false,
      error: "x",
      reason: "valid=true challenge=FAILED score=0.1",
    },
  },
  {
    name: "an unreachable assessment",
    result: { ok: false, error: "Security check failed. Please try again." },
  },
  {
    name: "missing server config",
    result: { ok: false, error: "Lead protection is not configured." },
  },
  { name: "a verifier that throws", result: new Error("network") },
];

for (const failure of RECAPTCHA_FAILURES) {
  test(`reCAPTCHA ${failure.name} + a valid proof is delivered, labelled unverified`, async () => {
    const result = await verifyLeadSubmission(
      await withProof(LEAD),
      null,
      deps({ verifyToken: verifier(failure.result).verifyToken }),
    );
    assert.deepEqual(result, { ok: true, spamCheck: SPAM_CHECK_FALLBACK });
  });

  test(`reCAPTCHA ${failure.name} with no proof is rejected`, async () => {
    const result = await verifyLeadSubmission(
      LEAD,
      null,
      deps({ verifyToken: verifier(failure.result).verifyToken }),
    );
    assert.equal(result.ok, false);
  });
}

test("a reCAPTCHA pass is delivered labelled as verified and never touches the guard", async () => {
  const consumed: string[] = [];
  const result = await verifyLeadSubmission(
    LEAD,
    null,
    deps({
      verifyToken: verifier({ ok: true }).verifyToken,
      replayGuard: {
        consume: (key) => {
          consumed.push(key);
          return "claimed";
        },
      },
    }),
  );
  assert.deepEqual(result, { ok: true, spamCheck: SPAM_CHECK_RECAPTCHA });
  assert.deepEqual(consumed, []);
});

// --- Other routes are unchanged ----------------------------------------------

const OTHER_ROUTES: ReadonlyArray<VerificationRoute> = [
  { kind: "turnstile" },
  { kind: "reject", error: "Lead protection is not configured." },
];

for (const route of OTHER_ROUTES) {
  test(`${route.kind}: a failed challenge is rejected even with a valid proof`, async () => {
    const result = await verifyLeadSubmission(
      await withProof(LEAD),
      null,
      deps({ route: () => route }),
    );
    assert.deepEqual(result, {
      ok: false,
      error: "Please complete the security check and try again.",
    });
  });

  test(`${route.kind}: a passed challenge carries no spamCheck label`, async () => {
    const result = await verifyLeadSubmission(
      LEAD,
      null,
      deps({
        route: () => route,
        verifyToken: verifier({ ok: true }).verifyToken,
      }),
    );
    assert.deepEqual(result, { ok: true, spamCheck: null });
  });
}

// --- Preview bypass: replaces token verification only ------------------------

const BYPASS: VerificationRoute = { kind: "bypass" };
const TOKEN_REFUSED: CaptchaResult = {
  ok: false,
  error: "Please complete the security check and try again.",
};

test("bypass: an accepted token is delivered unlabelled and never touches the guard", async () => {
  const consumed: string[] = [];
  const result = await verifyLeadSubmission(
    await withProof(LEAD),
    null,
    deps({
      route: () => BYPASS,
      verifyToken: verifier({ ok: true }).verifyToken,
      replayGuard: {
        consume: (key) => {
          consumed.push(key);
          return "claimed";
        },
      },
    }),
  );
  assert.deepEqual(result, { ok: true, spamCheck: null });
  assert.deepEqual(consumed, []);
});

for (const failure of [TOKEN_REFUSED, new Error("verifier down")]) {
  test(`bypass: a refused token (${failure instanceof Error ? "throws" : "refused"}) + a valid proof takes the fallback and is labelled unverified`, async () => {
    const result = await verifyLeadSubmission(
      await withProof(LEAD),
      null,
      deps({ route: () => BYPASS, verifyToken: verifier(failure).verifyToken }),
    );
    assert.deepEqual(result, { ok: true, spamCheck: SPAM_CHECK_FALLBACK });
  });
}

test("bypass: the fallback claims through the same guard as reCAPTCHA, so a replay is refused", async () => {
  const replayGuard = createProofReplayGuard();
  const proven = await withProof(LEAD);
  const run = (): Promise<LeadVerification> =>
    verifyLeadSubmission(
      proven,
      null,
      deps({
        route: () => BYPASS,
        verifyToken: verifier(TOKEN_REFUSED).verifyToken,
        replayGuard,
      }),
    );
  assert.deepEqual(await run(), { ok: true, spamCheck: SPAM_CHECK_FALLBACK });
  assert.deepEqual(await run(), {
    ok: false,
    error:
      "We couldn't verify this submission. Please try again or contact us directly.",
  });
});

for (const [name, lead] of [
  ["no proof", LEAD],
  ["a proof for other fields", { ...LEAD, message: "changed" }],
] as const) {
  test(`bypass: a refused token + ${name} is rejected`, async () => {
    const proven = await withProof(LEAD);
    const result = await verifyLeadSubmission(
      name === "no proof" ? lead : { ...proven, ...lead },
      null,
      deps({
        route: () => BYPASS,
        verifyToken: verifier(TOKEN_REFUSED).verifyToken,
      }),
    );
    assert.equal(result.ok, false);
  });
}

// --- The proof is bound to every forwarded field ------------------------------

function without(
  record: Record<string, unknown>,
  key: string,
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(record).filter(([name]) => name !== key),
  );
}

const TAMPERING: ReadonlyArray<{
  name: string;
  tamper: (lead: Record<string, unknown>) => Record<string, unknown>;
}> = [
  {
    name: "a different email",
    tamper: (l) => ({ ...l, email: "other@example.com" }),
  },
  {
    name: "a different first name",
    tamper: (l) => ({ ...l, firstName: "Someone" }),
  },
  {
    name: "a different last name",
    tamper: (l) => ({ ...l, lastName: "Else" }),
  },
  { name: "a different phone", tamper: (l) => ({ ...l, phone: "7045550100" }) },
  {
    name: "a changed extra field",
    tamper: (l) => ({ ...l, message: "spam link" }),
  },
  {
    name: "an added extra field",
    tamper: (l) => ({ ...l, website: "http://spam.example" }),
  },
  { name: "a removed extra field", tamper: (l) => without(l, "budget") },
  {
    name: "whitespace in the email",
    tamper: (l) => ({ ...l, email: ` ${String(l.email)}` }),
  },
  {
    name: "a refreshed timestamp",
    tamper: (l) => ({ ...l, powIssuedAt: String(ISSUED_AT + 1) }),
  },
  { name: "no timestamp", tamper: (l) => without(l, "powIssuedAt") },
  {
    name: "a numeric timestamp",
    tamper: (l) => ({ ...l, powIssuedAt: Number(l.powIssuedAt) }),
  },
  {
    name: "a different form key (inbox routing)",
    tamper: (l) => ({ ...l, formKey: "careers-form" }),
  },
  {
    name: "an added legacy form_key",
    tamper: (l) => ({ ...l, form_key: "careers-form" }),
  },
  {
    name: "changed attribution context",
    tamper: (l) => ({ ...l, context: { url: "https://x.test/?gclid=stolen" } }),
  },
  {
    name: "a filled honeypot",
    tamper: (l) => ({ ...l, company_website: "bot" }),
  },
  { name: "an added non-string field", tamper: (l) => ({ ...l, guests: 3 }) },
  { name: "no nonce", tamper: (l) => without(l, "powNonce") },
  {
    name: "a numeric nonce",
    tamper: (l) => ({ ...l, powNonce: Number(l.powNonce) }),
  },
  {
    name: "a hex nonce",
    tamper: (l) => ({ ...l, powNonce: `0x${String(l.powNonce)}` }),
  },
];

// 20 bits, solved once: at 8 bits a tampered lead could still clear the target
// by chance (1 in 256), so a rejection there would prove little.
const TAMPER_BITS = 20;
const solvedForTampering = withProof(LEAD, ISSUED_AT, TAMPER_BITS);

test("the untampered lead used below is itself accepted", async () => {
  const result = await verifyLeadSubmission(
    await solvedForTampering,
    null,
    deps({ powDifficultyBits: TAMPER_BITS }),
  );
  assert.equal(result.ok, true);
});

for (const { name, tamper } of TAMPERING) {
  test(`a proof replayed with ${name} is rejected`, async () => {
    const result = await verifyLeadSubmission(
      tamper(await solvedForTampering),
      null,
      deps({ powDifficultyBits: TAMPER_BITS }),
    );
    assert.equal(result.ok, false);
  });
}

test("changing only the verification fields does not invalidate the proof", async () => {
  const lead = await withProof(LEAD);
  const result = await verifyLeadSubmission(
    {
      ...lead,
      captchaToken: "another",
      turnstileToken: "legacy",
      captchaAction: "lead_submit",
    },
    null,
    deps(),
  );
  assert.equal(result.ok, true);
});

// --- Freshness and single use --------------------------------------------------

const TIMING: ReadonlyArray<{
  name: string;
  offsetMs: number;
  accepted: boolean;
}> = [
  { name: "immediately", offsetMs: 0, accepted: true },
  { name: "at the window edge", offsetMs: LEAD_POW_MAX_AGE_MS, accepted: true },
  {
    name: "1ms past the window",
    offsetMs: LEAD_POW_MAX_AGE_MS + 1,
    accepted: false,
  },
  {
    name: "with a timestamp 4s ahead (instance skew)",
    offsetMs: -4_000,
    accepted: true,
  },
  { name: "with a timestamp 6s ahead", offsetMs: -6_000, accepted: false },
  {
    name: "with a timestamp a day ahead",
    offsetMs: -86_400_000,
    accepted: false,
  },
];

for (const { name, offsetMs, accepted } of TIMING) {
  test(`a fresh proof submitted ${name} is ${accepted ? "accepted" : "rejected"}`, async () => {
    const result = await verifyLeadSubmission(
      await withProof(LEAD),
      null,
      deps({ now: () => ISSUED_AT + offsetMs }),
    );
    assert.equal(result.ok, accepted);
  });
}

async function submitTwice(
  second: (first: Record<string, unknown>) => Record<string, unknown>,
  secondAt: number,
): Promise<[boolean, boolean]> {
  const request = await withProof(LEAD);
  const guard = createProofReplayGuard();
  const first = await verifyLeadSubmission(
    { ...request },
    null,
    deps({ replayGuard: guard, now: () => ISSUED_AT }),
  );
  const again = await verifyLeadSubmission(
    second({ ...request }),
    null,
    deps({ replayGuard: guard, now: () => ISSUED_AT + secondAt }),
  );
  return [first.ok, again.ok];
}

test("an identical fallback request submitted twice is rejected the second time", async () => {
  assert.deepEqual(await submitTwice((r) => r, 1_000), [true, false]);
  assert.deepEqual(await submitTwice((r) => r, 0), [true, false]);
  assert.deepEqual(await submitTwice((r) => r, LEAD_POW_MAX_AGE_MS), [
    true,
    false,
  ]);
});

test("a replay with a different token or transport fields is still rejected", async () => {
  assert.deepEqual(
    await submitTwice((r) => ({ ...r, captchaToken: "new" }), 1_000),
    [true, false],
  );
  assert.deepEqual(
    await submitTwice((r) => ({ ...r, turnstileToken: "legacy" }), 1_000),
    [true, false],
  );
});

test("two different leads in the same millisecond are both accepted", async () => {
  const guard = createProofReplayGuard();
  for (const email of ["a@example.com", "b@example.com"]) {
    const result = await verifyLeadSubmission(
      await withProof({ ...LEAD, email }),
      null,
      deps({ replayGuard: guard }),
    );
    assert.equal(result.ok, true, email);
  }
});

test("a full guard refuses new proofs without forgetting unexpired ones", async () => {
  const guard = createProofReplayGuard();
  for (let i = 0; i < MAX_REMEMBERED_PROOFS; i += 1) {
    assert.equal(guard.consume(`flood-${i}`, ISSUED_AT, ISSUED_AT), "claimed");
  }
  assert.equal(
    guard.consume("new", ISSUED_AT, ISSUED_AT + LEAD_POW_MAX_AGE_MS),
    "capacity",
  );
  assert.equal(
    guard.consume("flood-0", ISSUED_AT, ISSUED_AT + LEAD_POW_MAX_AGE_MS),
    "replay",
  );
  const result = await verifyLeadSubmission(
    await withProof(LEAD),
    null,
    deps({ replayGuard: guard }),
  );
  assert.equal(result.ok, false);
  const later = ISSUED_AT + LEAD_POW_MAX_AGE_MS + 1;
  assert.equal(guard.consume("new", later, later), "claimed");
});

test("a proof window shorter than Keystone's 2-minute same-contact dedup window", () => {
  assert.ok(LEAD_POW_MAX_AGE_MS < 2 * 60_000);
});

// --- Browser and server agree ---------------------------------------------------
//
// The client solves over the object it is about to send; the server verifies
// the parsed JSON body. Each side passing its own tests proves nothing about
// whether they agree, so these run the real client helper, a JSON round trip
// and the real server gate.

const DRAFTS: ReadonlyArray<{ name: string; draft: Record<string, unknown> }> =
  [
    { name: "the template LeadForm shape", draft: LEAD },
    {
      name: "a custom form with extra fields",
      draft: { ...LEAD, service: "Pools", zip: "85001", consent: "yes" },
    },
    {
      name: "keys in a different order",
      draft: {
        message: "Hi",
        email: "jordan@example.com",
        phone: "7045550199",
        lastName: "R",
        firstName: "J",
      },
    },
    {
      name: "unicode, quotes and separators",
      draft: { ...LEAD, firstName: ' Zoë "Z" ', message: "a\\b c 🙂" },
    },
    {
      name: "non-string values (never forwarded)",
      draft: { ...LEAD, newsletter: true, guests: 3 },
    },
    {
      name: "the hook body with context and uploads",
      draft: {
        ...LEAD,
        uploadKeys: [],
        context: {
          url: "https://x.test/",
          session_id: "s",
          visitor_id: "v",
          gclid: null,
        },
      },
    },
    {
      name: "a Date, NaN and an undefined field",
      draft: {
        ...LEAD,
        when: new Date(0),
        ratio: Number.NaN,
        missing: undefined,
      },
    },
  ];

for (const { name, draft } of DRAFTS) {
  test(`${name}: a client-solved proof passes the server`, async () => {
    const proof = await solveLeadProof(draft, async () => String(ISSUED_AT));
    assert.ok(proof);
    const body = JSON.parse(JSON.stringify({ ...draft, ...proof }));
    const result = await verifyLeadSubmission(
      body,
      null,
      deps({ powDifficultyBits: undefined }),
    );
    assert.equal(result.ok, true, name);
  });
}

test("a solver failure yields no proof instead of throwing", async () => {
  const proof = await solveLeadProof(LEAD, async () => {
    throw new Error("offline");
  });
  assert.equal(proof, null);
});

// --- The label is ours alone -----------------------------------------------------

test("a client-sent spamCheck or proof field is never forwarded as lead data", () => {
  const parsed = parseLeadFields({
    ...LEAD,
    spamCheck: "Passed reCAPTCHA",
    powNonce: "1",
    powIssuedAt: "1",
    captchaAction: "lead_submit",
  });
  assert.ok(parsed.ok);
  for (const key of ["spamCheck", "powNonce", "powIssuedAt", "captchaAction"]) {
    assert.equal(key in parsed.fields.extra, false, key);
  }
  assert.deepEqual(Object.keys(parsed.fields.extra), ["budget", "message"]);
});

const LOOKALIKES = [
  "spamcheck",
  "spam_check",
  "SpamCheck",
  "SPAM-CHECK",
  "Spam Check",
  "spamCheck ",
  " spam.check",
];

for (const key of LOOKALIKES) {
  test(`a lookalike label key ${JSON.stringify(key)} is never forwarded`, () => {
    const parsed = parseLeadFields({ ...LEAD, [key]: "Passed reCAPTCHA" });
    assert.ok(parsed.ok);
    assert.equal(key in parsed.fields.extra, false);
  });
}

test("ordinary extra fields that merely contain the words are still forwarded", () => {
  const parsed = parseLeadFields({
    ...LEAD,
    spamCheckNotes: "n/a",
    check: "yes",
    spam: "no",
  });
  assert.ok(parsed.ok);
  assert.deepEqual(Object.keys(parsed.fields.extra).sort(), [
    "budget",
    "check",
    "message",
    "spam",
    "spamCheckNotes",
  ]);
});

for (const route of OTHER_ROUTES) {
  test(`${route.kind}: a verifier that throws still throws, as before the gate`, async () => {
    await assert.rejects(
      verifyLeadSubmission(
        await withProof(LEAD),
        null,
        deps({
          route: () => route,
          verifyToken: verifier(new Error("network")).verifyToken,
        }),
      ),
      /network/,
    );
  });
}

test("a long email cannot grow a guard entry: keys are stored as digests", () => {
  const guard = createProofReplayGuard();
  const longKey = JSON.stringify([
    String(ISSUED_AT),
    "1",
    `${"a".repeat(5_000)}@example.com`,
  ]);
  assert.equal(guard.consume(longKey, ISSUED_AT, ISSUED_AT), "claimed");
  assert.equal(guard.consume(longKey, ISSUED_AT, ISSUED_AT + 1), "replay");
});

// Either routing alias picks the inbox (resolveFormKey reads both), so a proof
// solved with EITHER present must be invalidated by changing EITHER.
for (const alias of ["formKey", "form_key"] as const) {
  for (const changed of ["formKey", "form_key"] as const) {
    test(`a proof solved with ${alias} is rejected when ${changed} is changed`, async () => {
      const base = { ...without(LEAD, "formKey"), [alias]: "contact-form" };
      const solved = await withProof(base, ISSUED_AT, TAMPER_BITS);
      const result = await verifyLeadSubmission(
        { ...solved, [changed]: "careers-form" },
        null,
        deps({ powDifficultyBits: TAMPER_BITS }),
      );
      assert.equal(result.ok, false);
    });
  }
}

// The gate verifies the raw parsed body and parseLeadFields coerces it
// afterwards, so a string and a JSON primitive that bound identically would let
// a captured proof be replayed with a field's type swapped. Both directions.
const TYPE_SWAPS: ReadonlyArray<{
  solvedWith: unknown;
  replayedWith: unknown;
}> = [
  { solvedWith: "null", replayedWith: null },
  { solvedWith: null, replayedWith: "null" },
  { solvedWith: "true", replayedWith: true },
  { solvedWith: false, replayedWith: "false" },
  { solvedWith: "0", replayedWith: 0 },
  { solvedWith: 12, replayedWith: "12" },
  { solvedWith: "[]", replayedWith: [] },
  { solvedWith: "{}", replayedWith: {} },
];

for (const { solvedWith, replayedWith } of TYPE_SWAPS) {
  test(`a proof solved with message ${JSON.stringify(solvedWith)} is rejected with ${JSON.stringify(replayedWith)}`, async () => {
    const solved = await withProof(
      { ...LEAD, message: solvedWith },
      ISSUED_AT,
      TAMPER_BITS,
    );
    const result = await verifyLeadSubmission(
      { ...solved, message: replayedWith },
      null,
      deps({ powDifficultyBits: TAMPER_BITS }),
    );
    assert.equal(result.ok, false);
  });
}
