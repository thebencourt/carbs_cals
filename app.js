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

    // Bind
    this.init = this.init.bind(this);
    this.setupList = this.setupList.bind(this);
    this.toggleList = this.toggleList.bind(this);
    this.closeList = this.closeList.bind(this);
    this.handleOutsideClick = this.handleOutsideClick.bind(this);
    this.handleKeydown = this.handleKeydown.bind(this);
    this.handleSavedItemClick = this.handleSavedItemClick.bind(this);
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
    if (this.getSavedItems().length > 0) {
      this.listBtn.removeAttribute('hidden');
      this.setupList();
    }

    // Add event listeners
    this.listBtn.addEventListener('click', this.toggleList);
    this.closeSidebarBtn.addEventListener('click', this.closeList);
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
    const id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now()}_${Math.random().toString(36).slice(2)}`;

    const data = {
      id,
      name: trimmedName,
      amount: this.amount.value,
      calories: this.calories.value,
      carbs: this.carbs.value,
      serving: this.serving.value,
    };

    const updated = [
      ...parsed,
      data,
    ];

    localStorage.setItem('saved', JSON.stringify(updated));

    this.closeModal();
    this.reset();

    this.listBtn.removeAttribute('hidden');
    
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
   * setupList
   */
  setupList() {
    const parsed = this.getSavedItems();
    const frag = document.createDocumentFragment();

    parsed.forEach(p => {
      const li = document.createElement('li');
      li.className = 'Sidebar__listItem';

      const nameBtn = document.createElement('button');
      nameBtn.className = 'Sidebar__listItemBtn Sidebar__listItemBtn--name';
      nameBtn.dataset.action = 'show';
      nameBtn.dataset.id = p.id;
      nameBtn.type = 'button';
      nameBtn.textContent = p.name;

      const removeBtn = document.createElement('button');
      removeBtn.className = 'Sidebar__listItemBtn Sidebar__listItemBtn--remove';
      removeBtn.dataset.action = 'remove';
      removeBtn.dataset.id = p.id;
      removeBtn.type = 'button';
      removeBtn.setAttribute('aria-label', `Remove ${p.name}`);
      removeBtn.textContent = 'X';

      li.appendChild(nameBtn);
      li.appendChild(removeBtn);
      frag.appendChild(li);
    });

    this.list.textContent = '';
    this.list.appendChild(frag);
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

    if (action === 'remove') {
      this.removeSavedItem(id);
    }
  }

  /**
   * @param {string} id ID of item to show
   */
  showSavedItem(id) {
    const parsed = this.getSavedItems();
    const selected = parsed.find(x => x.id === id);
    if (!selected) {
      return;
    }

    this.amount.value = selected.amount;
    this.calories.value = selected.calories;
    this.carbs.value = selected.carbs;
    this.serving.value = selected.serving;
    this.syncServingPresets();

    this.calculate();
    this.closeList();
  }

  /**
   * @param {string} id ID of item to remove
   */
  removeSavedItem(id) {
    const parsed = this.getSavedItems();
    const updated = parsed.filter(x => x.id !== id);

    localStorage.setItem('saved', JSON.stringify(updated));
    this.setupList();

    if (!updated.length) {
      this.listBtn.setAttribute('hidden', '');
      this.closeList();
    }
  }
}

new CarbCalculator();

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
