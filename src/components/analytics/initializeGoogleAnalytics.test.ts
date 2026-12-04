import assert from "node:assert/strict";
import { test } from "node:test";
import { initializeGoogleAnalytics, type AnalyticsWindow } from "./initializeGoogleAnalytics";

const id = "G-QC575ML8TN";
function commands(browser: AnalyticsWindow): unknown[][] {
  return (browser.dataLayer ?? []).map((entry) => Array.from(entry as ArrayLike<unknown>));
}

test("one natural config per document across cached ready callbacks and remounts", () => {
  const browser: AnalyticsWindow = {};
  initializeGoogleAnalytics(browser, id, true);
  initializeGoogleAnalytics(browser, id, true);
  assert.deepEqual(commands(browser).map((args) => args[0]), ["js", "config", "consent"]);
  assert.deepEqual(commands(browser)[1], ["config", id]);
  assert.ok(commands(browser)[0][1] instanceof Date);
  const nextDocument: AnalyticsWindow = {};
  initializeGoogleAnalytics(nextDocument, id, true);
  assert.equal(commands(nextDocument).filter((args) => args[0] === "config").length, 1);
});

test("disallowed ready callback does nothing; later acceptance initializes once", () => {
  const browser: AnalyticsWindow = {};
  initializeGoogleAnalytics(browser, id, false);
  assert.deepEqual(browser, {});
  initializeGoogleAnalytics(browser, id, true);
  initializeGoogleAnalytics(browser, id, false);
  assert.equal(commands(browser).length, 2);
  initializeGoogleAnalytics(browser, id, true);
  assert.deepEqual(commands(browser)[2], ["consent", "update", { analytics_storage: "granted" }]);
  assert.equal(commands(browser).filter((args) => args[0] === "config").length, 1);
});

test("preserves an existing gtag and queue", () => {
  const calls: unknown[][] = [];
  const gtag = (...args: unknown[]) => { calls.push(args); };
  const dataLayer = ["existing"];
  const browser: AnalyticsWindow = { gtag, dataLayer };
  initializeGoogleAnalytics(browser, id, true);
  assert.equal(browser.gtag, gtag);
  assert.equal(browser.dataLayer, dataLayer);
  assert.deepEqual(dataLayer, ["existing"]);
  assert.deepEqual(calls[1], ["config", id]);
});
