import test from "node:test";
import assert from "node:assert/strict";
import { BRAND_SECTIONS, enabledBrandSections, isBrandSystem } from "../lib/brandSystem.js";

test("only explicitly enabled sections appear in the shared order", () => {
  assert.deepEqual(enabledBrandSections(null), []);
  const system = { responsive: { enabled: true }, colors: { enabled: true }, typography: { enabled: false }, identity: { heading: "Hidden" } };
  assert.deepEqual(enabledBrandSections(system).map(({ key }) => key), ["colors", "responsive"]);
  assert.equal(new Set(BRAND_SECTIONS.map(({ key }) => key)).size, BRAND_SECTIONS.length);
});

test("only Brand System work entries use the dedicated preview", () => {
  assert.equal(isBrandSystem("Brand System"), true);
  assert.equal(isBrandSystem(" brand system "), true);
  assert.equal(isBrandSystem("Website"), false);
  assert.equal(isBrandSystem("Email Design"), false);
});
