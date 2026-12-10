import { filterItems, parseImportedItems } from './savedItems.js';

export class Sidebar {
  #sidebar;
  #list;
  #itemTemplate;
  #searchInput;
  #emptyMessage;
  #exportBtn;
  #importBtn;
  #importFileInput;
  #importStatus;
  #getItems;
  #onShow;
  #onEdit;
  #onRemove;
  #onImport;
  #ac = new AbortController();

  /**
   * @param {{
   *   sidebar: HTMLElement,
   *   list: HTMLUListElement,
   *   itemTemplate: HTMLTemplateElement,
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
   * }} options
   */
  constructor({
    sidebar,
    list,
    itemTemplate,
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
  }) {
    this.#sidebar = sidebar;
    this.#list = list;
    this.#itemTemplate = itemTemplate;
    this.#searchInput = searchInput;
    this.#emptyMessage = emptyMessage;
    this.#exportBtn = exportBtn;
    this.#importBtn = importBtn;
    this.#importFileInput = importFileInput;
    this.#importStatus = importStatus;

    this.#getItems = getItems;
    this.#onShow = onShow;
    this.#onEdit = onEdit;
    this.#onRemove = onRemove;
    this.#onImport = onImport;

    const { signal } = this.#ac;
    this.#searchInput.addEventListener('input', this.#handleSearchInput, { signal });
    this.#list.addEventListener('click', this.#handleListClick, { signal });
    this.#exportBtn.addEventListener('click', this.#exportItems, { signal });
    this.#importBtn.addEventListener('click', () => this.#importFileInput.click(), { signal });
    this.#importFileInput.addEventListener('change', this.#handleImportFile, { signal });
  }

  get isOpen() {
    return this.#sidebar.matches(':popover-open');
  }

  close = () => {
    if (this.isOpen) {
      this.#sidebar.hidePopover();
    }
  };

  destroy() {
    this.#ac.abort();
  }

  #handleSearchInput = () => {
    this.render({ animate: true });
  };

  /**
   * @param {MouseEvent} ev
   */
  #handleListClick = ev => {
    const btn = ev.target.closest('button[data-action]');
    if (!btn) {
      return;
    }

    const { action, id } = btn.dataset;
    if (action === 'show') {
      this.#onShow(id);
    } else if (action === 'edit') {
      this.#onEdit(id);
    } else if (action === 'remove') {
      this.#onRemove(id);
    }
  };

  #exportItems = async () => {
    const items = this.#getItems();
    if (!items.length) {
      this.#importStatus.textContent = 'No saved foods to export.';
      return;
    }

    const json = JSON.stringify(items, null, 2);
    const filename = 'carbs-cals-saved-foods.json';
    const file = new File([json], filename, { type: 'application/json' });

    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: 'Carbs & Cals saved foods' });
        this.#importStatus.textContent = `Exported ${items.length} item${items.length === 1 ? '' : 's'}.`;
        return;
      } catch (err) {
        if (err?.name === 'AbortError') {
          return;
        }
      }
    }

    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    this.#importStatus.textContent = `Exported ${items.length} item${items.length === 1 ? '' : 's'}.`;
  };

  /**
   * @param {Event} ev
   */
  #handleImportFile = async ev => {
    const file = ev.target.files?.[0];
    this.#importFileInput.value = '';
    if (!file) {
      return;
    }

    try {
      const text = await file.text();
      const { merged, imported } = parseImportedItems(text, this.#getItems());
      if (!imported.length) {
        this.#importStatus.textContent = 'No valid foods found in file.';
        return;
      }

      this.#onImport(merged);
      this.#importStatus.textContent = `Imported ${imported.length} item${imported.length === 1 ? '' : 's'}.`;
    } catch {
      this.#importStatus.textContent = 'Could not read JSON backup file.';
    }
  };

  /**
   * Renders the filtered saved items list, optionally using a View Transition.
   * @param {{ animate?: boolean }} [options]
   */
  render = ({ animate = false } = {}) => {
    const updateDom = () => {
      const allItems = this.#getItems();
      const query = this.#searchInput ? this.#searchInput.value : '';
      const filtered = filterItems(allItems, query);

      const frag = document.createDocumentFragment();

      filtered.forEach(item => {
        const node = this.#itemTemplate.content.cloneNode(true);
        const nameBtn = node.querySelector('[data-action="show"]');
        const title = node.querySelector('.Sidebar__itemTitle');
        const meta = node.querySelector('.Sidebar__itemMeta');
        const editBtn = node.querySelector('[data-action="edit"]');
        const removeBtn = node.querySelector('[data-action="remove"]');

        nameBtn.dataset.id = item.id;
        title.textContent = item.name;

        const carbsText = item.carbs || '0';
        const calsText = item.calories || '0';
        const servingText = item.serving || '100';
        meta.textContent = `${carbsText}g carbs · ${calsText} cal / ${servingText}g`;

        editBtn.dataset.id = item.id;
        editBtn.setAttribute('aria-label', `Edit ${item.name}`);

        removeBtn.dataset.id = item.id;
        removeBtn.setAttribute('aria-label', `Remove ${item.name}`);

        frag.appendChild(node);
      });

      this.#list.replaceChildren(frag);

      if (!allItems.length) {
        this.#emptyMessage.textContent = 'No saved foods yet.';
        this.#emptyMessage.hidden = false;
      } else if (!filtered.length) {
        this.#emptyMessage.textContent = 'No matching foods.';
        this.#emptyMessage.hidden = false;
      } else {
        this.#emptyMessage.hidden = true;
      }
    };

    if (animate && this.isOpen && typeof document.startViewTransition === 'function') {
      document.startViewTransition(updateDom);
    } else {
      updateDom();
    }
  };
}
