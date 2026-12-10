import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateBolusUnits,
  DEFAULT_ICR_SETTINGS,
  ICR_STORAGE_KEY,
  loadIcrSettings,
  saveIcrSettings,
} from '../js/settings.js';

function createMemoryStorage() {
  const store = new Map();
  return {
    getItem: key => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
  };
}

describe('calculateBolusUnits', () => {
  it('hides estimate when disabled or ratio is invalid', () => {
    assert.deepEqual(calculateBolusUnits(40, { enabled: false, ratio: 10, rounding: 0.5 }), {
      visible: false,
      units: '0',
    });
    assert.deepEqual(calculateBolusUnits(40, { enabled: true, ratio: 0, rounding: 0.5 }), {
      visible: false,
      units: '0',
    });
  });

  it('rounds to half units, whole units, and 0.1 units', () => {
    assert.deepEqual(calculateBolusUnits(23, { enabled: true, ratio: 10, rounding: 0.5 }), {
      visible: true,
      units: '2.5',
    });
    assert.deepEqual(calculateBolusUnits(23, { enabled: true, ratio: 10, rounding: 1 }), {
      visible: true,
      units: '2',
    });
    assert.deepEqual(calculateBolusUnits(23, { enabled: true, ratio: 10, rounding: 0.1 }), {
      visible: true,
      units: '2.3',
    });
  });

  it('handles zero or negative carbs safely', () => {
    assert.deepEqual(calculateBolusUnits(0, { enabled: true, ratio: 10, rounding: 0.5 }), {
      visible: true,
      units: '0',
    });
    assert.deepEqual(calculateBolusUnits(-5, { enabled: true, ratio: 10, rounding: 0.5 }), {
      visible: true,
      units: '0',
    });
  });
});

describe('ICR settings storage', () => {
  it('returns defaults when empty or corrupted', () => {
    const storage = createMemoryStorage();
    assert.deepEqual(loadIcrSettings(storage), DEFAULT_ICR_SETTINGS);

    storage.setItem(ICR_STORAGE_KEY, '{invalid');
    assert.deepEqual(loadIcrSettings(storage), DEFAULT_ICR_SETTINGS);

    storage.setItem(ICR_STORAGE_KEY, JSON.stringify({ enabled: true, ratio: -2, rounding: 3 }));
    assert.deepEqual(loadIcrSettings(storage), { enabled: true, ratio: 10, rounding: 0.5 });
  });

  it('round-trips valid settings', () => {
    const storage = createMemoryStorage();
    const custom = { enabled: true, ratio: 12, rounding: 1 };
    saveIcrSettings(custom, storage);
    assert.deepEqual(loadIcrSettings(storage), custom);
  });
});
