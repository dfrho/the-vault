import { test } from "node:test";
import assert from "node:assert/strict";
import { parseEmailList, postInputSchema } from "../src/lib/validation";
import { catalogId, averageStars, statusMeta } from "../src/lib/posts";

test("parseEmailList dedupes, lowercases, and drops invalid entries", () => {
  const input = "Ada@example.com, ada@example.com grace@example.com\nnope, x@y";
  const result = parseEmailList(input);
  assert.deepEqual(result, ["ada@example.com", "grace@example.com"]);
});

test("catalogId formats a padded, prefixed number", () => {
  assert.equal(catalogId("SKILL", 14), "SKL·014");
  assert.equal(catalogId("PROMPT", 3), "PRM·003");
  assert.equal(catalogId("PROJECT", 128), "PRJ·128");
});

test("averageStars handles empty and populated sets", () => {
  assert.equal(averageStars([]), 0);
  assert.equal(averageStars([{ stars: 4 }, { stars: 2 }]), 3);
});

test("SUBMITTED entries read as 'Open for feedback' (docs/VOICE.md)", () => {
  assert.equal(statusMeta.SUBMITTED.label, "Open for feedback");
  assert.equal(statusMeta.APPROVED.label, "Approved");
});

test("postInputSchema rejects a too-short title", () => {
  const res = postInputSchema.safeParse({
    type: "SKILL",
    title: "hi",
    summary: "a summary long enough",
    markdownBody: "body",
    tags: [],
  });
  assert.equal(res.success, false);
});

test("postInputSchema accepts a valid entry", () => {
  const res = postInputSchema.safeParse({
    type: "PROMPT",
    title: "A good prompt",
    summary: "Does something useful for the team.",
    markdownBody: "# Details",
    tags: ["prompt", "useful"],
  });
  assert.equal(res.success, true);
});
