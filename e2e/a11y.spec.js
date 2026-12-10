import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

async function expectNoA11yViolations(page) {
  const results = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
    .analyze();

  expect(results.violations).toEqual([]);
}

test.describe('Accessibility (WCAG 2.1 A/AA)', () => {
  test.use({ reducedMotion: 'reduce' });

  test('default calculator view has no violations', async ({ page }) => {
    await page.goto('/');
    await expectNoA11yViolations(page);
  });

  test('populated calculator view has no violations', async ({ page }) => {
    await page.goto('/');
    await page.fill('#amount', '150');
    await page.fill('#calories', '200');
    await page.fill('#carbs', '40');
    await expectNoA11yViolations(page);
  });

  test('open sidebar popover (empty and populated) has no violations', async ({ page }) => {
    await page.goto('/');
    await page.click('#listBtn');
    await expect(page.locator('#sidebar')).toBeVisible();
    await expectNoA11yViolations(page);

    // Add an item and re-check populated sidebar
    await page.click('#closeSidebar');
    await page.fill('#amount', '100');
    await page.fill('#calories', '130');
    await page.fill('#carbs', '28');
    await page.click('#save');
    await page.fill('#name', 'Rice');
    await page.click('#saveEntry');

    await page.click('#listBtn');
    await expect(page.locator('#savedList .Sidebar__listItem')).toHaveCount(1);
    await expectNoA11yViolations(page);
  });

  test('open save dialog has no violations', async ({ page }) => {
    await page.goto('/');
    await page.fill('#amount', '100');
    await page.fill('#calories', '130');
    await page.fill('#carbs', '28');
    await page.click('#save');
    await expect(page.locator('#modal')).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test('open settings dialog and enabled insulin output have no violations', async ({ page }) => {
    await page.goto('/');
    await page.click('#settingsBtn');
    await expect(page.locator('#settingsModal')).toBeVisible();
    await expectNoA11yViolations(page);

    await page.check('#icrEnabled');
    await page.fill('#icrRatio', '10');
    await page.click('#saveSettings');
    await page.fill('#amount', '100');
    await page.fill('#carbs', '35');
    await expect(page.locator('#insulinOutputLine')).toBeVisible();
    await expectNoA11yViolations(page);
  });

  test('mobile viewport has no violations', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await expectNoA11yViolations(page);
  });
});
