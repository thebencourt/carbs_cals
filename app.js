class CarbCalculator {
  constructor() {
    // Form/buttons
    this.form = document.getElementById('form');
    this.resetBtn = document.getElementById('reset');
    this.saveBtn = document.getElementById('save');
    this.saveEntryBtn = document.getElementById('saveEntry');
    this.listBtn = document.getElementById('listBtn');

    // Inputs
    this.numberInputs = document.querySelectorAll('input[type="number"]');
    this.amount = document.getElementById('amount');
    this.calories = document.getElementById('calories');
    this.carbs = document.getElementById('carbs');
    this.serving = document.getElementById('serving');
    this.servingPresets = document.getElementById('servingPresets');
    this.servingPresetBtns = document.querySelectorAll('.ServingPresets__chip');
    this.name = document.getElementById('name');

    // Outputs
    this.caloriesOutput = document.getElementById('calories-output');
    this.carbsOutput = document.getElementById('carbs-output');

    // Modal
    this.modal = document.getElementById('modal');
    this.saveForm = document.getElementById('saveForm');
    this.cancelSaveBtn = document.getElementById('cancelSave');

    // Sidebar
    this.sidebar = document.getElementById('sidebar');
    this.list = document.getElementById('savedList');
    this.closeSidebarBtn = document.getElementById('closeSidebar');
    this.savedSearch = document.getElementById('savedSearch');
    this.savedEmpty = document.getElementById('savedEmpty');
    this.exportSavedBtn = document.getElementById('exportSaved');
    this.importSavedBtn = document.getElementById('importSaved');
    this.importFileInput = document.getElementById('importFile');
    this.importStatus = document.getElementById('importStatus');
    this.editingItemId = null;

    // Bind
    this.init = this.init.bind(this);
    this.setupList = this.setupList.bind(this);
    this.toggleList = this.toggleList.bind(this);
    this.closeList = this.closeList.bind(this);
    this.handleOutsideClick = this.handleOutsideClick.bind(this);
    this.handleKeydown = this.handleKeydown.bind(this);
    this.handleSavedItemClick = this.handleSavedItemClick.bind(this);
    this.handleSearchInput = this.handleSearchInput.bind(this);
    this.exportSavedItems = this.exportSavedItems.bind(this);
    this.handleImportFile = this.handleImportFile.bind(this);
    this.calculate = this.calculate.bind(this);
    this.reset = this.reset.bind(this);
    this.handleFormSubmit = this.handleFormSubmit.bind(this);
    this.openModal = this.openModal.bind(this);
    this.closeModal = this.closeModal.bind(this);
    this.handleModalClick = this.handleModalClick.bind(this);
    this.handleModalClose = this.handleModalClose.bind(this);
    this.save = this.save.bind(this);
    this.handleServingPresetClick = this.handleServingPresetClick.bind(this);
    this.syncServingPresets = this.syncServingPresets.bind(this);
    this.showSavedItem = this.showSavedItem.bind(this);
    this.removeSavedItem = this.removeSavedItem.bind(this);

    // Go!
    this.init();
  }

  init() {
    this.setupList();

    // Add event listeners
    this.listBtn.addEventListener('click', this.toggleList);
    this.closeSidebarBtn.addEventListener('click', this.closeList);
    this.savedSearch.addEventListener('input', this.handleSearchInput);
    this.exportSavedBtn.addEventListener('click', this.exportSavedItems);
    this.importSavedBtn.addEventListener('click', () => this.importFileInput.click());
    this.importFileInput.addEventListener('change', this.handleImportFile);
    document.addEventListener('click', this.handleOutsideClick);
    document.addEventListener('keydown', this.handleKeydown);
    this.list.addEventListener('click', this.handleSavedItemClick);
    this.form.addEventListener('submit', this.handleFormSubmit);
    this.resetBtn.addEventListener('click', this.reset);
    this.saveBtn.addEventListener('click', this.openModal);
    this.saveForm.addEventListener('submit', this.save);
    this.cancelSaveBtn.addEventListener('click', this.closeModal);
    this.modal.addEventListener('click', this.handleModalClick);
    this.modal.addEventListener('close', this.handleModalClose);
    this.numberInputs.forEach(i => i.addEventListener('input', this.calculate));
    this.serving.addEventListener('input', this.syncServingPresets);
    this.servingPresets.addEventListener('click', this.handleServingPresetClick);
    this.syncServingPresets();
  }

  /**
   * Safely parses saved items from localStorage
   * @returns {Array}
   */
  getSavedItems() {
    const raw = localStorage.getItem('saved');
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
   * Handles form submit (Enter key) by opening Save modal if calculation is valid
   * @param {Event} ev
   */
  handleFormSubmit(ev) {
    ev.preventDefault();
    this.calculate();
    if (!this.saveBtn.disabled) {
      this.openModal();
    }
  }

  /**
   * Live validation and calculation
   */
  calculate() {
    // Check we have required values
    if (!this.amount.value || (!this.calories.value && !this.carbs.value) || !this.serving.value) {
      this.caloriesOutput.textContent = '0';
      this.carbsOutput.textContent = '0';
      this.saveBtn.disabled = true;
      return;
    }

    // Get values, default any optional ones to 0
    const amountVal = parseFloat(this.amount.value);
    const caloriesVal = parseFloat(this.calories.value) || 0;
    const carbsVal = parseFloat(this.carbs.value) || 0;
    const servingVal = parseFloat(this.serving.value);

    // Check values entered are valid and prevent division by zero or negative values
    if (
      !Number.isFinite(amountVal) ||
      !Number.isFinite(caloriesVal) ||
      !Number.isFinite(carbsVal) ||
      !Number.isFinite(servingVal) ||
      amountVal < 0 ||
      caloriesVal < 0 ||
      carbsVal < 0 ||
      servingVal <= 0
    ) {
      this.caloriesOutput.textContent = '0';
      this.carbsOutput.textContent = '0';
      this.saveBtn.disabled = true;
      return;
    }

    // Do the math!
    const caloriesPerGram = caloriesVal / servingVal;
    const carbsPerGram = carbsVal / servingVal;
    const totalCals = caloriesPerGram * amountVal;
    const totalCarbs = carbsPerGram * amountVal;

    // Round to two decimals
    const fixedCalories = totalCals.toFixed(2);
    const fixedCarbs = totalCarbs.toFixed(2);

    // If decimals are 00 then remove
    this.caloriesOutput.textContent = fixedCalories.split('.')[1] === '00'
      ? fixedCalories.split('.')[0]
      : fixedCalories;

    this.carbsOutput.textContent = fixedCarbs.split('.')[1] === '00'
      ? fixedCarbs.split('.')[0]
      : fixedCarbs;

    this.saveBtn.disabled = false;
  }

  /**
   * Resets all form fields and outputs
   */
  reset() {
    this.amount.value = '';
    this.calories.value = '';
    this.carbs.value = '';
    this.serving.value = '100';
    this.name.value = '';

    this.caloriesOutput.textContent = '0';
    this.carbsOutput.textContent = '0';
    this.saveBtn.disabled = true;

    this.syncServingPresets();
    this.amount.focus();
  }

  /**
   * Opens the save entry modal
   */
  openModal() {
    if (this.editingItemId) {
      const existing = this.getSavedItems().find(x => x.id === this.editingItemId);
      if (existing) {
        this.name.value = existing.name;
      }
    }
    if (!this.modal.open) {
      this.modal.showModal();
    }
    requestAnimationFrame(() => this.name.focus());
  }

  /**
   * Closes the save entry modal
   */
  closeModal() {
    if (this.modal.open) {
      this.modal.close();
    }
  }

  /**
   * Closes the native dialog when clicking on its backdrop
   * @param {MouseEvent} ev
   */
  handleModalClick(ev) {
    if (ev.target === this.modal) {
      this.closeModal();
    }
  }

  /**
   * Cleans up modal state and restores focus after the dialog closes
   */
  handleModalClose() {
    this.name.value = '';
    if (!this.saveBtn.disabled) {
      this.saveBtn.focus();
    }
  }

  /**
   * Handles Escape key to close the sidebar (dialog handles Escape natively)
   * @param {KeyboardEvent} ev
   */
  handleKeydown(ev) {
    if (ev.key === 'Escape' && !this.modal.open && this.sidebar.classList.contains('Sidebar--active')) {
      this.closeList();
    }
  }

  /**
   * Saves the entry to localStorage
   * @param {Event} ev
   */
  save(ev) {
    if (ev) {
      ev.preventDefault();
    }

    const trimmedName = this.name.value.trim();
    if (!trimmedName) {
      this.name.focus();
      return;
    }

    const parsed = this.getSavedItems();
    const isEditing = Boolean(this.editingItemId && parsed.some(x => x.id === this.editingItemId));
    const id = isEditing
      ? this.editingItemId
      : (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}_${Math.random().toString(36).slice(2)}`);

    const data = {
      id,
      name: trimmedName,
      amount: this.amount.value,
      calories: this.calories.value,
      carbs: this.carbs.value,
      serving: this.serving.value,
    };

    const updated = isEditing
      ? parsed.map(item => (item.id === id ? data : item))
      : [...parsed, data];

    localStorage.setItem('saved', JSON.stringify(updated));
    this.editingItemId = null;

    this.closeModal();
    this.reset();

    this.setupList();
  }

  /**
   * Handles clicks on serving size preset chips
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

  /**
   * Highlights the matching serving size preset chip
   */
  syncServingPresets() {
    const current = this.serving.value.trim();
    const presetValues = ['100', '50', '30'];
    const isCustom = !presetValues.includes(current);

    this.servingPresetBtns.forEach(btn => {
      const target = btn.dataset.serving;
      const isActive = target === '' ? isCustom : target === current;
      btn.classList.toggle('ServingPresets__chip--active', isActive);
      btn.setAttribute('aria-pressed', String(isActive));
    });
  }

  /**
   * toggleList
   */
  toggleList() {
    const isActive = this.sidebar.classList.toggle('Sidebar--active');
    this.listBtn.setAttribute('aria-expanded', String(isActive));
  }

  /**
   * Closes the sidebar
   */
  closeList() {
    this.sidebar.classList.remove('Sidebar--active');
    this.listBtn.setAttribute('aria-expanded', 'false');
  }

  /**
   * Closes the sidebar when clicking outside of it
   * @param {MouseEvent} ev
   */
  handleOutsideClick(ev) {
    if (
      this.sidebar.classList.contains('Sidebar--active') &&
      !this.sidebar.contains(ev.target) &&
      !this.listBtn.contains(ev.target)
    ) {
      this.closeList();
    }
  }

  /**
   * Filters the saved items list when typing in search
   */
  handleSearchInput() {
    this.setupList();
  }

  /**
   * Exports saved items as a downloadable JSON file
   */
  exportSavedItems() {
    const items = this.getSavedItems();
    if (!items.length) {
      this.importStatus.textContent = 'No saved foods to export.';
      return;
    }

    const blob = new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'carbs-cals-saved-foods.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    this.importStatus.textContent = `Exported ${items.length} item${items.length === 1 ? '' : 's'}.`;
  }

  /**
   * Imports saved items from a user-selected JSON backup file
   * @param {Event} ev
   */
  handleImportFile(ev) {
    const file = ev.target.files && ev.target.files[0];
    this.importFileInput.value = '';
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!Array.isArray(parsed)) {
          throw new Error('Expected an array');
        }

        const existing = this.getSavedItems();
        const existingIds = new Set(existing.map(item => item.id));
        const validNew = [];

        parsed.forEach(entry => {
          if (!entry || typeof entry.name !== 'string' || !entry.name.trim()) {
            return;
          }

          const rawId = typeof entry.id === 'string' && entry.id.trim()
            ? entry.id.trim()
            : `${Date.now()}_${Math.random().toString(36).slice(2)}`;
          const id = existingIds.has(rawId)
            ? `${rawId}_${Math.random().toString(36).slice(2, 6)}`
            : rawId;
          existingIds.add(id);

          validNew.push({
            id,
            name: entry.name.trim(),
            amount: entry.amount != null ? String(entry.amount) : '',
            calories: entry.calories != null ? String(entry.calories) : '',
            carbs: entry.carbs != null ? String(entry.carbs) : '',
            serving: entry.serving != null && String(entry.serving) ? String(entry.serving) : '100',
          });
        });

        if (!validNew.length) {
          this.importStatus.textContent = 'No valid foods found in file.';
          return;
        }

        const merged = [...existing, ...validNew];
        localStorage.setItem('saved', JSON.stringify(merged));
        this.setupList();
        this.importStatus.textContent = `Imported ${validNew.length} item${validNew.length === 1 ? '' : 's'}.`;
      } catch {
        this.importStatus.textContent = 'Could not read JSON backup file.';
      }
    };
    reader.readAsText(file);
  }

  /**
   * setupList
   */
  setupList() {
    const allItems = this.getSavedItems();
    const query = this.savedSearch ? this.savedSearch.value.trim().toLowerCase() : '';
    const filtered = query
      ? allItems.filter(p => p.name.toLowerCase().includes(query))
      : allItems;

    const frag = document.createDocumentFragment();

    filtered.forEach(p => {
      const li = document.createElement('li');
      li.className = 'Sidebar__listItem';

      const nameBtn = document.createElement('button');
      nameBtn.className = 'Sidebar__listItemBtn Sidebar__listItemBtn--name';
      nameBtn.dataset.action = 'show';
      nameBtn.dataset.id = p.id;
      nameBtn.type = 'button';

      const title = document.createElement('span');
      title.className = 'Sidebar__itemTitle';
      title.textContent = p.name;

      const meta = document.createElement('span');
      meta.className = 'Sidebar__itemMeta';
      const carbsText = p.carbs || '0';
      const calsText = p.calories || '0';
      const servingText = p.serving || '100';
      meta.textContent = `${carbsText}g carbs · ${calsText} cal / ${servingText}g`;

      nameBtn.appendChild(title);
      nameBtn.appendChild(meta);

      const editBtn = document.createElement('button');
      editBtn.className = 'Sidebar__listItemBtn Sidebar__listItemBtn--edit';
      editBtn.dataset.action = 'edit';
      editBtn.dataset.id = p.id;
      editBtn.type = 'button';
      editBtn.setAttribute('aria-label', `Edit ${p.name}`);
      editBtn.textContent = '✎';

      const removeBtn = document.createElement('button');
      removeBtn.className = 'Sidebar__listItemBtn Sidebar__listItemBtn--remove';
      removeBtn.dataset.action = 'remove';
      removeBtn.dataset.id = p.id;
      removeBtn.type = 'button';
      removeBtn.setAttribute('aria-label', `Remove ${p.name}`);
      removeBtn.textContent = 'X';

      li.appendChild(nameBtn);
      li.appendChild(editBtn);
      li.appendChild(removeBtn);
      frag.appendChild(li);
    });

    this.list.textContent = '';
    this.list.appendChild(frag);

    if (!allItems.length) {
      this.savedEmpty.textContent = 'No saved foods yet.';
      this.savedEmpty.removeAttribute('hidden');
    } else if (!filtered.length) {
      this.savedEmpty.textContent = 'No matching foods.';
      this.savedEmpty.removeAttribute('hidden');
    } else {
      this.savedEmpty.setAttribute('hidden', '');
    }
  }

  /**
   * @param {Event} ev Click event
   */
  handleSavedItemClick(ev) {
    const item = ev.target.closest('button[data-action]');
    if (!item) {
      return;
    }

    const { dataset: { action, id } } = item;

    if (action === 'show') {
      this.showSavedItem(id);
    }

    if (action === 'edit') {
      this.editSavedItem(id);
    }

    if (action === 'remove') {
      this.removeSavedItem(id);
    }
  }

  /**
   * Loads a saved food's nutrition label and focuses Amount (g) for today's portion
   * @param {string} id ID of item to show
   */
  showSavedItem(id) {
    const parsed = this.getSavedItems();
    const selected = parsed.find(x => x.id === id);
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

    this.toggleButtons();
    this.syncServingPresets();
    this.closeList();
    this.amount.focus();
  }

  /**
   * Loads a saved food for editing so saving updates it in place
   * @param {string} id ID of item to edit
   */
  editSavedItem(id) {
    const parsed = this.getSavedItems();
    const selected = parsed.find(x => x.id === id);
    if (!selected) {
      return;
    }

    this.editingItemId = selected.id;
    this.amount.value = selected.amount || selected.serving || '100';
    this.calories.value = selected.calories;
    this.carbs.value = selected.carbs;
    this.serving.value = selected.serving || '100';
    this.name.value = selected.name;

    this.syncServingPresets();
    this.calculate();
    this.closeList();
    this.calories.focus();
  }

  /**
   * @param {string} id ID of item to remove
   */
  removeSavedItem(id) {
    const parsed = this.getSavedItems();
    const updated = parsed.filter(x => x.id !== id);
    if (this.editingItemId === id) {
      this.editingItemId = null;
    }

    localStorage.setItem('saved', JSON.stringify(updated));
    this.setupList();
  }
}

new CarbCalculator();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
