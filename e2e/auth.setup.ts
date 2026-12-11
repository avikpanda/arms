import { test, expect } from '@playwright/test';

test('authenticate as manager', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[type="email"]', 'manager@arms.dev');
  await page.fill('input[type="password"]', 'password123');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/dashboard');
  await page.context().storageState({ path: 'e2e/.auth/manager.json' });
});

test('authenticate as developer', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[type="email"]', 'dev1@arms.dev');
  await page.fill('input[type="password"]', 'password123');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/dashboard');
  await page.context().storageState({ path: 'e2e/.auth/developer.json' });
});

test('authenticate as senior developer', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[type="email"]', 'senior@arms.dev');
  await page.fill('input[type="password"]', 'password123');
  await page.click('button[type="submit"]');
  await page.waitForURL('**/dashboard');
  await page.context().storageState({ path: 'e2e/.auth/senior.json' });
});