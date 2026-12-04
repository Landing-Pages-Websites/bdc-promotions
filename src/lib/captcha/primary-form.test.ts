import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";

const form = readFileSync("src/components/LeadForm.tsx", "utf8");
const hook = readFileSync("src/hooks/useMegaLeadForm.ts", "utf8");
const widget = readFileSync("src/components/RecaptchaWidget.tsx", "utf8");

test("primary form keeps fields, synchronous duplicate guard and confirmed-only conversion", () => {
  const names = [...form.matchAll(/name="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(names, ["firstName", "lastName", "email", "phone", "budget", "attachments"]);
  assert.match(form, /if \(inFlightRef\.current \|\| submitted\) return/);
  assert.ok(form.indexOf("inFlightRef.current = true") < form.indexOf('getToken("lead_submit")'));
  assert.ok(form.indexOf("res.ignored === true") < form.lastIndexOf("trackFormSubmission()"));
  assert.ok(form.indexOf("res?.ok !== true") < form.lastIndexOf("trackFormSubmission()"));
  assert.match(form, /router\.push\(siteConfig\.thankYouPath\)/);
  assert.match(form, /formKey: DEFAULT_FORM_KEY/);
  assert.match(form, /data-mega-form=\{DEFAULT_FORM_KEY\}/);
});

test("invisible captcha mints on submit and missing tokens reach the fallback", () => {
  assert.match(widget, /size: "invisible"/);
  assert.match(widget, /api\.execute\(id, \{ action \}\)/);
  assert.doesNotMatch(form.slice(form.indexOf("const canSubmit"), form.indexOf("function handleClick")), /captcha|Token/);
  assert.match(form, /!captchaToken && clientVerificationRoute\(\) !== "recaptcha"/);
  assert.match(form, /captchaToken: captchaToken \?\? ""/);
  assert.match(hook, /clientVerificationRoute\(\) === "recaptcha"\s*\? await solveLeadProof\(body\)/);
  assert.match(hook, /context: captureLeadContext\(\)/);
});
