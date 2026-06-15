import { test, expect } from "@playwright/test";

test("login page renders the OTP flow", async ({ page }) => {
  await page.goto("/login");
  await expect(page.getByText("Insubees Creative Hub")).toBeVisible();
  await expect(page.getByLabel("Mobile number")).toBeVisible();
  await expect(page.getByRole("button", { name: /send otp/i })).toBeVisible();
});

test("protected route redirects to login", async ({ page }) => {
  await page.goto("/dashboard");
  await expect(page).toHaveURL(/\/login/);
});
