export const STORAGE_KEY = 'saved';

/**
 * Safely loads and parses saved food items from storage.
 * @param {Storage} [storage]
 * @returns {Array<object>}
 */
export function loadSavedItems(storage = localStorage) {
  const raw = storage.getItem(STORAGE_KEY);
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

/**
 * Persists saved food items to storage.
 * @param {Array<object>} items
 * @param {Storage} [storage]
 */
export function saveSavedItems(items, storage = localStorage) {
  storage.setItem(STORAGE_KEY, JSON.stringify(items));
}
