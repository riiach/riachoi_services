import test from "node:test";
import assert from "node:assert/strict";
import { isWebsiteWork, websitePreviewUrl } from "../lib/work.js";

test("website work recognizes type and card title, without replacing brand systems", () => {
  assert.equal(isWebsiteWork({workType:" Website ", title:"VERDE"}), true);
  assert.equal(isWebsiteWork({workType:"Design", title:"website"}), true);
  assert.equal(isWebsiteWork({workType:"Brand System", title:"Website"}), false);
  assert.equal(isWebsiteWork({workType:"Logo"}), false);
});
test("website preview URLs accept HTTPS only and reject credentials", () => {
  assert.equal(websitePreviewUrl(" https://example.com "), "https://example.com/");
  for (const value of ["http://example.com", "javascript:alert(1)", "https://user:pass@example.com", "", null, "/relative"]) assert.equal(websitePreviewUrl(value), null);
});
