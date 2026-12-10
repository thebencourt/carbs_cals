export const ICR_STORAGE_KEY = 'icrSettings';
export const VALID_ROUNDINGS = [0.1, 0.5, 1];
export const DEFAULT_ICR_SETTINGS = Object.freeze({
  enabled: false,
  ratio: 10,
  rounding: 0.5,
});

/**
 * Loads insulin-to-carb ratio settings from localStorage with safe defaults.
 * @param {Storage} [storage]
 * @returns {{ enabled: boolean, ratio: number, rounding: number }}
 */
export function loadIcrSettings(storage = globalThis.localStorage) {
  const raw = storage?.getItem(ICR_STORAGE_KEY);
  if (!raw) {
    return { ...DEFAULT_ICR_SETTINGS };
  }

  try {
    const parsed = JSON.parse(raw);
    return {
      enabled: Boolean(parsed?.enabled),
      ratio: Number.isFinite(parsed?.ratio) && parsed.ratio > 0 ? parsed.ratio : DEFAULT_ICR_SETTINGS.ratio,
      rounding: VALID_ROUNDINGS.includes(parsed?.rounding) ? parsed.rounding : DEFAULT_ICR_SETTINGS.rounding,
    };
  } catch {
    return { ...DEFAULT_ICR_SETTINGS };
  }
}

/**
 * Saves insulin-to-carb ratio settings to localStorage.
 * @param {{ enabled: boolean, ratio: number, rounding: number }} settings
 * @param {Storage} [storage]
 */
export function saveIcrSettings(settings, storage = globalThis.localStorage) {
  storage?.setItem(ICR_STORAGE_KEY, JSON.stringify(settings));
}

/**
 * Calculates rounded insulin bolus units for a given carb total.
 * @param {number} totalCarbs
 * @param {{ enabled: boolean, ratio: number, rounding: number }} settings
 * @returns {{ visible: boolean, units: string }}
 */
export function calculateBolusUnits(totalCarbs, settings) {
  if (!settings?.enabled || !Number.isFinite(settings.ratio) || settings.ratio <= 0) {
    return { visible: false, units: '0' };
  }

  const carbs = Number.isFinite(totalCarbs) && totalCarbs > 0 ? totalCarbs : 0;
  const rounding = VALID_ROUNDINGS.includes(settings.rounding) ? settings.rounding : DEFAULT_ICR_SETTINGS.rounding;
  const rawUnits = carbs / settings.ratio;
  const rounded = Math.round(rawUnits / rounding) * rounding;
  const normalized = rounded === 0 ? 0 : Number(rounded.toFixed(1));

  return {
    visible: true,
    units: String(normalized),
  };
}

export class SettingsModal {
  #modal;
  #form;
  #enabledInput;
  #ratioInput;
  #roundingSelect;
  #onSave;
  #ac = new AbortController();

  /**
   * @param {{
   *   modal: HTMLDialogElement,
   *   form: HTMLFormElement,
   *   enabledInput: HTMLInputElement,
   *   ratioInput: HTMLInputElement,
   *   roundingSelect: HTMLSelectElement,
   *   onSave: (settings: { enabled: boolean, ratio: number, rounding: number }) => void,
   * }} options
   */
  constructor({ modal, form, enabledInput, ratioInput, roundingSelect, onSave }) {
    this.#modal = modal;
    this.#form = form;
    this.#enabledInput = enabledInput;
    this.#ratioInput = ratioInput;
    this.#roundingSelect = roundingSelect;
    this.#onSave = onSave;

    const { signal } = this.#ac;
    this.#form.addEventListener('submit', this.#handleSubmit, { signal });

    if (!('closedBy' in HTMLDialogElement.prototype)) {
      this.#modal.addEventListener('click', this.#handleBackdropClick, { signal });
    }
  }

  /**
   * @param {{ enabled: boolean, ratio: number, rounding: number }} settings
   */
  open(settings) {
    this.#enabledInput.checked = settings.enabled;
    this.#ratioInput.value = String(settings.ratio);
    this.#roundingSelect.value = String(settings.rounding);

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

    const enabled = this.#enabledInput.checked;
    const ratio = this.#ratioInput.valueAsNumber;
    const rounding = parseFloat(this.#roundingSelect.value);

    if (enabled && (!Number.isFinite(ratio) || ratio <= 0)) {
      this.#ratioInput.focus();
      return;
    }

    this.#onSave({
      enabled,
      ratio: Number.isFinite(ratio) && ratio > 0 ? ratio : DEFAULT_ICR_SETTINGS.ratio,
      rounding: VALID_ROUNDINGS.includes(rounding) ? rounding : DEFAULT_ICR_SETTINGS.rounding,
    });
    this.close();
  };

  /**
   * @param {MouseEvent} ev
   */
  #handleBackdropClick = ev => {
    if (ev.target === this.#modal) {
      this.close();
    }
  };
}
