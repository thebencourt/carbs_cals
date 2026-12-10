export class SaveModal {
  #modal;
  #form;
  #nameInput;
  #onSave;
  #onClose;
  #ac = new AbortController();

  /**
   * @param {{
   *   modal: HTMLDialogElement,
   *   form: HTMLFormElement,
   *   nameInput: HTMLInputElement,
   *   onSave: (name: string) => void,
   *   onClose?: () => void,
   * }} options
   */
  constructor({ modal, form, nameInput, onSave, onClose }) {
    this.#modal = modal;
    this.#form = form;
    this.#nameInput = nameInput;
    this.#onSave = onSave;
    this.#onClose = onClose;

    const { signal } = this.#ac;
    this.#form.addEventListener('submit', this.#handleSubmit, { signal });
    this.#modal.addEventListener('close', this.#handleClose, { signal });

    // Progressive fallback when native `closedby="any"` is not yet supported
    if (!('closedBy' in HTMLDialogElement.prototype)) {
      this.#modal.addEventListener('click', this.#handleBackdropClick, { signal });
    }
  }

  get isOpen() {
    return Boolean(this.#modal.open);
  }

  /**
   * Opens the save dialog, optionally pre-filling the name field.
   * @param {string} [initialName]
   */
  open(initialName = '') {
    if (initialName) {
      this.#nameInput.value = initialName;
    }
    if (!this.#modal.open) {
      this.#modal.showModal();
    }
  }

  close = () => {
    if (this.#modal.open) {
      this.#modal.close();
    }
  };

  destroy() {
    this.#ac.abort();
  }

  /**
   * @param {SubmitEvent} ev
   */
  #handleSubmit = ev => {
    ev.preventDefault();

    const trimmedName = this.#nameInput.value.trim();
    if (!trimmedName) {
      this.#nameInput.focus();
      return;
    }

    this.#onSave(trimmedName);
  };

  /**
   * Closes the dialog when clicking on its backdrop.
   * @param {MouseEvent} ev
   */
  #handleBackdropClick = ev => {
    if (ev.target === this.#modal) {
      this.close();
    }
  };

  #handleClose = () => {
    this.#nameInput.value = '';
    this.#onClose?.();
  };
}
