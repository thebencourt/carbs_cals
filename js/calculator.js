export const SERVING_PRESETS = ['100', '50', '30'];

/**
 * Formats a numeric total to at most 2 decimal places, omitting ".00".
 * @param {number} value
 * @returns {string}
 */
export function formatTotal(value) {
  const fixed = value.toFixed(2);
  return fixed.endsWith('.00') ? fixed.slice(0, -3) : fixed;
}

/**
 * Validates raw form inputs and calculates total calories and carbs for the portion.
 * @param {{ amount: string|number, calories: string|number, carbs: string|number, serving: string|number }} input
 * @returns {{ valid: boolean, calories: string, carbs: string }}
 */
export function calculateNutrition({ amount, calories, carbs, serving }) {
  const hasAmount = amount !== '' && amount != null;
  const hasCalories = calories !== '' && calories != null;
  const hasCarbs = carbs !== '' && carbs != null;
  const hasServing = serving !== '' && serving != null;

  if (!hasAmount || (!hasCalories && !hasCarbs) || !hasServing) {
    return { valid: false, calories: '0', carbs: '0' };
  }

  const amountVal = parseFloat(amount);
  const caloriesVal = hasCalories ? parseFloat(calories) : 0;
  const carbsVal = hasCarbs ? parseFloat(carbs) : 0;
  const servingVal = parseFloat(serving);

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
 * Returns the active serving preset value, or '' when the serving size is custom.
 * @param {string} servingValue
 * @param {string[]} [presets]
 * @returns {string}
 */
export function getActiveServingPreset(servingValue, presets = SERVING_PRESETS) {
  const current = String(servingValue ?? '').trim();
  return presets.includes(current) ? current : '';
}
