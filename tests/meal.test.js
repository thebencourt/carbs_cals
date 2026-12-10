import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  addMealItem,
  calculateMealTotals,
  clearMealItems,
  loadMealItems,
  MEAL_STORAGE_KEY,
  removeMealItem,
  saveMealItems,
} from '../js/meal.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: key => store.delete(key),
  };
}

describe('meal helpers', () => {
  it('adds items with explicit or fallback labels', () => {
    let items = [];
    items = addMealItem(items, { label: 'Rice', amount: '120', calories: 156, carbs: 33.6 }, () => 'id-1');
    items = addMealItem(items, { amount: '50', calories: 100, carbs: 10 }, () => 'id-2');

    assert.equal(items.length, 2);
    assert.deepEqual(items[0], { id: 'id-1', label: 'Rice', amount: '120', calories: 156, carbs: 33.6 });
    assert.deepEqual(items[1], { id: 'id-2', label: 'Item 2', amount: '50', calories: 100, carbs: 10 });
  });

  it('removes only the matching meal item', () => {
    const items = [
      { id: '1', label: 'Rice', amount: '100', calories: 130, carbs: 28 },
      { id: '2', label: 'Sauce', amount: '50', calories: 40, carbs: 6 },
    ];
    assert.deepEqual(removeMealItem(items, '1'), [items[1]]);
  });

  it('sums and formats total calories and carbs across items', () => {
    const totals = calculateMealTotals([
      { calories: 156, carbs: 33.6 },
      { calories: 44.25, carbs: 6.4 },
    ]);
    assert.deepEqual(totals, { calories: '200.25', carbs: '40' });
  });

  it('round-trips and clears meal items in storage', () => {
    const storage = createMemoryStorage();
    assert.deepEqual(loadMealItems(storage), []);

    storage.setItem(MEAL_STORAGE_KEY, '{bad json');
    assert.deepEqual(loadMealItems(storage), []);

    const items = [{ id: '1', label: 'Oats', amount: '60', calories: 220, carbs: 36 }];
    saveMealItems(items, storage);
    assert.deepEqual(loadMealItems(storage), items);

    clearMealItems(storage);
    assert.deepEqual(loadMealItems(storage), []);
  });
});
