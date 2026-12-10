import { filterItems, parseImportedItems } from './savedItems.js';

export class Sidebar {
  /**
   * @param {{
   *   sidebar: HTMLElement,
   *   list: HTMLUListElement,
   *   toggleBtn: HTMLButtonElement,
   *   closeBtn: HTMLButtonElement,
   *   searchInput: HTMLInputElement,
   *   emptyMessage: HTMLElement,
   *   exportBtn: HTMLButtonElement,
   *   importBtn: HTMLButtonElement,
   *   importFileInput: HTMLInputElement,
   *   importStatus: HTMLElement,
   *   getItems: () => Array<object>,
   *   onShow: (id: string) => void,
   *   onEdit: (id: string) => void,
   *   onRemove: (id: string) => void,
   *   onImport: (mergedItems: Array<object>) => void,
   *   isModalOpen?: () => boolean,
   * }} options
   */
  constructor({
    sidebar,
    list,
    toggleBtn,
    closeBtn,
    searchInput,
    emptyMessage,
    exportBtn,
    importBtn,
    importFileInput,
    importStatus,
    getItems,
    onShow,
    onEdit,
    onRemove,
    onImport,
    isModalOpen = () => false,
  }) {
    this.sidebar = sidebar;
    this.list = list;
    this.toggleBtn = toggleBtn;
    this.closeBtn = closeBtn;
    this.searchInput = searchInput;
    this.emptyMessage = emptyMessage;
    this.exportBtn = exportBtn;
    this.importBtn = importBtn;
    this.importFileInput = importFileInput;
    this.importStatus = importStatus;

    this.getItems = getItems;
    this.onShow = onShow;
    this.onEdit = onEdit;
    this.onRemove = onRemove;
    this.onImport = onImport;
    this.isModalOpen = isModalOpen;

    this.toggle = this.toggle.bind(this);
    this.close = this.close.bind(this);
    this.render = this.render.bind(this);
    this.handleOutsideClick = this.handleOutsideClick.bind(this);
    this.handleKeydown = this.handleKeydown.bind(this);
    this.handleListClick = this.handleListClick.bind(this);
    this.exportItems = this.exportItems.bind(this);
    this.handleImportFile = this.handleImportFile.bind(this);

    this.toggleBtn.addEventListener('click', this.toggle);
    this.closeBtn.addEventListener('click', this.close);
    this.searchInput.addEventListener('input', this.render);
    this.list.addEventListener('click', this.handleListClick);
    this.exportBtn.addEventListener('click', this.exportItems);
    this.importBtn.addEventListener('click', () => this.importFileInput.click());
    this.importFileInput.addEventListener('change', this.handleImportFile);
    document.addEventListener('click', this.handleOutsideClick);
    document.addEventListener('keydown', this.handleKeydown);
  }

  get isOpen() {
    return this.sidebar.classList.contains('Sidebar--active');
  }

  toggle() {
    const isActive = this.sidebar.classList.toggle('Sidebar--active');
    this.toggleBtn.setAttribute('aria-expanded', String(isActive));
  }

  close() {
    this.sidebar.classList.remove('Sidebar--active');
    this.toggleBtn.setAttribute('aria-expanded', 'false');
  }

  /**
   * @param {MouseEvent} ev
   */
  handleOutsideClick(ev) {
    if (
      this.isOpen &&
      !this.sidebar.contains(ev.target) &&
      !this.toggleBtn.contains(ev.target)
    ) {
      this.close();
    }
  }

  /**
   * @param {KeyboardEvent} ev
   */
  handleKeydown(ev) {
    if (ev.key === 'Escape' && !this.isModalOpen() && this.isOpen) {
      this.close();
    }
  }

  /**
   * @param {MouseEvent} ev
   */
  handleListClick(ev) {
    const btn = ev.target.closest('button[data-action]');
    if (!btn) {
      return;
    }

    const { action, id } = btn.dataset;
    if (action === 'show') {
      this.onShow(id);
    } else if (action === 'edit') {
      this.onEdit(id);
    } else if (action === 'remove') {
      this.onRemove(id);
    }
  }

  exportItems() {
    const items = this.getItems();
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
        const { merged, imported } = parseImportedItems(reader.result, this.getItems());
        if (!imported.length) {
          this.importStatus.textContent = 'No valid foods found in file.';
          return;
        }

        this.onImport(merged);
        this.importStatus.textContent = `Imported ${imported.length} item${imported.length === 1 ? '' : 's'}.`;
      } catch {
        this.importStatus.textContent = 'Could not read JSON backup file.';
      }
    };
    reader.readAsText(file);
  }

  render() {
    const allItems = this.getItems();
    const query = this.searchInput ? this.searchInput.value : '';
    const filtered = filterItems(allItems, query);

    const frag = document.createDocumentFragment();

    filtered.forEach(item => {
      const li = document.createElement('li');
      li.className = 'Sidebar__listItem';

      const nameBtn = document.createElement('button');
      nameBtn.className = 'Sidebar__listItemBtn Sidebar__listItemBtn--name';
      nameBtn.dataset.action = 'show';
      nameBtn.dataset.id = item.id;
      nameBtn.type = 'button';

      const title = document.createElement('span');
      title.className = 'Sidebar__itemTitle';
      title.textContent = item.name;

      const meta = document.createElement('span');
      meta.className = 'Sidebar__itemMeta';
      const carbsText = item.carbs || '0';
      const calsText = item.calories || '0';
      const servingText = item.serving || '100';
      meta.textContent = `${carbsText}g carbs · ${calsText} cal / ${servingText}g`;

      nameBtn.appendChild(title);
      nameBtn.appendChild(meta);

      const editBtn = document.createElement('button');
      editBtn.className = 'Sidebar__listItemBtn Sidebar__listItemBtn--edit';
      editBtn.dataset.action = 'edit';
      editBtn.dataset.id = item.id;
      editBtn.type = 'button';
      editBtn.setAttribute('aria-label', `Edit ${item.name}`);
      editBtn.textContent = '✎';

      const removeBtn = document.createElement('button');
      removeBtn.className = 'Sidebar__listItemBtn Sidebar__listItemBtn--remove';
      removeBtn.dataset.action = 'remove';
      removeBtn.dataset.id = item.id;
      removeBtn.type = 'button';
      removeBtn.setAttribute('aria-label', `Remove ${item.name}`);
      removeBtn.textContent = 'X';

      li.appendChild(nameBtn);
      li.appendChild(editBtn);
      li.appendChild(removeBtn);
      frag.appendChild(li);
    });

    this.list.textContent = '';
    this.list.appendChild(frag);

    if (!allItems.length) {
      this.emptyMessage.textContent = 'No saved foods yet.';
      this.emptyMessage.removeAttribute('hidden');
    } else if (!filtered.length) {
      this.emptyMessage.textContent = 'No matching foods.';
      this.emptyMessage.removeAttribute('hidden');
    } else {
      this.emptyMessage.setAttribute('hidden', '');
    }
  }
}
