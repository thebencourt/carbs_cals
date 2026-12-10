/**
 * Generates a unique ID for a saved item.
 * @returns {string}
 */
export function generateId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}_${Math.random().toString(36).slice(2)}`;
}

/**
 * Inserts a new item or updates an existing item in place when its ID matches.
 * @param {Array<object>} items
 * @param {{ id?: string|null, name: string, amount: string, calories: string, carbs: string, serving: string }} entry
 * @param {() => string} [createId]
 * @returns {{ items: Array<object>, item: object }}
 */
export function upsertItem(items, entry, createId = generateId) {
  const trimmedName = String(entry.name ?? '').trim();
  const isEditing = Boolean(entry.id && items.some(x => x.id === entry.id));
  const id = isEditing ? entry.id : createId();

  const item = {
    id,
    name: trimmedName,
    amount: entry.amount != null ? String(entry.amount) : '',
    calories: entry.calories != null ? String(entry.calories) : '',
    carbs: entry.carbs != null ? String(entry.carbs) : '',
    serving: entry.serving != null ? String(entry.serving) : '',
  };

  const updated = isEditing
    ? items.map(existing => (existing.id === id ? item : existing))
    : [...items, item];

  return { items: updated, item };
}

/**
 * Removes an item by ID.
 * @param {Array<object>} items
 * @param {string} id
 * @returns {Array<object>}
 */
export function removeItem(items, id) {
  return items.filter(item => item.id !== id);
}

/**
 * Filters items by a case-insensitive name query.
 * @param {Array<object>} items
 * @param {string} query
 * @returns {Array<object>}
 */
export function filterItems(items, query) {
  const normalized = String(query ?? '').trim().toLowerCase();
  if (!normalized) {
    return items;
  }
  return items.filter(item => String(item.name ?? '').toLowerCase().includes(normalized));
}

/**
 * Parses and normalizes an imported JSON backup array, deduplicating IDs against existing items.
 * Throws if the JSON is invalid or does not decode to an array.
 * @param {string} jsonText
 * @param {Array<object>} [existingItems]
 * @param {() => string} [createId]
 * @returns {{ merged: Array<object>, imported: Array<object> }}
 */
export function parseImportedItems(jsonText, existingItems = [], createId = generateId) {
  const parsed = JSON.parse(String(jsonText));
  if (!Array.isArray(parsed)) {
    throw new Error('Expected an array');
  }

  const existingIds = new Set(existingItems.map(item => item.id));
  const imported = [];

  parsed.forEach(entry => {
    if (!entry || typeof entry.name !== 'string' || !entry.name.trim()) {
      return;
    }

    const rawId = typeof entry.id === 'string' && entry.id.trim()
      ? entry.id.trim()
      : createId();
    let id = rawId;
    while (existingIds.has(id)) {
      id = `${rawId}_${Math.random().toString(36).slice(2, 6)}`;
    }
    existingIds.add(id);

    imported.push({
      id,
      name: entry.name.trim(),
      amount: entry.amount != null ? String(entry.amount) : '',
      calories: entry.calories != null ? String(entry.calories) : '',
      carbs: entry.carbs != null ? String(entry.carbs) : '',
      serving: entry.serving != null && String(entry.serving) ? String(entry.serving) : '100',
    });
  });

  return {
    merged: [...existingItems, ...imported],
    imported,
  };
}
