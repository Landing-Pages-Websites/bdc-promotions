import assert from "node:assert/strict";
import test, { afterEach, beforeEach } from "node:test";
import { NextRequest } from "next/server";
import { solveLeadProof } from "@/lib/captcha/leadProofClient";
import {
  CLOUDFLARE_TURNSTILE_TEST_SECRET_KEYS,
  CLOUDFLARE_TURNSTILE_TEST_SITE_KEYS,
  STAGING_BYPASS_SITE_KEY,
} from "@/lib/captcha/provider";
import { PREVIEW_TEST_ONLY_ERROR } from "@/lib/captcha/previewLeadGate";

/**
 * `/api/lead` end to end with the receiver stubbed. The Preview bypass must
 * replace only captcha-token verification: a proof-of-work fallback request runs
 * the same verify, claim and deliver sequence on Preview as in production.
 * Preview also admits test leads only (a gomega.ai contact), refused with a 403
 * before verification or forwarding.
 */

const CLAIM_TOKEN = "a".repeat(64);
const REAL_KEY = "6Lc-real-production-key";
const KEEP_ENV = [
  "NEXT_PUBLIC_CAPTCHA_PROVIDER",
  "NEXT_PUBLIC_RECAPTCHA_SITE_KEY",
  "LEAD_PROOF_CLAIM_TOKEN",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "TURNSTILE_SECRET_KEY",
  "TURNSTILE_SECRET",
  "VERCEL_ENV",
] as const;

interface Forwarded {
  headers: Record<string, string>;
  body: Record<string, unknown>;
}

const saved = new Map<string, string | undefined>();
const realFetch = globalThis.fetch;
let forwarded: Forwarded[] = [];
let receiver: (call: number) => Response | Error = () =>
  Response.json({ ok: true, proof_claim: "claimed" });

beforeEach(() => {
  for (const key of KEEP_ENV) saved.set(key, process.env[key]);
  process.env.NEXT_PUBLIC_CAPTCHA_PROVIDER = "recaptcha";
  process.env.LEAD_PROOF_CLAIM_TOKEN = CLAIM_TOKEN;
  for (const key of [
    "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
    "TURNSTILE_SECRET_KEY",
    "TURNSTILE_SECRET",
    "VERCEL_ENV",
  ]) {
    delete process.env[key];
  }
  forwarded = [];
  receiver = () => Response.json({ ok: true, proof_claim: "claimed" });
  globalThis.fetch = (async (_url, init) => {
    forwarded.push({
      headers: (init?.headers ?? {}) as Record<string, string>,
      body: JSON.parse(String(init?.body)) as Record<string, unknown>,
    });
    const next = receiver(forwarded.length);
    if (next instanceof Error) throw next;
    return next;
  }) as typeof fetch;
});

afterEach(() => {
  globalThis.fetch = realFetch;
  for (const key of KEEP_ENV) {
    const value = saved.get(key);
    if (value === undefined) delete process.env[key];
    else process.env[key] = value;
  }
});

let counter = 0;
const CONTEXT = {
  url: "https://example.com/",
  session_id: "s",
  visitor_id: "v",
};

async function lead(extra: Record<string, unknown> = {}) {
  counter += 1;
  const fields = {
    firstName: "Jordan",
    lastName: "Rivers",
    // The go-live QA marker shape, which Keystone delivers to test recipients.
    email: `golive-qa+route-test-${counter}.${Date.now()}@gomega.ai`,
    phone: "7045550199",
    company_website: "",
    context: CONTEXT,
    ...extra,
  };
  const proof = await solveLeadProof(fields, async () => String(Date.now()));
  assert.ok(proof);
  return { ...fields, ...proof };
}

async function post(payload: Record<string, unknown>) {
  const { POST } = await import("./route");
  const response = await POST(
    new NextRequest("https://preview.example.com/api/lead", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
  );
  return { status: response.status, body: (await response.json()) as unknown };
}

function onPreview(): void {
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY = STAGING_BYPASS_SITE_KEY;
}

const TOKENLESS = [
  { name: "an absent token", extra: {} },
  { name: "an empty token", extra: { captchaToken: "" } },
  { name: "a blank token", extra: { captchaToken: "   " } },
  { name: "a null token", extra: { captchaToken: null } },
];

for (const { name, extra } of TOKENLESS) {
  test(`preview + a valid proof with ${name} is claimed at the receiver and delivered`, async () => {
    onPreview();
    const result = await post(await lead(extra));
    assert.equal(result.status, 200);
    assert.equal(forwarded.length, 1);
    assert.equal(forwarded[0].headers["x-mega-proof-claim-token"], CLAIM_TOKEN);
    assert.ok(forwarded[0].body.proof_claim);
    const formData = forwarded[0].body.form_data as Record<string, unknown>;
    assert.match(String(formData.spamCheck), /^Unverified/);
  });
}

test("preview + a junk captcha token is still bypassed: no claim, no label", async () => {
  onPreview();
  for (const captchaToken of ["junk", "provisioning-preview"]) {
    assert.equal((await post(await lead({ captchaToken }))).status, 200);
  }
  assert.equal(forwarded.length, 2);
  for (const call of forwarded) {
    assert.equal("proof_claim" in call.body, false);
    assert.equal("x-mega-proof-claim-token" in call.headers, false);
    assert.equal("spamCheck" in (call.body.form_data as object), false);
  }
});

test("preview + a replayed proof is a duplicate (403)", async () => {
  onPreview();
  const proven = await lead();
  assert.equal((await post(proven)).status, 200);
  // Another serving instance has no memory of it: the receiver is the authority.
  receiver = () => Response.json({ ok: false }, { status: 409 });
  const replay = await post(proven);
  assert.equal(replay.status, 403);
});

for (const [name, step] of [
  ["a 503", () => new Response("down", { status: 503 })],
  ["a network error", () => new Error("connect")],
  ["a 200 without the claim marker", () => Response.json({ ok: true })],
] as const) {
  test(`preview + a claim the receiver cannot settle (${name}) fails closed`, async () => {
    onPreview();
    receiver = step;
    const result = await post(await lead());
    assert.equal(result.status, 502);
  });
}

test("preview + no claim credential fails closed without calling the receiver", async () => {
  onPreview();
  delete process.env.LEAD_PROOF_CLAIM_TOKEN;
  assert.equal((await post(await lead())).status, 502);
  assert.equal(forwarded.length, 0);
});

test("preview + no proof and no token is rejected before the receiver", async () => {
  onPreview();
  const result = await post({ ...(await lead()), powNonce: "0" });
  assert.equal(result.status, 403);
  assert.equal(forwarded.length, 0);
});

test("production (a real key) is unchanged: a junk token is never bypassed", async () => {
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY = REAL_KEY;
  const noProof = await post({
    ...(await lead({ captchaToken: "junk" })),
    powNonce: "0",
  });
  assert.equal(noProof.status, 403);
  assert.equal(forwarded.length, 0);
});

const NON_TEST_EMAILS = [
  "customer@example.com",
  "jordan@gmail.com",
  "x@notgomega.ai",
  "x@gomega.ai.evil.com",
  "gomega.ai@evil.com",
  "x@evilgomega.ai",
  "x@gomega.aix.com",
  "x@gomega.com",
  "gomega.ai",
];

for (const email of NON_TEST_EMAILS) {
  test(`preview + a non-test email (${email}) is refused 403 before verification`, async () => {
    onPreview();
    const payload = { ...(await lead({ email, captchaToken: "junk" })) };
    const result = await post(payload);
    // An address the form's own validation rejects never reaches the gate.
    assert.ok(result.status === 403 || result.status === 400);
    if (result.status === 403) {
      assert.deepEqual(result.body, {
        ok: false,
        error: PREVIEW_TEST_ONLY_ERROR,
      });
    }
    assert.equal(forwarded.length, 0);
  });
}

test("preview + a non-test email is refused even with a valid proof and no token", async () => {
  onPreview();
  const result = await post(await lead({ email: "customer@example.com" }));
  assert.equal(result.status, 403);
  assert.deepEqual(result.body, { ok: false, error: PREVIEW_TEST_ONLY_ERROR });
  assert.equal(forwarded.length, 0);
});

const TEST_EMAIL_VARIANTS = [
  "golive-qa+task.run@gomega.ai",
  "Golive-QA+Task.Run@GOMEGA.AI",
  "  peter@gomega.ai  ",
  "peter@mail.gomega.ai",
];

for (const email of TEST_EMAIL_VARIANTS) {
  test(`preview + a test email (${JSON.stringify(email)}) is delivered`, async () => {
    onPreview();
    const result = await post(await lead({ email, captchaToken: "junk" }));
    assert.equal(result.status, 200);
    assert.equal(forwarded.length, 1);
  });
}

for (const value of [true, "true", false, null, 1]) {
  test(`preview + a routing-check marker (${JSON.stringify(value)}) is refused even from a test email`, async () => {
    onPreview();
    const result = await post(
      await lead({ captchaToken: "junk", __mega_routing_check: value }),
    );
    assert.equal(result.status, 403);
    assert.equal(forwarded.length, 0);
  });
}

test("preview gate runs before the honeypot-free verification: a refused lead spends no claim", async () => {
  onPreview();
  const proven = await lead({ email: "customer@example.com" });
  assert.equal((await post(proven)).status, 403);
  assert.equal(forwarded.length, 0);
});

test("production (a real key) is unchanged: the gate never refuses a non-test email", async () => {
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY = REAL_KEY;
  const result = await post({
    ...(await lead({ email: "customer@example.com", captchaToken: "junk" })),
    powNonce: "0",
  });
  assert.equal(result.status, 403);
  assert.notDeepEqual(result.body, {
    ok: false,
    error: PREVIEW_TEST_ONLY_ERROR,
  });
});

test("turnstile deployments are unchanged: the gate never refuses a non-test email", async () => {
  process.env.NEXT_PUBLIC_CAPTCHA_PROVIDER = "turnstile";
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY = STAGING_BYPASS_SITE_KEY;
  const result = await post(await lead({ email: "customer@example.com" }));
  assert.notDeepEqual(result.body, {
    ok: false,
    error: PREVIEW_TEST_ONLY_ERROR,
  });
});

const REFUSED = { ok: false, error: PREVIEW_TEST_ONLY_ERROR };

function onTurnstile(env: Record<string, string>): void {
  process.env.NEXT_PUBLIC_CAPTCHA_PROVIDER = "turnstile";
  Object.assign(process.env, env);
}

const TURNSTILE_DUMMY_CONFIGS = [
  ...CLOUDFLARE_TURNSTILE_TEST_SITE_KEYS.map((key) => ({
    name: `test site key ${key}`,
    env: { NEXT_PUBLIC_TURNSTILE_SITE_KEY: key, TURNSTILE_SECRET_KEY: "0xreal" },
  })),
  ...CLOUDFLARE_TURNSTILE_TEST_SECRET_KEYS.map((key) => ({
    name: `test secret ${key}`,
    env: { NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0xrealsite", TURNSTILE_SECRET_KEY: key },
  })),
  {
    name: "a test secret in the legacy TURNSTILE_SECRET variable",
    env: {
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0xrealsite",
      TURNSTILE_SECRET: CLOUDFLARE_TURNSTILE_TEST_SECRET_KEYS[0],
    },
  },
  {
    name: "a padded, lowercased test site key",
    env: {
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: ` ${CLOUDFLARE_TURNSTILE_TEST_SITE_KEYS[0].toLowerCase()} `,
      TURNSTILE_SECRET_KEY: "0xreal",
    },
  },
];

for (const { name, env } of TURNSTILE_DUMMY_CONFIGS) {
  test(`turnstile + ${name}: a non-test email is refused 403, a gomega.ai email is not`, async () => {
    onTurnstile(env);
    const refused = await post(await lead({ email: "customer@example.com" }));
    assert.equal(refused.status, 403);
    assert.deepEqual(refused.body, REFUSED);
    assert.equal(forwarded.length, 0);
    const admitted = await post(await lead());
    assert.notDeepEqual(admitted.body, REFUSED);
  });
}

test("turnstile + a real key pair on production is unchanged", async () => {
  onTurnstile({
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0xrealsite",
    TURNSTILE_SECRET_KEY: "0xrealsecret",
    VERCEL_ENV: "production",
  });
  const result = await post(await lead({ email: "customer@example.com" }));
  assert.notDeepEqual(result.body, REFUSED);
});

for (const vercelEnv of ["preview", "development", "Preview", "staging"]) {
  test(`non-production (VERCEL_ENV=${vercelEnv}) + turnstile with unset keys fails closed`, async () => {
    onTurnstile({ VERCEL_ENV: vercelEnv });
    const result = await post(await lead({ email: "customer@example.com" }));
    assert.deepEqual(result.body, REFUSED);
    assert.equal(forwarded.length, 0);
  });

  test(`non-production (VERCEL_ENV=${vercelEnv}) + turnstile with unrecognised keys fails closed`, async () => {
    onTurnstile({
      NEXT_PUBLIC_TURNSTILE_SITE_KEY: "0xunknown",
      TURNSTILE_SECRET_KEY: "0xunknown",
      VERCEL_ENV: vercelEnv,
    });
    const result = await post(await lead({ email: "customer@example.com" }));
    assert.deepEqual(result.body, REFUSED);
  });
}

test("non-production + reCAPTCHA with a real key fails closed too", async () => {
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY = REAL_KEY;
  process.env.VERCEL_ENV = "preview";
  const result = await post(await lead({ email: "customer@example.com" }));
  assert.deepEqual(result.body, REFUSED);
});

test("an unconfigured or unrecognised provider is refused as a test-only route", async () => {
  process.env.NEXT_PUBLIC_CAPTCHA_PROVIDER = "hcaptcha";
  const result = await post(await lead({ email: "customer@example.com" }));
  assert.deepEqual(result.body, REFUSED);
});

test("production reCAPTCHA with a real key is unchanged", async () => {
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY = REAL_KEY;
  process.env.VERCEL_ENV = "production";
  const result = await post(
    await lead({ email: "customer@example.com", captchaToken: "junk" }),
  );
  assert.notDeepEqual(result.body, REFUSED);
});

test("GET issues a fresh 13-digit server timestamp with no-store", async () => {
  const { GET } = await import("./route");
  const before = Date.now();
  const response = GET();
  const { issuedAt } = await response.json();
  assert.match(issuedAt, /^\d{13}$/);
  assert.ok(Number(issuedAt) >= before && Number(issuedAt) <= Date.now());
  assert.equal(response.headers.get("cache-control"), "no-store");
});

test("production tokenless and proofless cannot make any downstream request", async () => {
  process.env.VERCEL_ENV = "production";
  process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY = REAL_KEY;
  const result = await post({
    firstName: "Jordan", lastName: "Rivers", email: "test@gomega.ai",
    phone: "7045550199", context: CONTEXT,
  });
  assert.equal(result.status, 403);
  assert.equal(forwarded.length, 0);
});

test("the declared primary form key and attribution reach the receiver top-level", async () => {
  onPreview();
  const { siteConfig } = await import("@/site.config");
  assert.deepEqual(siteConfig.formKeys, ["contact-form"]);
  const context = { ...CONTEXT, url: "https://bdcpromotions.com/contact?utm_source=test", referrer: "https://example.com/", utm_source: "test" };
  for (const identity of [{ formKey: "contact-form" }, { form_key: "contact-form" }]) {
    const result = await post({
      firstName: "Jordan", lastName: "Rivers", email: "test@mail.gomega.ai",
      phone: "7045550199", captchaToken: "preview-test", context, ...identity,
    });
    assert.equal(result.status, 200);
    const sent = forwarded.at(-1)!.body;
    assert.equal(sent.form_key, "contact-form");
    assert.equal(sent.customer_id, siteConfig.megaCustomerId);
    assert.equal(sent.site_id, siteConfig.megaSiteId);
    for (const [key, value] of Object.entries(context)) assert.equal(sent[key], value);
    const fields = sent.form_data as Record<string, unknown>;
    assert.deepEqual(Object.keys(fields), ["firstName", "lastName", "email", "phone"]);
  }
});

test("honeypot remains ignored success without forwarding", async () => {
  onPreview();
  const result = await post({ company_website: "spam" });
  assert.equal(result.status, 200);
  assert.deepEqual(result.body, { ok: true, ignored: true });
  assert.equal(forwarded.length, 0);
});

for (const email of ["x@y@gomega.ai", "x@zleague.gg"]) {
  test(`preview refuses ${email} before any downstream fetch`, async () => {
    onPreview();
    const result = await post({
      firstName: "Jordan", lastName: "Rivers", email,
      phone: "7045550199", captchaToken: "preview-test", context: CONTEXT,
    });
    assert.ok(result.status === 400 || result.status === 403);
    assert.equal(forwarded.length, 0);
  });
}
