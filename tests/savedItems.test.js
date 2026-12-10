import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  filterItems,
  generateId,
  parseImportedItems,
  removeItem,
  upsertItem,
} from '../js/savedItems.js';

describe('generateId', () => {
  it('generates a UUID via crypto.randomUUID', () => {
    const id = generateId();
    assert.match(id, /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i);
  });
});

describe('upsertItem', () => {
  it('appends a new item with a generated ID', () => {
    const { items, item } = upsertItem(
      [],
      { name: '  Oats  ', amount: '50', calories: '380', carbs: '66', serving: '100' },
      () => 'id-1'
    );

    assert.equal(item.id, 'id-1');
    assert.equal(item.name, 'Oats');
    assert.equal(items.length, 1);
  });

  it('updates an existing item in place when ID matches', () => {
    const existing = [
      { id: 'id-1', name: 'Oats', amount: '50', calories: '380', carbs: '66', serving: '100' },
      { id: 'id-2', name: 'Rice', amount: '100', calories: '130', carbs: '28', serving: '100' },
    ];

    const { items } = upsertItem(existing, {
      id: 'id-1',
      name: 'Rolled Oats',
      amount: '40',
      calories: '370',
      carbs: '60',
      serving: '100',
    });

    assert.equal(items.length, 2);
    assert.equal(items[0].name, 'Rolled Oats');
    assert.equal(items[0].amount, '40');
    assert.equal(items[1].id, 'id-2');
  });
});

describe('removeItem', () => {
  it('removes only the item with the matching ID', () => {
    const items = [{ id: 'a', name: 'A' }, { id: 'b', name: 'B' }];
    assert.deepEqual(removeItem(items, 'a'), [{ id: 'b', name: 'B' }]);
  });
});

describe('filterItems', () => {
  const items = [
    { id: '1', name: 'Brown Rice' },
    { id: '2', name: 'Rolled Oats' },
  ];

  it('filters case-insensitively and trims whitespace', () => {
    assert.deepEqual(filterItems(items, '  rice '), [{ id: '1', name: 'Brown Rice' }]);
  });

  it('returns all items when query is empty', () => {
    assert.equal(filterItems(items, '').length, 2);
  });
});

describe('parseImportedItems', () => {
  it('merges valid entries, skips invalid ones, and deduplicates IDs', () => {
    const existing = [
      { id: 'dup', name: 'Existing', amount: '100', calories: '100', carbs: '10', serving: '100' },
    ];
    const json = JSON.stringify([
      { id: 'dup', name: '  Pasta  ', amount: 80, calories: 350, carbs: 70 },
      { name: '   ' },
      null,
      { name: 'Apple', carbs: '14', serving: '100' },
    ]);

    const { merged, imported } = parseImportedItems(json, existing, () => 'gen-1');

    assert.equal(imported.length, 2);
    assert.equal(merged.length, 3);
    assert.notEqual(imported[0].id, 'dup');
    assert.equal(imported[0].name, 'Pasta');
    assert.equal(imported[0].serving, '100');
    assert.equal(imported[1].id, 'gen-1');
    assert.equal(imported[1].calories, '');
  });

  it('throws on invalid JSON or non-array payloads', () => {
    assert.throws(() => parseImportedItems('not-json'));
    assert.throws(() => parseImportedItems('{"name":"Rice"}'), /Expected an array/);
  });
});
