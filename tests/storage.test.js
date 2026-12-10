import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { loadSavedItems, saveSavedItems } from '../js/storage.js';

function createMemoryStorage(initial = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  };
}

describe('storage', () => {
  it('returns an empty array when storage is empty, corrupt, or non-array', () => {
    assert.deepEqual(loadSavedItems(createMemoryStorage()), []);
    assert.deepEqual(loadSavedItems(createMemoryStorage({ saved: '{bad json' })), []);
    assert.deepEqual(loadSavedItems(createMemoryStorage({ saved: '{"a":1}' })), []);
  });

  it('round-trips saved items', () => {
    const storage = createMemoryStorage();
    const items = [{ id: '1', name: 'Rice', amount: '100', calories: '130', carbs: '28', serving: '100' }];

    saveSavedItems(items, storage);
    assert.deepEqual(loadSavedItems(storage), items);
  });
});
