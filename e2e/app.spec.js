import { expect, test } from '@playwright/test';
import { readFile } from 'node:fs/promises';

test.describe('Carbs & Cals calculator', () => {
  test.beforeEach(async ({ page }) => {
    page.on('pageerror', err => {
      throw err;
    });
    await page.goto('/');
  });

  test('calculates calories and carbs live and toggles Save button', async ({ page }) => {
    const saveBtn = page.locator('#save');
    await expect(saveBtn).toBeDisabled();
    await expect(page.locator('#calories-output')).toHaveText('0');
    await expect(page.locator('#carbs-output')).toHaveText('0');

    await page.fill('#amount', '150');
    await page.fill('#calories', '200');
    await page.fill('#carbs', '40');

    await expect(page.locator('#calories-output')).toHaveText('300');
    await expect(page.locator('#carbs-output')).toHaveText('60');
    await expect(saveBtn).toBeEnabled();

    // Invalid serving size resets outputs and disables Save
    await page.fill('#serving', '0');
    await expect(page.locator('#calories-output')).toHaveText('0');
    await expect(page.locator('#carbs-output')).toHaveText('0');
    await expect(saveBtn).toBeDisabled();
  });

  test('serving preset chips sync with serving input and recalculate', async ({ page }) => {
    await page.fill('#amount', '100');
    await page.fill('#calories', '150');
    await page.fill('#carbs', '30');

    const chip50 = page.locator('.ServingPresets__chip[data-serving="50"]');
    const chip100 = page.locator('.ServingPresets__chip[data-serving="100"]');
    const chipCustom = page.locator('.ServingPresets__chip[data-serving=""]');

    await expect(chip100).toHaveAttribute('aria-pressed', 'true');

    await chip50.click();
    await expect(page.locator('#serving')).toHaveValue('50');
    await expect(chip50).toHaveAttribute('aria-pressed', 'true');
    await expect(chip100).toHaveAttribute('aria-pressed', 'false');
    await expect(page.locator('#calories-output')).toHaveText('300');
    await expect(page.locator('#carbs-output')).toHaveText('60');

    await chipCustom.click();
    await expect(page.locator('#serving')).toHaveValue('');
    await expect(page.locator('#serving')).toBeFocused();
    await expect(chipCustom).toHaveAttribute('aria-pressed', 'true');

    await page.fill('#serving', '75');
    await expect(chipCustom).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#calories-output')).toHaveText('200');
    await expect(page.locator('#carbs-output')).toHaveText('40');
  });

  test('reset restores defaults and focuses amount input', async ({ page }) => {
    await page.fill('#amount', '80');
    await page.fill('#calories', '350');
    await page.fill('#carbs', '70');
    await page.locator('.ServingPresets__chip[data-serving="30"]').click();

    await page.click('#reset');

    await expect(page.locator('#amount')).toHaveValue('');
    await expect(page.locator('#calories')).toHaveValue('');
    await expect(page.locator('#carbs')).toHaveValue('');
    await expect(page.locator('#serving')).toHaveValue('100');
    await expect(page.locator('#calories-output')).toHaveText('0');
    await expect(page.locator('#carbs-output')).toHaveText('0');
    await expect(page.locator('#save')).toBeDisabled();
    await expect(page.locator('.ServingPresets__chip[data-serving="100"]')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#amount')).toBeFocused();
  });

  test('save modal opens via Enter and button, closes via Cancel and Escape', async ({ page }) => {
    await page.fill('#amount', '100');
    await page.fill('#calories', '130');
    await page.fill('#carbs', '28');

    // Submit form with Enter key
    await page.locator('#carbs').press('Enter');
    const modal = page.locator('#modal');
    await expect(modal).toBeVisible();
    await expect(page.locator('#name')).toBeFocused();

    // Close via Cancel button (command="close")
    await page.click('#cancelSave');
    await expect(modal).toBeHidden();
    await expect(page.locator('#save')).toBeFocused();

    // Open via Save button and close via Escape
    await page.click('#save');
    await expect(modal).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(modal).toBeHidden();
  });

  test('saves, searches, loads, edits, and deletes foods in the sidebar', async ({ page }) => {
    // Save first item: Rice
    await page.fill('#amount', '100');
    await page.fill('#calories', '130');
    await page.fill('#carbs', '28');
    await page.click('#save');
    await page.fill('#name', 'Brown Rice');
    await page.click('#saveEntry');

    await expect(page.locator('#modal')).toBeHidden();
    await expect(page.locator('#amount')).toHaveValue('');

    // Save second item: Oats
    await page.fill('#amount', '50');
    await page.fill('#calories', '380');
    await page.fill('#carbs', '66');
    await page.click('#save');
    await page.fill('#name', 'Rolled Oats');
    await page.click('#saveEntry');

    // Open sidebar popover
    await page.click('#listBtn');
    const sidebar = page.locator('#sidebar');
    await expect(sidebar).toBeVisible();
    await expect(page.locator('#savedList .Sidebar__listItem')).toHaveCount(2);

    // Search filters list and handles empty match
    await page.fill('#savedSearch', 'rice');
    await expect(page.locator('#savedList .Sidebar__listItem')).toHaveCount(1);
    await expect(page.locator('.Sidebar__itemTitle')).toHaveText('Brown Rice');

    await page.fill('#savedSearch', 'quinoa');
    await expect(page.locator('#savedList .Sidebar__listItem')).toHaveCount(0);
    await expect(page.locator('#savedEmpty')).toBeVisible();
    await expect(page.locator('#savedEmpty')).toHaveText('No matching foods.');

    // Clear search and click saved item to load nutrition label
    await page.fill('#savedSearch', '');
    await page.locator('.Sidebar__listItemBtn--name', { hasText: 'Brown Rice' }).click();
    await expect(sidebar).toBeHidden();
    await expect(page.locator('#amount')).toHaveValue('');
    await expect(page.locator('#amount')).toBeFocused();
    await expect(page.locator('#calories')).toHaveValue('130');
    await expect(page.locator('#carbs')).toHaveValue('28');
    await expect(page.locator('#serving')).toHaveValue('100');

    // Edit Brown Rice in place
    await page.click('#listBtn');
    await page.getByRole('button', { name: 'Edit Brown Rice' }).click();
    await expect(sidebar).toBeHidden();
    await expect(page.locator('#calories')).toBeFocused();
    await page.fill('#calories', '135');
    await page.click('#save');
    await expect(page.locator('#name')).toHaveValue('Brown Rice');
    await page.fill('#name', 'Jasmine Rice');
    await page.click('#saveEntry');

    await page.click('#listBtn');
    await expect(page.locator('#savedList .Sidebar__listItem')).toHaveCount(2);
    await expect(page.locator('.Sidebar__itemTitle').first()).toHaveText('Jasmine Rice');

    // Delete both items
    await page.getByRole('button', { name: 'Remove Jasmine Rice' }).click();
    await page.getByRole('button', { name: 'Remove Rolled Oats' }).click();
    await expect(page.locator('#savedList .Sidebar__listItem')).toHaveCount(0);
    await expect(page.locator('#savedEmpty')).toBeVisible();
    await expect(page.locator('#savedEmpty')).toHaveText('No saved foods yet.');
  });

  test('exports and imports JSON backups with status feedback', async ({ page }) => {
    await page.click('#listBtn');

    // Export when empty
    await page.click('#exportSaved');
    await expect(page.locator('#importStatus')).toHaveText('No saved foods to export.');

    // Import valid JSON file
    const validBackup = JSON.stringify([
      { id: 'pasta-1', name: 'Pasta', amount: '100', calories: '350', carbs: '70', serving: '100' },
      { name: 'Apple', carbs: '14', calories: '52', serving: '100' },
    ]);

    await page.setInputFiles('#importFile', {
      name: 'backup.json',
      mimeType: 'application/json',
      buffer: Buffer.from(validBackup),
    });

    await expect(page.locator('#importStatus')).toHaveText('Imported 2 items.');
    await expect(page.locator('#savedList .Sidebar__listItem')).toHaveCount(2);

    // Export triggers download containing the saved items
    const downloadPromise = page.waitForEvent('download');
    await page.click('#exportSaved');
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('carbs-cals-saved-foods.json');
    const downloadedPath = await download.path();
    const exportedItems = JSON.parse(await readFile(downloadedPath, 'utf8'));
    expect(exportedItems).toHaveLength(2);
    expect(exportedItems[0].name).toBe('Pasta');
    await expect(page.locator('#importStatus')).toHaveText('Exported 2 items.');

    // Import malformed JSON
    await page.setInputFiles('#importFile', {
      name: 'broken.json',
      mimeType: 'application/json',
      buffer: Buffer.from('{not valid json'),
    });
    await expect(page.locator('#importStatus')).toHaveText('Could not read JSON backup file.');

    // Import JSON array with no valid items
    await page.setInputFiles('#importFile', {
      name: 'empty.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify([{ name: '   ' }])),
    });
    await expect(page.locator('#importStatus')).toHaveText('No valid foods found in file.');
  });

  test('builds a multi-item meal with running totals, item removal, and clear', async ({ page }) => {
    const addToMealBtn = page.locator('#addToMeal');
    const mealSection = page.locator('#mealSection');

    await expect(addToMealBtn).toBeDisabled();
    await expect(mealSection).toBeHidden();

    // Add first item (ad-hoc)
    await page.fill('#amount', '50');
    await page.fill('#calories', '200');
    await page.fill('#carbs', '40');
    await expect(addToMealBtn).toBeEnabled();
    await addToMealBtn.click();

    await expect(mealSection).toBeVisible();
    await expect(page.locator('#mealList .Meal__item')).toHaveCount(1);
    await expect(page.locator('#mealList .Meal__itemName').first()).toHaveText('Item 1 (50g)');
    await expect(page.locator('#meal-calories')).toHaveText('100');
    await expect(page.locator('#meal-carbs')).toHaveText('20');
    await expect(page.locator('#amount')).toBeFocused();

    // Add second item
    await page.fill('#amount', '100');
    await page.fill('#calories', '150');
    await page.fill('#carbs', '30');
    await addToMealBtn.click();

    await expect(page.locator('#mealList .Meal__item')).toHaveCount(2);
    await expect(page.locator('#meal-calories')).toHaveText('250');
    await expect(page.locator('#meal-carbs')).toHaveText('50');

    // Persists across reload via sessionStorage
    await page.reload();
    await expect(mealSection).toBeVisible();
    await expect(page.locator('#mealList .Meal__item')).toHaveCount(2);
    await expect(page.locator('#meal-carbs')).toHaveText('50');

    // Remove first item
    await page.locator('#mealList .Meal__removeBtn').first().click();
    await expect(page.locator('#mealList .Meal__item')).toHaveCount(1);
    await expect(page.locator('#meal-calories')).toHaveText('150');
    await expect(page.locator('#meal-carbs')).toHaveText('30');

    // Clear meal
    await page.click('#clearMeal');
    await expect(mealSection).toBeHidden();
  });

  test('registers service worker and loads offline', async ({ page, context }) => {
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });

    await context.setOffline(true);
    await page.reload();
    await expect(page.locator('h1')).toHaveText('Carbs & Cals');
    await context.setOffline(false);
  });
});
