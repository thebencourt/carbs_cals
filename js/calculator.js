export const SERVING_PRESETS = ['100', '50', '30'];

const totalFormatter = new Intl.NumberFormat('en-GB', {
  maximumFractionDigits: 2,
  useGrouping: false,
});

/**
 * Formats a numeric total to at most 2 decimal places, omitting trailing zeros.
 * @param {number} value
 * @returns {string}
 */
export function formatTotal(value) {
  return totalFormatter.format(value === 0 ? 0 : value);
}

/**
 * Parses a raw string or numeric (`valueAsNumber`) form value.
 * @param {string|number|null|undefined} raw
 * @returns {{ present: boolean, value: number }}
 */
function parseNumericInput(raw) {
  if (typeof raw === 'number') {
    return Number.isNaN(raw)
      ? { present: false, value: 0 }
      : { present: true, value: raw };
  }

  if (raw == null || String(raw).trim() === '') {
    return { present: false, value: 0 };
  }

  return { present: true, value: parseFloat(raw) };
}

/**
 * Validates raw form inputs and calculates total calories and carbs for the portion.
 * @param {{ amount: string|number, calories: string|number, carbs: string|number, serving: string|number }} input
 * @returns {{ valid: boolean, calories: string, carbs: string }}
 */
export function calculateNutrition({ amount, calories, carbs, serving }) {
  const parsedAmount = parseNumericInput(amount);
  const parsedCalories = parseNumericInput(calories);
  const parsedCarbs = parseNumericInput(carbs);
  const parsedServing = parseNumericInput(serving);

  if (!parsedAmount.present || (!parsedCalories.present && !parsedCarbs.present) || !parsedServing.present) {
    return { valid: false, calories: '0', carbs: '0' };
  }

  const amountVal = parsedAmount.value;
  const caloriesVal = parsedCalories.value;
  const carbsVal = parsedCarbs.value;
  const servingVal = parsedServing.value;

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
    return { valid: false, calories: '0', carbs: '0' };
  }

  const totalCals = (caloriesVal / servingVal) * amountVal;
  const totalCarbs = (carbsVal / servingVal) * amountVal;

  return {
    valid: true,
    calories: formatTotal(totalCals),
    carbs: formatTotal(totalCarbs),
  };
}

/**
 * Calculates the portion weight (g) needed to reach a carb or calorie target.
 * @param {{
 *   target: string|number,
 *   targetType: 'carbs'|'calories',
 *   calories: string|number,
 *   carbs: string|number,
 *   serving: string|number,
 * }} input
 * @returns {{ valid: boolean, portion: string, calories: string, carbs: string }}
 */
export function calculateReverseNutrition({ target, targetType, calories, carbs, serving }) {
  const parsedTarget = parseNumericInput(target);
  const parsedCalories = parseNumericInput(calories);
  const parsedCarbs = parseNumericInput(carbs);
  const parsedServing = parseNumericInput(serving);

  if (!parsedTarget.present || (!parsedCalories.present && !parsedCarbs.present) || !parsedServing.present) {
    return { valid: false, portion: '0', calories: '0', carbs: '0' };
  }

  const targetVal = parsedTarget.value;
  const caloriesVal = parsedCalories.value;
  const carbsVal = parsedCarbs.value;
  const servingVal = parsedServing.value;

  if (
    !Number.isFinite(targetVal) ||
    !Number.isFinite(caloriesVal) ||
    !Number.isFinite(carbsVal) ||
    !Number.isFinite(servingVal) ||
    targetVal < 0 ||
    caloriesVal < 0 ||
    carbsVal < 0 ||
    servingVal <= 0
  ) {
    return { valid: false, portion: '0', calories: '0', carbs: '0' };
  }

  let portionGrams;
  let totalCals;
  let totalCarbs;

  if (targetType === 'carbs') {
    if (carbsVal <= 0) {
      return { valid: false, portion: '0', calories: '0', carbs: '0' };
    }
    portionGrams = (targetVal / carbsVal) * servingVal;
    totalCarbs = targetVal;
    totalCals = (caloriesVal / servingVal) * portionGrams;
  } else {
    if (caloriesVal <= 0) {
      return { valid: false, portion: '0', calories: '0', carbs: '0' };
    }
    portionGrams = (targetVal / caloriesVal) * servingVal;
    totalCals = targetVal;
    totalCarbs = (carbsVal / servingVal) * portionGrams;
  }

  return {
    valid: true,
    portion: formatTotal(portionGrams),
    calories: formatTotal(totalCals),
    carbs: formatTotal(totalCarbs),
  };
}

/**
 * Returns the active serving preset value, or '' when the serving size is custom.
 * @param {string} servingValue
 * @param {string[]} [presets]
 * @returns {string}
 */
export function getActiveServingPreset(servingValue, presets = SERVING_PRESETS) {
  const current = String(servingValue ?? '').trim();
  return presets.includes(current) ? current : '';
}
