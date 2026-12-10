import { formatTotal } from './calculator.js';
import { generateId } from './savedItems.js';

export const MEAL_STORAGE_KEY = 'mealItems';

/**
 * Loads current meal items from sessionStorage.
 * @param {Storage} [storage]
 * @returns {Array<{ id: string, label: string, amount: string, calories: number, carbs: number }>}
 */
export function loadMealItems(storage = globalThis.sessionStorage) {
  const raw = storage?.getItem(MEAL_STORAGE_KEY);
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
 * Saves meal items to sessionStorage.
 * @param {Array<object>} items
 * @param {Storage} [storage]
 */
export function saveMealItems(items, storage = globalThis.sessionStorage) {
  storage?.setItem(MEAL_STORAGE_KEY, JSON.stringify(items));
}

/**
 * Clears meal items from sessionStorage.
 * @param {Storage} [storage]
 */
export function clearMealItems(storage = globalThis.sessionStorage) {
  storage?.removeItem(MEAL_STORAGE_KEY);
}

/**
 * Appends a portion to the meal list with a unique ID and fallback label.
 * @param {Array<object>} items
 * @param {{ label?: string, amount?: string, calories: number, carbs: number }} entry
 * @param {() => string} [idGenerator]
 * @returns {Array<object>}
 */
export function addMealItem(items, { label = '', amount = '', calories, carbs }, idGenerator = generateId) {
  const trimmedLabel = String(label).trim() || `Item ${items.length + 1}`;
  return [
    ...items,
    {
      id: idGenerator(),
      label: trimmedLabel,
      amount: String(amount ?? ''),
      calories,
      carbs,
    },
  ];
}

/**
 * Removes a meal item by ID.
 * @param {Array<object>} items
 * @param {string} id
 * @returns {Array<object>}
 */
export function removeMealItem(items, id) {
  return items.filter(item => item.id !== id);
}

/**
 * Sums total calories and carbs across all meal items.
 * @param {Array<{ calories: number, carbs: number }>} items
 * @returns {{ calories: string, carbs: string }}
 */
export function calculateMealTotals(items) {
  let totalCalories = 0;
  let totalCarbs = 0;

  for (const item of items) {
    totalCalories += Number(item.calories) || 0;
    totalCarbs += Number(item.carbs) || 0;
  }

  return {
    calories: formatTotal(totalCalories),
    carbs: formatTotal(totalCarbs),
  };
}

export class MealBuilder {
  #section;
  #list;
  #itemTemplate;
  #clearBtn;
  #caloriesOutput;
  #carbsOutput;
  #ac = new AbortController();

  /**
   * @param {{
   *   section: HTMLElement,
   *   list: HTMLUListElement,
   *   itemTemplate: HTMLTemplateElement,
   *   clearBtn: HTMLButtonElement,
   *   caloriesOutput: HTMLElement,
   *   carbsOutput: HTMLElement,
   * }} options
   */
  constructor({ section, list, itemTemplate, clearBtn, caloriesOutput, carbsOutput }) {
    this.#section = section;
    this.#list = list;
    this.#itemTemplate = itemTemplate;
    this.#clearBtn = clearBtn;
    this.#caloriesOutput = caloriesOutput;
    this.#carbsOutput = carbsOutput;

    const { signal } = this.#ac;
    this.#clearBtn.addEventListener('click', this.clear, { signal });
    this.#list.addEventListener('click', this.#handleListClick, { signal });
  }

  destroy() {
    this.#ac.abort();
  }

  /**
   * @param {{ label?: string, amount?: string, calories: number, carbs: number }} entry
   */
  add(entry) {
    const updated = addMealItem(loadMealItems(), entry);
    saveMealItems(updated);
    this.render();
  }

  clear = () => {
    clearMealItems();
    this.render();
  };

  render() {
    const items = loadMealItems();
    if (!items.length) {
      this.#section.setAttribute('hidden', '');
      this.#list.textContent = '';
      this.#caloriesOutput.textContent = '0';
      this.#carbsOutput.textContent = '0';
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of items) {
      const node = this.#itemTemplate.content.cloneNode(true);
      const nameEl = node.querySelector('.Meal__itemName');
      const metaEl = node.querySelector('.Meal__itemMeta');
      const removeBtn = node.querySelector('.Meal__removeBtn');

      nameEl.textContent = item.amount ? `${item.label} (${item.amount}g)` : item.label;
      metaEl.textContent = `${formatTotal(item.carbs)}g carbs · ${formatTotal(item.calories)} cal`;
      removeBtn.dataset.mealId = item.id;
      removeBtn.setAttribute('aria-label', `Remove ${item.label} from meal`);

      frag.appendChild(node);
    }

    const totals = calculateMealTotals(items);
    this.#list.textContent = '';
    this.#list.appendChild(frag);
    this.#caloriesOutput.textContent = totals.calories;
    this.#carbsOutput.textContent = totals.carbs;
    this.#section.removeAttribute('hidden');
  }

  /**
   * @param {MouseEvent} ev
   */
  #handleListClick = ev => {
    const btn = ev.target.closest('button[data-meal-id]');
    if (!btn) {
      return;
    }

    const updated = removeMealItem(loadMealItems(), btn.dataset.mealId);
    saveMealItems(updated);
    this.render();
  };
}
