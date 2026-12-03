import { expect, test } from "@playwright/test";
import { email, signIn } from "./helpers";

// One story, in order, against the e2e fixture (npm run db:seed:e2e).
test.describe.configure({ mode: "serial" });

const TITLE = `E2E prompt pack ${Date.now()}`;
let entryUrl = "";
let draftUrl = "";

test("signed-out visitors are sent to sign in", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "The Vault." })).toBeVisible();
});

test("a member adds an entry and it is open for feedback", async ({ page }) => {
  await signIn(page, "ada");
  await page.getByRole("link", { name: "Add an entry" }).first().click();
  await page.getByRole("radio", { name: "Prompt" }).click();
  await page.getByLabel("Title").fill(TITLE);
  await page.getByLabel("Summary").fill("Prompts that write focused unit tests from a diff.");
  await page.getByLabel("Content").fill("# Overview\n\nPaste a diff, get tests.");
  await page.getByLabel("Tags").fill("testing, prompts");
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByRole("heading", { name: TITLE })).toBeVisible();
  await expect(page.getByText("Open for feedback")).toBeVisible();
  entryUrl = page.url();
});

test("a member's draft is private", async ({ page, browser }) => {
  await signIn(page, "ada");
  await page.goto("/posts/new");
  await page.getByLabel("Title").fill("Private draft entry");
  await page.getByLabel("Summary").fill("Not ready for anyone else yet.");
  await page.getByLabel("Content").fill("Work in progress.");
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page.getByText("Draft", { exact: true })).toBeVisible();
  draftUrl = page.url();

  const other = await browser.newContext();
  const otherPage = await other.newPage();
  await signIn(otherPage, "kwame");
  const res = await otherPage.goto(draftUrl);
  expect(res?.status()).toBe(404);
  await other.close();
});

test("another member rates and comments", async ({ page }) => {
  await signIn(page, "kwame");
  await page.goto(entryUrl);
  await page.getByRole("radio", { name: "4 of 5" }).click();
  await expect(page.getByText("Your rating: 4 of 5")).toBeVisible();
  await page.getByLabel("Your feedback").fill("Used it on the billing service. Worked well.");
  await page.getByRole("button", { name: "Post feedback" }).click();
  await expect(page.getByText("Used it on the billing service. Worked well.")).toBeVisible();
});

test("a leader must add a note to ask for changes, then the author is notified", async ({ page, browser }) => {
  await signIn(page, "grace");
  await page.getByRole("link", { name: /Review/ }).first().click();
  await expect(page.getByRole("heading", { name: "Waiting for review." })).toBeVisible();
  await page.getByRole("link", { name: new RegExp(TITLE) }).click();

  await page.getByRole("button", { name: "Request changes" }).click();
  await expect(page.getByRole("alert").filter({ hasText: "A note is required." })).toBeVisible();

  await page.getByLabel("Note to the author").fill("Add an example diff.");
  await page.getByRole("button", { name: "Request changes" }).click();
  await expect(page.getByText("Changes requested").first()).toBeVisible();
  await expect(page.getByText("Add an example diff.")).toBeVisible();

  const author = await browser.newContext();
  const authorPage = await author.newPage();
  await signIn(authorPage, "ada");
  await authorPage.goto("/notifications");
  await expect(authorPage.getByText(`asked for changes on "${TITLE}"`)).toBeVisible();
  await author.close();
});

test("a leader can't review their own entry", async ({ page }) => {
  await signIn(page, "grace");
  await page.getByRole("link", { name: "Add an entry" }).first().click();
  await page.getByLabel("Title").fill("Grace's own skill");
  await page.getByLabel("Summary").fill("Leaders submit entries too.");
  await page.getByLabel("Content").fill("Body.");
  await page.getByRole("button", { name: "Submit for review" }).click();
  await expect(page.getByText("This is your entry, so the other leader reviews it.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Approve" })).toHaveCount(0);
});

test("admins can't appoint a third leader", async ({ page }) => {
  await signIn(page, "admin");
  await page.getByRole("link", { name: "Access" }).first().click();
  await expect(page.getByText("2 of 2 leaders", { exact: true })).toBeVisible();
  await expect(page.getByRole("checkbox")).toBeDisabled();
  const adaRow = page.getByRole("listitem").filter({ hasText: email("ada") });
  await expect(adaRow.getByRole("button", { name: "Make leader" })).toBeDisabled();
});

test("removing someone ends their access right away", async ({ page, browser }) => {
  const member = await browser.newContext();
  const memberPage = await member.newPage();
  await signIn(memberPage, "kwame");

  await signIn(page, "admin");
  await page.goto("/admin");
  const row = page.getByRole("listitem").filter({ hasText: email("kwame") });
  await row.getByRole("button", { name: `Remove ${email("kwame")}` }).click();
  await row.getByRole("button", { name: "Remove access" }).click();
  await expect(page.getByRole("status")).toHaveText(`Removed ${email("kwame")}.`);

  await memberPage.goto("/");
  await expect(memberPage).toHaveURL(/\/login$/);
  await expect(memberPage.getByRole("alert").filter({ hasText: "no longer has access" })).toBeVisible();
  await member.close();
});
