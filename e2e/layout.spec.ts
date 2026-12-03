import { expect, test } from "@playwright/test";
import { signIn } from "./helpers";

const PAGES = ["/", "/posts/new", "/review", "/admin", "/notifications"];

test("pages fit the viewport and load without CSP errors", async ({ page }) => {
  const cspErrors: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && m.text().includes("Content Security Policy")) cspErrors.push(m.text());
  });
  await signIn(page, "admin");
  for (const path of PAGES) {
    await page.goto(path);
    const { scroll, client } = await page.evaluate(() => ({
      scroll: document.documentElement.scrollWidth,
      client: document.documentElement.clientWidth,
    }));
    expect(scroll, `${path} scrolls sideways`).toBeLessThanOrEqual(client);
  }
  expect(cspErrors).toEqual([]);
});
