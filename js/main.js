import { calculateNutrition, getActiveServingPreset } from './calculator.js';
import { MealBuilder } from './meal.js';
import { removeItem, upsertItem } from './savedItems.js';
import { SaveModal } from './saveModal.js';
import { Sidebar } from './sidebar.js';
import { loadSavedItems, saveSavedItems, STORAGE_KEY } from './storage.js';

export class CarbCalculator {
  #form;
  #saveBtn;
  #addToMealBtn;
  #numberInputs;
  #amount;
  #calories;
  #carbs;
  #serving;
  #servingPresets;
  #servingPresetBtns;
  #caloriesOutput;
  #carbsOutput;
  #editingItemId = null;
  #currentItemName = '';
  #saveModal;
  #sidebar;
  #mealBuilder;
  #ac = new AbortController();

  constructor() {
    // Form & buttons
    this.#form = document.getElementById('form');
    this.#saveBtn = document.getElementById('save');
    this.#addToMealBtn = document.getElementById('addToMeal');

    // Inputs
    this.#numberInputs = document.querySelectorAll('input[type="number"]');
    this.#amount = document.getElementById('amount');
    this.#calories = document.getElementById('calories');
    this.#carbs = document.getElementById('carbs');
    this.#serving = document.getElementById('serving');
    this.#servingPresets = document.getElementById('servingPresets');
    this.#servingPresetBtns = document.querySelectorAll('.ServingPresets__chip');

    // Outputs
    this.#caloriesOutput = document.getElementById('calories-output');
    this.#carbsOutput = document.getElementById('carbs-output');

    // Sub-controllers
    this.#saveModal = new SaveModal({
      modal: document.getElementById('modal'),
      form: document.getElementById('saveForm'),
      nameInput: document.getElementById('name'),
      onSave: this.#handleSave,
      onClose: this.#handleModalClose,
    });

    this.#sidebar = new Sidebar({
      sidebar: document.getElementById('sidebar'),
      list: document.getElementById('savedList'),
      itemTemplate: document.getElementById('savedItemTemplate'),
      searchInput: document.getElementById('savedSearch'),
      emptyMessage: document.getElementById('savedEmpty'),
      exportBtn: document.getElementById('exportSaved'),
      importBtn: document.getElementById('importSaved'),
      importFileInput: document.getElementById('importFile'),
      importStatus: document.getElementById('importStatus'),
      getItems: () => loadSavedItems(),
      onShow: this.#showSavedItem,
      onEdit: this.#editSavedItem,
      onRemove: this.#removeSavedItem,
      onImport: this.#handleImport,
    });

    this.#mealBuilder = new MealBuilder({
      section: document.getElementById('mealSection'),
      list: document.getElementById('mealList'),
      itemTemplate: document.getElementById('mealItemTemplate'),
      clearBtn: document.getElementById('clearMeal'),
      caloriesOutput: document.getElementById('meal-calories'),
      carbsOutput: document.getElementById('meal-carbs'),
    });

    this.#init();
  }

  #init() {
    this.#sidebar.render();
    this.#mealBuilder.render();

    const { signal } = this.#ac;
    this.#form.addEventListener('submit', this.#handleFormSubmit, { signal });
    this.#form.addEventListener('reset', this.#handleFormReset, { signal });
    this.#addToMealBtn.addEventListener('click', this.#handleAddToMeal, { signal });
    this.#numberInputs.forEach(input => input.addEventListener('input', this.#calculate, { signal }));
    this.#serving.addEventListener('input', this.#syncServingPresets, { signal });
    this.#servingPresets.addEventListener('click', this.#handleServingPresetClick, { signal });
    window.addEventListener('storage', this.#handleStorage, { signal });

    this.#syncServingPresets();
  }

  destroy() {
    this.#ac.abort();
    this.#saveModal.destroy();
    this.#sidebar.destroy();
    this.#mealBuilder.destroy();
  }

  /**
   * Handles form submit (Enter key) by opening Save modal if calculation is valid.
   * @param {SubmitEvent} ev
   */
  #handleFormSubmit = ev => {
    ev.preventDefault();
    this.#calculate();
    if (!this.#saveBtn.disabled) {
      this.#openSaveModal();
    }
  };

  /**
   * Syncs outputs and preset chips after the native form reset restores default input values.
   */
  #handleFormReset = () => {
    this.#editingItemId = null;
    this.#currentItemName = '';
    setTimeout(() => {
      this.#caloriesOutput.textContent = '0';
      this.#carbsOutput.textContent = '0';
      this.#saveBtn.disabled = true;
      this.#addToMealBtn.disabled = true;
      this.#syncServingPresets();
      this.#amount.focus();
    }, 0);
  };

  /**
   * Keeps saved items in sync when modified in another tab.
   * @param {StorageEvent} ev
   */
  #handleStorage = ev => {
    if (ev.key === STORAGE_KEY || ev.key === null) {
      this.#sidebar.render();
    }
  };

  #calculate = () => {
    const result = calculateNutrition({
      amount: this.#amount.valueAsNumber,
      calories: this.#calories.valueAsNumber,
      carbs: this.#carbs.valueAsNumber,
      serving: this.#serving.valueAsNumber,
    });

    this.#caloriesOutput.textContent = result.calories;
    this.#carbsOutput.textContent = result.carbs;
    this.#saveBtn.disabled = !result.valid;
    this.#addToMealBtn.disabled = !result.valid;
  };

  #handleAddToMeal = () => {
    if (this.#addToMealBtn.disabled) {
      return;
    }

    const calories = parseFloat(this.#caloriesOutput.textContent);
    const carbs = parseFloat(this.#carbsOutput.textContent);
    if (!Number.isFinite(calories) || !Number.isFinite(carbs)) {
      return;
    }

    this.#mealBuilder.add({
      label: this.#currentItemName,
      amount: this.#amount.value,
      calories,
      carbs,
    });

    HTMLFormElement.prototype.reset.call(this.#form);
  };

  #openSaveModal = () => {
    let initialName = '';
    if (this.#editingItemId) {
      const existing = loadSavedItems().find(x => x.id === this.#editingItemId);
      if (existing) {
        initialName = existing.name;
      }
    }
    this.#saveModal.open(initialName);
  };

  #handleModalClose = () => {
    if (!this.#saveBtn.disabled) {
      this.#saveBtn.focus();
    }
  };

  /**
   * @param {string} name
   */
  #handleSave = name => {
    const existing = loadSavedItems();
    const { items } = upsertItem(existing, {
      id: this.#editingItemId,
      name,
      amount: this.#amount.value,
      calories: this.#calories.value,
      carbs: this.#carbs.value,
      serving: this.#serving.value,
    });

    saveSavedItems(items);
    this.#editingItemId = null;

    this.#saveModal.close();
    HTMLFormElement.prototype.reset.call(this.#form);
    this.#sidebar.render();
  };

  /**
   * @param {MouseEvent} ev
   */
  #handleServingPresetClick = ev => {
    const chip = ev.target.closest('.ServingPresets__chip');
    if (!chip) {
      return;
    }

    const { serving } = chip.dataset;
    this.#serving.value = serving;
    this.#syncServingPresets();
    this.#calculate();

    if (serving === '') {
      this.#serving.focus();
    }
  };

  #syncServingPresets = () => {
    const activePreset = getActiveServingPreset(this.#serving.value);

    this.#servingPresetBtns.forEach(btn => {
      const isActive = btn.dataset.serving === activePreset;
      btn.classList.toggle('ServingPresets__chip--active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  };

  /**
   * Loads a saved food's nutrition label and focuses Amount (g) for today's portion.
   * @param {string} id
   */
  #showSavedItem = id => {
    const selected = loadSavedItems().find(x => x.id === id);
    if (!selected) {
      return;
    }

    this.#editingItemId = null;
    this.#currentItemName = selected.name;
    this.#amount.value = '';
    this.#calories.value = selected.calories;
    this.#carbs.value = selected.carbs;
    this.#serving.value = selected.serving || '100';
    this.#caloriesOutput.textContent = '0';
    this.#carbsOutput.textContent = '0';
    this.#saveBtn.disabled = true;
    this.#addToMealBtn.disabled = true;

    this.#syncServingPresets();
    this.#sidebar.close();
    this.#amount.focus();
  };

  /**
   * Loads a saved food for editing so saving updates it in place.
   * @param {string} id
   */
  #editSavedItem = id => {
    const selected = loadSavedItems().find(x => x.id === id);
    if (!selected) {
      return;
    }

    this.#editingItemId = selected.id;
    this.#amount.value = selected.amount || selected.serving || '100';
    this.#calories.value = selected.calories;
    this.#carbs.value = selected.carbs;
    this.#serving.value = selected.serving || '100';

    this.#syncServingPresets();
    this.#calculate();
    this.#sidebar.close();
    this.#calories.focus();
  };

  /**
   * @param {string} id
   */
  #removeSavedItem = id => {
    const updated = removeItem(loadSavedItems(), id);
    if (this.#editingItemId === id) {
      this.#editingItemId = null;
    }

    saveSavedItems(updated);
    this.#sidebar.render({ animate: true });
  };

  /**
   * @param {Array<object>} mergedItems
   */
  #handleImport = mergedItems => {
    saveSavedItems(mergedItems);
    this.#sidebar.render({ animate: true });
  };
}

new CarbCalculator();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
