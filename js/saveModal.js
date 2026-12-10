export class SaveModal {
  /**
   * @param {{
   *   modal: HTMLDialogElement,
   *   form: HTMLFormElement,
   *   nameInput: HTMLInputElement,
   *   cancelBtn: HTMLButtonElement,
   *   onSave: (name: string) => void,
   *   onClose?: () => void,
   * }} options
   */
  constructor({ modal, form, nameInput, cancelBtn, onSave, onClose }) {
    this.modal = modal;
    this.form = form;
    this.nameInput = nameInput;
    this.cancelBtn = cancelBtn;
    this.onSave = onSave;
    this.onClose = onClose;

    this.handleSubmit = this.handleSubmit.bind(this);
    this.handleBackdropClick = this.handleBackdropClick.bind(this);
    this.handleClose = this.handleClose.bind(this);
    this.close = this.close.bind(this);

    this.form.addEventListener('submit', this.handleSubmit);
    this.cancelBtn.addEventListener('click', this.close);
    this.modal.addEventListener('click', this.handleBackdropClick);
    this.modal.addEventListener('close', this.handleClose);
  }

  get isOpen() {
    return Boolean(this.modal.open);
  }

  /**
   * Opens the save dialog, optionally pre-filling the name field.
   * @param {string} [initialName]
   */
  open(initialName = '') {
    if (initialName) {
      this.nameInput.value = initialName;
    }
    if (!this.modal.open) {
      this.modal.showModal();
    }
    requestAnimationFrame(() => this.nameInput.focus());
  }

  close() {
    if (this.modal.open) {
      this.modal.close();
    }
  }

  /**
   * @param {SubmitEvent} ev
   */
  handleSubmit(ev) {
    ev.preventDefault();

    const trimmedName = this.nameInput.value.trim();
    if (!trimmedName) {
      this.nameInput.focus();
      return;
    }

    this.onSave(trimmedName);
  }

  /**
   * Closes the dialog when clicking on its backdrop.
   * @param {MouseEvent} ev
   */
  handleBackdropClick(ev) {
    if (ev.target === this.modal) {
      this.close();
    }
  }

  handleClose() {
    this.nameInput.value = '';
    if (this.onClose) {
      this.onClose();
    }
  }
}
