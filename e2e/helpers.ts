import { expect, type Page } from "@playwright/test";

export const email = (name: string) => `${name}@example.com`;

/** Signs in through the local-only dev form (AUTH_DEV_LOGIN=true). */
export async function signIn(page: Page, name: string) {
  await page.goto("/login");
  await page.getByLabel(/Dev sign-in/).fill(email(name));
  await page.getByRole("button", { name: "Sign in without Google" }).click();
  await expect(page).toHaveURL(/\/$/);
}
