import assert from "node:assert/strict";
import { test } from "node:test";
import { buildBusinessSchema } from "./builders";
import siteContent from "@/content/site.json";

test("shared Organization retains the approved business identity", () => {
  const shared = buildBusinessSchema();
  assert.deepEqual(shared, buildBusinessSchema(siteContent.identity));
  assert.equal(shared["@type"], "Organization");
  assert.equal(shared["@id"], "https://bdcpromotions.com/#organization");
  assert.equal(shared.name, "BDC Promotions");
  assert.equal(shared.legalName, "BDC Promotions, Inc.");
  assert.equal(shared.areaServed, undefined);
});
