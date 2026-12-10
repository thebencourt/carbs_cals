import { calculateNutrition, getActiveServingPreset } from './calculator.js';
import { removeItem, upsertItem } from './savedItems.js';
import { SaveModal } from './saveModal.js';
import { Sidebar } from './sidebar.js';
import { loadSavedItems, saveSavedItems } from './storage.js';

export class CarbCalculator {
  constructor() {
    // Form & buttons
    this.form = document.getElementById('form');
    this.resetBtn = document.getElementById('reset');
    this.saveBtn = document.getElementById('save');

    // Inputs
    this.numberInputs = document.querySelectorAll('input[type="number"]');
    this.amount = document.getElementById('amount');
    this.calories = document.getElementById('calories');
    this.carbs = document.getElementById('carbs');
    this.serving = document.getElementById('serving');
    this.servingPresets = document.getElementById('servingPresets');
    this.servingPresetBtns = document.querySelectorAll('.ServingPresets__chip');

    // Outputs
    this.caloriesOutput = document.getElementById('calories-output');
    this.carbsOutput = document.getElementById('carbs-output');

    this.editingItemId = null;

    // Bind handlers
    this.calculate = this.calculate.bind(this);
    this.reset = this.reset.bind(this);
    this.handleFormSubmit = this.handleFormSubmit.bind(this);
    this.openSaveModal = this.openSaveModal.bind(this);
    this.handleSave = this.handleSave.bind(this);
    this.handleModalClose = this.handleModalClose.bind(this);
    this.handleServingPresetClick = this.handleServingPresetClick.bind(this);
    this.syncServingPresets = this.syncServingPresets.bind(this);
    this.showSavedItem = this.showSavedItem.bind(this);
    this.editSavedItem = this.editSavedItem.bind(this);
    this.removeSavedItem = this.removeSavedItem.bind(this);
    this.handleImport = this.handleImport.bind(this);

    // Sub-controllers
    this.saveModal = new SaveModal({
      modal: document.getElementById('modal'),
      form: document.getElementById('saveForm'),
      nameInput: document.getElementById('name'),
      cancelBtn: document.getElementById('cancelSave'),
      onSave: this.handleSave,
      onClose: this.handleModalClose,
    });

    this.sidebar = new Sidebar({
      sidebar: document.getElementById('sidebar'),
      list: document.getElementById('savedList'),
      toggleBtn: document.getElementById('listBtn'),
      closeBtn: document.getElementById('closeSidebar'),
      searchInput: document.getElementById('savedSearch'),
      emptyMessage: document.getElementById('savedEmpty'),
      exportBtn: document.getElementById('exportSaved'),
      importBtn: document.getElementById('importSaved'),
      importFileInput: document.getElementById('importFile'),
      importStatus: document.getElementById('importStatus'),
      getItems: () => loadSavedItems(),
      onShow: this.showSavedItem,
      onEdit: this.editSavedItem,
      onRemove: this.removeSavedItem,
      onImport: this.handleImport,
      isModalOpen: () => this.saveModal.isOpen,
    });

    this.init();
  }

  init() {
    this.sidebar.render();

    this.form.addEventListener('submit', this.handleFormSubmit);
    this.resetBtn.addEventListener('click', this.reset);
    this.saveBtn.addEventListener('click', this.openSaveModal);
    this.numberInputs.forEach(input => input.addEventListener('input', this.calculate));
    this.serving.addEventListener('input', this.syncServingPresets);
    this.servingPresets.addEventListener('click', this.handleServingPresetClick);

    this.syncServingPresets();
  }

  /**
   * Handles form submit (Enter key) by opening Save modal if calculation is valid.
   * @param {SubmitEvent} ev
   */
  handleFormSubmit(ev) {
    ev.preventDefault();
    this.calculate();
    if (!this.saveBtn.disabled) {
      this.openSaveModal();
    }
  }

  calculate() {
    const result = calculateNutrition({
      amount: this.amount.value,
      calories: this.calories.value,
      carbs: this.carbs.value,
      serving: this.serving.value,
    });

    this.caloriesOutput.textContent = result.calories;
    this.carbsOutput.textContent = result.carbs;
    this.saveBtn.disabled = !result.valid;
  }

  reset() {
    this.editingItemId = null;
    this.amount.value = '';
    this.calories.value = '';
    this.carbs.value = '';
    this.serving.value = '100';

    this.caloriesOutput.textContent = '0';
    this.carbsOutput.textContent = '0';
    this.saveBtn.disabled = true;

    this.syncServingPresets();
    this.amount.focus();
  }

  openSaveModal() {
    let initialName = '';
    if (this.editingItemId) {
      const existing = loadSavedItems().find(x => x.id === this.editingItemId);
      if (existing) {
        initialName = existing.name;
      }
    }
    this.saveModal.open(initialName);
  }

  handleModalClose() {
    if (!this.saveBtn.disabled) {
      this.saveBtn.focus();
    }
  }

  /**
   * @param {string} name
   */
  handleSave(name) {
    const existing = loadSavedItems();
    const { items } = upsertItem(existing, {
      id: this.editingItemId,
      name,
      amount: this.amount.value,
      calories: this.calories.value,
      carbs: this.carbs.value,
      serving: this.serving.value,
    });

    saveSavedItems(items);
    this.editingItemId = null;

    this.saveModal.close();
    this.reset();
    this.sidebar.render();
  }

  /**
   * @param {MouseEvent} ev
   */
  handleServingPresetClick(ev) {
    const chip = ev.target.closest('.ServingPresets__chip');
    if (!chip) {
      return;
    }

    const { serving } = chip.dataset;
    this.serving.value = serving;
    this.syncServingPresets();
    this.calculate();

    if (serving === '') {
      this.serving.focus();
    }
  }

  syncServingPresets() {
    const activePreset = getActiveServingPreset(this.serving.value);

    this.servingPresetBtns.forEach(btn => {
      const isActive = btn.dataset.serving === activePreset;
      btn.classList.toggle('ServingPresets__chip--active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  /**
   * Loads a saved food's nutrition label and focuses Amount (g) for today's portion.
   * @param {string} id
   */
  showSavedItem(id) {
    const selected = loadSavedItems().find(x => x.id === id);
    if (!selected) {
      return;
    }

    this.editingItemId = null;
    this.amount.value = '';
    this.calories.value = selected.calories;
    this.carbs.value = selected.carbs;
    this.serving.value = selected.serving || '100';
    this.caloriesOutput.textContent = '0';
    this.carbsOutput.textContent = '0';
    this.saveBtn.disabled = true;

    this.syncServingPresets();
    this.sidebar.close();
    this.amount.focus();
  }

  /**
   * Loads a saved food for editing so saving updates it in place.
   * @param {string} id
   */
  editSavedItem(id) {
    const selected = loadSavedItems().find(x => x.id === id);
    if (!selected) {
      return;
    }

    this.editingItemId = selected.id;
    this.amount.value = selected.amount || selected.serving || '100';
    this.calories.value = selected.calories;
    this.carbs.value = selected.carbs;
    this.serving.value = selected.serving || '100';

    this.syncServingPresets();
    this.calculate();
    this.sidebar.close();
    this.calories.focus();
  }

  /**
   * @param {string} id
   */
  removeSavedItem(id) {
    const updated = removeItem(loadSavedItems(), id);
    if (this.editingItemId === id) {
      this.editingItemId = null;
    }

    saveSavedItems(updated);
    this.sidebar.render();
  }

  /**
   * @param {Array<object>} mergedItems
   */
  handleImport(mergedItems) {
    saveSavedItems(mergedItems);
    this.sidebar.render();
  }
}

new CarbCalculator();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
