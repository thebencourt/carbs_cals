import { calculateNutrition, getActiveServingPreset } from './calculator.js';
import { removeItem, upsertItem } from './savedItems.js';
import { SaveModal } from './saveModal.js';
import {
  calculateBolusUnits,
  ICR_STORAGE_KEY,
  loadIcrSettings,
  saveIcrSettings,
  SettingsModal,
} from './settings.js';
import { Sidebar } from './sidebar.js';
import { loadSavedItems, saveSavedItems, STORAGE_KEY } from './storage.js';

export class CarbCalculator {
  #form;
  #saveBtn;
  #numberInputs;
  #amount;
  #calories;
  #carbs;
  #serving;
  #servingPresets;
  #servingPresetBtns;
  #caloriesOutput;
  #carbsOutput;
  #insulinOutputLine;
  #insulinOutput;
  #settingsBtn;
  #editingItemId = null;
  #saveModal;
  #settingsModal;
  #sidebar;
  #ac = new AbortController();

  constructor() {
    // Form & buttons
    this.#form = document.getElementById('form');
    this.#saveBtn = document.getElementById('save');
    this.#settingsBtn = document.getElementById('settingsBtn');

    // Inputs
    this.#numberInputs = this.#form.querySelectorAll('input[type="number"]');
    this.#amount = document.getElementById('amount');
    this.#calories = document.getElementById('calories');
    this.#carbs = document.getElementById('carbs');
    this.#serving = document.getElementById('serving');
    this.#servingPresets = document.getElementById('servingPresets');
    this.#servingPresetBtns = document.querySelectorAll('.ServingPresets__chip');

    // Outputs
    this.#caloriesOutput = document.getElementById('calories-output');
    this.#carbsOutput = document.getElementById('carbs-output');
    this.#insulinOutputLine = document.getElementById('insulinOutputLine');
    this.#insulinOutput = document.getElementById('insulin-output');

    // Sub-controllers
    this.#saveModal = new SaveModal({
      modal: document.getElementById('modal'),
      form: document.getElementById('saveForm'),
      nameInput: document.getElementById('name'),
      onSave: this.#handleSave,
      onClose: this.#handleModalClose,
    });

    this.#settingsModal = new SettingsModal({
      modal: document.getElementById('settingsModal'),
      form: document.getElementById('settingsForm'),
      enabledInput: document.getElementById('icrEnabled'),
      ratioInput: document.getElementById('icrRatio'),
      roundingSelect: document.getElementById('icrRounding'),
      onSave: this.#handleSettingsSave,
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
    this.#settingsBtn.addEventListener('click', this.#openSettingsModal, { signal });
    this.#numberInputs.forEach(input => input.addEventListener('input', this.#calculate, { signal }));
    this.#serving.addEventListener('input', this.#syncServingPresets, { signal });
    this.#servingPresets.addEventListener('click', this.#handleServingPresetClick, { signal });
    window.addEventListener('storage', this.#handleStorage, { signal });

    this.#syncServingPresets();
    this.#updateInsulinDisplay(0);
  }

  destroy() {
    this.#ac.abort();
    this.#saveModal.destroy();
    this.#settingsModal.destroy();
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
      this.#caloriesOutput.textContent = '0';
      this.#carbsOutput.textContent = '0';
      this.#updateInsulinDisplay(0);
      this.#saveBtn.disabled = true;
      this.#syncServingPresets();
      this.#amount.focus();
    }, 0);
  };

  /**
   * Keeps saved items and ICR settings in sync when modified in another tab.
   * @param {StorageEvent} ev
   */
  #handleStorage = ev => {
    if (ev.key === STORAGE_KEY || ev.key === null) {
      this.#sidebar.render();
    }
    if (ev.key === ICR_STORAGE_KEY || ev.key === null) {
      this.#updateInsulinDisplay(parseFloat(this.#carbsOutput.textContent) || 0);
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
    this.#updateInsulinDisplay(result.valid ? parseFloat(result.carbs) : 0);
    this.#saveBtn.disabled = !result.valid;
  };

  /**
   * @param {number} totalCarbs
   */
  #updateInsulinDisplay = totalCarbs => {
    const bolus = calculateBolusUnits(totalCarbs, loadIcrSettings());
    this.#insulinOutput.textContent = bolus.units;
    this.#insulinOutputLine.hidden = !bolus.visible;
  };

  #openSettingsModal = () => {
    this.#settingsModal.open(loadIcrSettings());
  };

  /**
   * @param {{ enabled: boolean, ratio: number, rounding: number }} settings
   */
  #handleSettingsSave = settings => {
    saveIcrSettings(settings);
    this.#updateInsulinDisplay(parseFloat(this.#carbsOutput.textContent) || 0);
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
    this.#calories.value = selected.calories;
    this.#carbs.value = selected.carbs;
    this.#serving.value = selected.serving || '100';
    this.#caloriesOutput.textContent = '0';
    this.#carbsOutput.textContent = '0';
    this.#updateInsulinDisplay(0);
    this.#saveBtn.disabled = true;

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
