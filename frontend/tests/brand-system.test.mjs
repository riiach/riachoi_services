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

import { parse, evaluate } from "groq-js";
import { WORK_PROJECT_QUERY } from "../sanity/queries.js";

test("Brand System cards resolve only their parent project's published design system", async () => {
  const dataset = [
    { _id: "verde", _type: "workProject", title: "VERDE", slug: { current: "verde" } },
    { _id: "other", _type: "workProject", title: "Other", slug: { current: "other" } },
    { _id: "card", _type: "workEntry", workType: "Brand System", project: { _ref: "verde" }, order: 0 },
    { _id: "website", _type: "workEntry", workType: "Website", project: { _ref: "verde" }, order: 1 },
    { _id: "system", _type: "brandSystem", project: { _ref: "verde" }, heading: "VERDE Guidelines", colors: { enabled: true, items: [{ name: "Green", hex: "#123456" }] }, typography: { enabled: false }, logo: { asset: { _ref: "logo" } } },
    { _id: "logo", _type: "sanity.imageAsset", url: "https://example.com/logo.png" },
    { _id: "other-system", _type: "brandSystem", project: { _ref: "other" }, heading: "Other Guidelines" },
  ];
  const project = await (await evaluate(parse(WORK_PROJECT_QUERY), { dataset, params: { slug: "verde" } })).get();
  assert.equal(project.entries[0].brandSystem.heading, "VERDE Guidelines");
  assert.equal(project.entries[0].brandSystem.logo.url, "https://example.com/logo.png");
  assert.equal(project.entries[0].brandSystem.colors.items[0].hex, "#123456");
  assert.deepEqual(enabledBrandSections(project.entries[0].brandSystem).map(({ key }) => key), ["colors"]);
  assert.equal(project.entries[1].brandSystem, null);
});
