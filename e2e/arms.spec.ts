import { test, expect } from '@playwright/test';

const CREDENTIALS = {
  manager: { email: 'manager@arms.dev', password: 'password123' },
  senior: { email: 'senior@arms.dev', password: 'password123' },
  developer: { email: 'dev1@arms.dev', password: 'password123' },
};

async function login(page: any, email: string, password: string) {
  await page.goto('/login');
  await page.fill('input[type="email"]', email);
  await page.fill('input[type="password"]', password);
  await page.click('button[type="submit"]');
  await page.waitForURL('**/dashboard');
}

test.describe('ARMS - Full User Journey', () => {

  test.describe('Authentication', () => {
    test('login page loads', async ({ page }) => {
      await page.goto('/login');
      await expect(page.locator('h3')).toContainText('Welcome back');
      await expect(page.locator('input[type="email"]')).toBeVisible();
      await expect(page.locator('input[type="password"]')).toBeVisible();
      await expect(page.locator('button[type="submit"]')).toBeVisible();
    });

    test('invalid credentials show error', async ({ page }) => {
      await page.goto('/login');
      await page.fill('input[type="email"]', 'invalid@example.com');
      await page.fill('input[type="password"]', 'wrongpassword');
      await page.click('button[type="submit"]');
      await expect(page.locator('.text-destructive')).toContainText('Invalid');
    });

    test('manager can login and reach dashboard', async ({ page }) => {
      await login(page, CREDENTIALS.manager.email, CREDENTIALS.manager.password);
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.locator('h1')).toContainText('Dashboard');
    });

    test('developer can login and reach dashboard', async ({ page }) => {
      await login(page, CREDENTIALS.developer.email, CREDENTIALS.developer.password);
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.locator('h1')).toContainText('Dashboard');
    });

    test('senior developer can login and reach dashboard', async ({ page }) => {
      await login(page, CREDENTIALS.senior.email, CREDENTIALS.senior.password);
      await expect(page).toHaveURL(/\/dashboard/);
      await expect(page.locator('h1')).toContainText('Dashboard');
    });
  });

  test.describe('Dashboard - Manager View', () => {
    test.beforeEach(async ({ page }) => {
      await login(page, CREDENTIALS.manager.email, CREDENTIALS.manager.password);
    });

    test('displays dashboard stats', async ({ page }) => {
      await page.goto('/dashboard');
      await expect(page.locator('h1')).toContainText('Dashboard');
      await expect(page.locator('text=Total Resources')).toBeVisible();
      await expect(page.locator('text=Active Allocations')).toBeVisible();
      await expect(page.locator('text=Pending Breakdowns')).toBeVisible();
      await expect(page.locator('text=Pending Reviews')).toBeVisible();
      await expect(page.locator('text=Open Risks')).toBeVisible();
      await expect(page.locator('text=Critical Risks')).toBeVisible();
    });

    test('sidebar navigation works', async ({ page }) => {
      await page.goto('/dashboard');
      await expect(page.locator('a[href="/resources"]')).toBeVisible();
      await expect(page.locator('a[href="/planner"]')).toBeVisible();
      await expect(page.locator('a[href="/breakdowns"]')).toBeVisible();
    });
  });

  test.describe('Dashboard - Developer View', () => {
    test.beforeEach(async ({ page }) => {
      await login(page, CREDENTIALS.developer.email, CREDENTIALS.developer.password);
    });

    test('displays dashboard stats', async ({ page }) => {
      await page.goto('/dashboard');
      await expect(page.locator('h1')).toContainText('Dashboard');
    });
  });

  test.describe('Dashboard - Senior Developer View', () => {
    test.beforeEach(async ({ page }) => {
      await login(page, CREDENTIALS.senior.email, CREDENTIALS.senior.password);
    });

    test('displays dashboard stats', async ({ page }) => {
      await page.goto('/dashboard');
      await expect(page.locator('h1')).toContainText('Dashboard');
    });

    test('sees breakdowns requiring review', async ({ page }) => {
      await page.goto('/breakdowns');
      await expect(page.locator('h1')).toContainText('Engineering Breakdowns');
    });
  });

  test.describe('Resources Page (Manager)', () => {
    test.beforeEach(async ({ page }) => {
      await login(page, CREDENTIALS.manager.email, CREDENTIALS.manager.password);
    });

    test('displays resources table', async ({ page }) => {
      await page.goto('/resources');
      await expect(page.locator('h1')).toContainText('Resources');
      await expect(page.locator('table')).toBeVisible();
    });

    test('manager can open add resource dialog', async ({ page }) => {
      await page.goto('/resources');
      await page.click('button:has-text("Add Resource")');
      await expect(page.locator('[role="dialog"]')).toBeVisible();
      await expect(page.locator('text=Add New Resource')).toBeVisible();
    });
  });

  test.describe('Breakdowns Page', () => {
    test.beforeEach(async ({ page }) => {
      await login(page, CREDENTIALS.developer.email, CREDENTIALS.developer.password);
    });

    test('displays breakdowns table', async ({ page }) => {
      await page.goto('/breakdowns');
      await expect(page.locator('h1')).toContainText('Engineering Breakdowns');
      await expect(page.locator('table')).toBeVisible();
    });
  });

  test.describe('Planner Page (Manager)', () => {
    test.beforeEach(async ({ page }) => {
      await login(page, CREDENTIALS.manager.email, CREDENTIALS.manager.password);
    });

    test('displays planner timeline', async ({ page }) => {
      await page.goto('/planner');
      await expect(page.locator('h1')).toContainText('Capacity Planner');
    });
  });
});