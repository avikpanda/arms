import { test, expect } from '@playwright/test';

test.describe('Authentication', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/login');
  });

  test('should display login form', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Welcome back');
    await expect(page.locator('input[type="email"]')).toBeVisible();
    await expect(page.locator('input[type="password"]')).toBeVisible();
    await expect(page.locator('button[type="submit"]')).toBeVisible();
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.fill('input[type="email"]', 'invalid@example.com');
    await page.fill('input[type="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');
    
    await expect(page.locator('[role="alert"]')).toContainText('Invalid credentials');
  });

  test('should redirect to dashboard after successful login', async ({ page }) => {
    // This would work with seeded test accounts
    await page.fill('input[type="email"]', 'manager@arms.dev');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    
    await expect(page).toHaveURL(/\/dashboard/);
    await expect(page.locator('h1')).toContainText('Dashboard');
  });
});

test.describe('Dashboard', () => {
  test.use({ storageState: 'e2e/.auth/user.json' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard');
  });

  test('should display dashboard stats', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Dashboard');
    // Check for stat cards
    await expect(page.locator('text=Total Resources')).toBeVisible();
    await expect(page.locator('text=Active Allocations')).toBeVisible();
  });

  test('should navigate to resources page', async ({ page }) => {
    await page.click('a[href="/dashboard/resources"]');
    await expect(page).toHaveURL(/\/dashboard\/resources/);
    await expect(page.locator('h1')).toContainText('Resources');
  });

  test('should navigate to planner page', async ({ page }) => {
    await page.click('a[href="/dashboard/planner"]');
    await expect(page).toHaveURL(/\/dashboard\/planner/);
    await expect(page.locator('h1')).toContainText('Capacity Planner');
  });

  test('should navigate to breakdowns page', async ({ page }) => {
    await page.click('a[href="/dashboard/breakdowns"]');
    await expect(page).toHaveURL(/\/dashboard\/breakdowns/);
    await expect(page.locator('h1')).toContainText('Engineering Breakdowns');
  });
});

test.describe('Resources', () => {
  test.use({ storageState: 'e2e/.auth/manager.json' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/resources');
  });

  test('should display resources table', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Resources');
    await expect(page.locator('table')).toBeVisible();
    await expect(page.locator('th:has-text("Resource")')).toBeVisible();
    await expect(page.locator('th:has-text("Role")')).toBeVisible();
    await expect(page.locator('th:has-text("Team")')).toBeVisible();
    await expect(page.locator('th:has-text("Capacity")')).toBeVisible();
  });

  test('should open add resource dialog', async ({ page }) => {
    await page.click('button:has-text("Add Resource")');
    await expect(page.locator('[role="dialog"]')).toBeVisible();
    await expect(page.locator('text=Add New Resource')).toBeVisible();
  });
});

test.describe('Planner', () => {
  test.use({ storageState: 'e2e/.auth/manager.json' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/planner');
  });

  test('should display planner timeline', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Capacity Planner');
    await expect(page.locator('text=Resources')).toBeVisible();
    // Check for week headers
    await expect(page.locator('text=This Week')).toBeVisible();
  });
});

test.describe('Breakdowns', () => {
  test.use({ storageState: 'e2e/.auth/user.json' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/breakdowns');
  });

  test('should display breakdowns table', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Engineering Breakdowns');
    await expect(page.locator('table')).toBeVisible();
    await expect(page.locator('th:has-text("Issue")')).toBeVisible();
    await expect(page.locator('th:has-text("Developer")')).toBeVisible();
    await expect(page.locator('th:has-text("Status")')).toBeVisible();
  });
});