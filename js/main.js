import {
  calculateNutrition,
  calculateReverseNutrition,
  getActiveServingPreset,
} from './calculator.js';
import { removeItem, upsertItem } from './savedItems.js';
import { SaveModal } from './saveModal.js';
import { Sidebar } from './sidebar.js';
import { loadSavedItems, saveSavedItems, STORAGE_KEY } from './storage.js';

export class CarbCalculator {
  #form;
  #saveBtn;
  #mode = 'forward';
  #targetType = 'carbs';
  #modeToggle;
  #modeBtns;
  #portionLegend;
  #forwardField;
  #reverseField;
  #targetLabel;
  #targetTypeToggle;
  #targetTypeBtns;
  #targetAmount;
  #numberInputs;
  #amount;
  #calories;
  #carbs;
  #serving;
  #servingPresets;
  #servingPresetBtns;
  #portionOutputLine;
  #portionOutput;
  #caloriesOutput;
  #carbsOutput;
  #editingItemId = null;
  #saveModal;
  #sidebar;
  #ac = new AbortController();

  constructor() {
    // Form & buttons
    this.#form = document.getElementById('form');
    this.#saveBtn = document.getElementById('save');

    // Mode toggle & reverse calculator
    this.#modeToggle = document.getElementById('modeToggle');
    this.#modeBtns = document.querySelectorAll('.ModeToggle__btn');
    this.#portionLegend = document.getElementById('portionLegend');
    this.#forwardField = document.getElementById('forwardField');
    this.#reverseField = document.getElementById('reverseField');
    this.#targetLabel = document.getElementById('targetLabel');
    this.#targetTypeToggle = document.getElementById('targetTypeToggle');
    this.#targetTypeBtns = this.#targetTypeToggle.querySelectorAll('.ServingPresets__chip');
    this.#targetAmount = document.getElementById('targetAmount');

    // Inputs
    this.#numberInputs = this.#form.querySelectorAll('input[type="number"]');
    this.#amount = document.getElementById('amount');
    this.#calories = document.getElementById('calories');
    this.#carbs = document.getElementById('carbs');
    this.#serving = document.getElementById('serving');
    this.#servingPresets = document.getElementById('servingPresets');
    this.#servingPresetBtns = this.#servingPresets.querySelectorAll('.ServingPresets__chip');

    // Outputs
    this.#portionOutputLine = document.getElementById('portionOutputLine');
    this.#portionOutput = document.getElementById('portion-output');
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

    this.#init();
  }

  #init() {
    this.#sidebar.render();

    const { signal } = this.#ac;
    this.#form.addEventListener('submit', this.#handleFormSubmit, { signal });
    this.#form.addEventListener('reset', this.#handleFormReset, { signal });
    this.#modeToggle.addEventListener('click', this.#handleModeClick, { signal });
    this.#targetTypeToggle.addEventListener('click', this.#handleTargetTypeClick, { signal });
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
    setTimeout(() => {
      this.#portionOutput.textContent = '0';
      this.#caloriesOutput.textContent = '0';
      this.#carbsOutput.textContent = '0';
      this.#saveBtn.disabled = true;
      this.#syncServingPresets();
      (this.#mode === 'reverse' ? this.#targetAmount : this.#amount).focus();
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

  /**
   * Switches between forward (by weight) and reverse (by target) modes.
   * @param {MouseEvent} ev
   */
  #handleModeClick = ev => {
    const btn = ev.target.closest('.ModeToggle__btn');
    if (!btn || btn.dataset.mode === this.#mode) {
      return;
    }

    this.#mode = btn.dataset.mode;
    const isReverse = this.#mode === 'reverse';

    this.#modeBtns.forEach(b => {
      const active = b.dataset.mode === this.#mode;
      b.classList.toggle('ModeToggle__btn--active', active);
      b.setAttribute('aria-pressed', String(active));
    });

    this.#portionLegend.textContent = isReverse ? 'Target Goal' : 'Portion Information';
    this.#forwardField.hidden = isReverse;
    this.#reverseField.hidden = !isReverse;
    this.#portionOutputLine.hidden = !isReverse;

    this.#calculate();
    (isReverse ? this.#targetAmount : this.#amount).focus();
  };

  /**
   * Switches target type between carbs and calories in reverse mode.
   * @param {MouseEvent} ev
   */
  #handleTargetTypeClick = ev => {
    const btn = ev.target.closest('.ServingPresets__chip');
    if (!btn || btn.dataset.targetType === this.#targetType) {
      return;
    }

    this.#targetType = btn.dataset.targetType;
    this.#targetTypeBtns.forEach(b => {
      const active = b.dataset.targetType === this.#targetType;
      b.classList.toggle('ServingPresets__chip--active', active);
      b.setAttribute('aria-pressed', String(active));
    });

    if (this.#targetType === 'carbs') {
      this.#targetLabel.innerHTML = 'Target Carbs (<abbr title="grams">g</abbr>)';
      this.#targetAmount.placeholder = '15';
    } else {
      this.#targetLabel.textContent = 'Target Calories';
      this.#targetAmount.placeholder = '200';
    }

    this.#calculate();
    this.#targetAmount.focus();
  };

  #calculate = () => {
    if (this.#mode === 'reverse') {
      const result = calculateReverseNutrition({
        target: this.#targetAmount.valueAsNumber,
        targetType: this.#targetType,
        calories: this.#calories.valueAsNumber,
        carbs: this.#carbs.valueAsNumber,
        serving: this.#serving.valueAsNumber,
      });

      this.#portionOutput.textContent = result.portion;
      this.#caloriesOutput.textContent = result.calories;
      this.#carbsOutput.textContent = result.carbs;
      this.#saveBtn.disabled = !result.valid;
      if (result.valid) {
        this.#amount.value = result.portion;
      }
      return;
    }

    const result = calculateNutrition({
      amount: this.#amount.valueAsNumber,
      calories: this.#calories.valueAsNumber,
      carbs: this.#carbs.valueAsNumber,
      serving: this.#serving.valueAsNumber,
    });

    this.#caloriesOutput.textContent = result.calories;
    this.#carbsOutput.textContent = result.carbs;
    this.#saveBtn.disabled = !result.valid;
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
    this.#amount.value = '';
    this.#targetAmount.value = '';
    this.#calories.value = selected.calories;
    this.#carbs.value = selected.carbs;
    this.#serving.value = selected.serving || '100';
    this.#portionOutput.textContent = '0';
    this.#caloriesOutput.textContent = '0';
    this.#carbsOutput.textContent = '0';
    this.#saveBtn.disabled = true;

    this.#syncServingPresets();
    this.#sidebar.close();
    (this.#mode === 'reverse' ? this.#targetAmount : this.#amount).focus();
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
