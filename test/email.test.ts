import { test } from "node:test";
import assert from "node:assert/strict";
import { createElement } from "react";
import { render } from "@react-email/components";
import { VaultEmail } from "../src/emails/VaultEmail";

test("email template escapes titles and review notes", async () => {
  const html = await render(
    createElement(VaultEmail, {
      preview: "p",
      heading: "Changes requested.",
      lines: ['Grace asked for changes on "<img src=x onerror=alert(1)>":'],
      quote: "<script>alert(1)</script> and <b>bold</b>",
      cta: { label: "Revise the entry", href: "https://vault.example/posts/1" },
    }),
  );
  assert.equal(html.includes("<script>alert(1)</script>"), false);
  assert.equal(html.includes("<img src=x"), false);
  assert.equal(html.includes("<b>bold</b>"), false);
  assert.ok(html.includes("&lt;script&gt;"));
});
