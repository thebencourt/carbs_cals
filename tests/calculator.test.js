import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  calculateNutrition,
  calculateReverseNutrition,
  formatTotal,
  getActiveServingPreset,
} from '../js/calculator.js';

describe('formatTotal', () => {
  it('strips .00 from whole numbers', () => {
    assert.equal(formatTotal(100), '100');
    assert.equal(formatTotal(0), '0');
  });

  it('rounds to at most two decimal places without trailing zeros', () => {
    assert.equal(formatTotal(12.345), '12.35');
    assert.equal(formatTotal(12.3), '12.3');
    assert.equal(formatTotal(-0), '0');
  });
});

describe('calculateNutrition', () => {
  it('calculates calories and carbs proportionally to serving size', () => {
    assert.deepEqual(
      calculateNutrition({ amount: '150', calories: '200', carbs: '40', serving: '100' }),
      { valid: true, calories: '300', carbs: '60' }
    );
  });

  it('allows entering only calories or only carbs', () => {
    assert.deepEqual(
      calculateNutrition({ amount: '50', calories: '100', carbs: '', serving: '100' }),
      { valid: true, calories: '50', carbs: '0' }
    );
    assert.deepEqual(
      calculateNutrition({ amount: '50', calories: '', carbs: '25', serving: '100' }),
      { valid: true, calories: '0', carbs: '12.5' }
    );
  });

  it('accepts numeric valueAsNumber inputs including NaN for empty fields', () => {
    assert.deepEqual(
      calculateNutrition({ amount: 50, calories: Number.NaN, carbs: 25, serving: 100 }),
      { valid: true, calories: '0', carbs: '12.5' }
    );
    assert.deepEqual(
      calculateNutrition({ amount: Number.NaN, calories: 100, carbs: 20, serving: 100 }),
      { valid: false, calories: '0', carbs: '0' }
    );
  });

  it('returns invalid when required inputs are missing', () => {
    assert.deepEqual(
      calculateNutrition({ amount: '', calories: '100', carbs: '20', serving: '100' }),
      { valid: false, calories: '0', carbs: '0' }
    );
    assert.deepEqual(
      calculateNutrition({ amount: '100', calories: '', carbs: '', serving: '100' }),
      { valid: false, calories: '0', carbs: '0' }
    );
    assert.deepEqual(
      calculateNutrition({ amount: '100', calories: '100', carbs: '20', serving: '' }),
      { valid: false, calories: '0', carbs: '0' }
    );
  });

  it('rejects zero/negative serving sizes and negative values', () => {
    assert.equal(
      calculateNutrition({ amount: '100', calories: '100', carbs: '20', serving: '0' }).valid,
      false
    );
    assert.equal(
      calculateNutrition({ amount: '-10', calories: '100', carbs: '20', serving: '100' }).valid,
      false
    );
    assert.equal(
      calculateNutrition({ amount: '100', calories: '-5', carbs: '20', serving: '100' }).valid,
      false
    );
  });
});

describe('calculateReverseNutrition', () => {
  it('calculates portion grams and calories for a target carb count', () => {
    const result = calculateReverseNutrition({
      target: '15',
      targetType: 'carbs',
      calories: '400',
      carbs: '60',
      serving: '100',
    });
    assert.deepEqual(result, { valid: true, portion: '25', calories: '100', carbs: '15' });
  });

  it('calculates portion grams and carbs for a target calorie count', () => {
    const result = calculateReverseNutrition({
      target: 200,
      targetType: 'calories',
      calories: 400,
      carbs: 60,
      serving: 100,
    });
    assert.deepEqual(result, { valid: true, portion: '50', calories: '200', carbs: '30' });
  });

  it('returns invalid when target nutrient is zero or inputs are missing/negative', () => {
    assert.equal(
      calculateReverseNutrition({ target: '15', targetType: 'carbs', calories: '200', carbs: '0', serving: '100' }).valid,
      false
    );
    assert.equal(
      calculateReverseNutrition({ target: '200', targetType: 'calories', calories: '0', carbs: '20', serving: '100' }).valid,
      false
    );
    assert.equal(
      calculateReverseNutrition({ target: '', targetType: 'carbs', calories: '200', carbs: '20', serving: '100' }).valid,
      false
    );
    assert.equal(
      calculateReverseNutrition({ target: '-5', targetType: 'carbs', calories: '200', carbs: '20', serving: '100' }).valid,
      false
    );
  });
});

describe('getActiveServingPreset', () => {
  it('returns the matching preset or empty string for custom values', () => {
    assert.equal(getActiveServingPreset('100'), '100');
    assert.equal(getActiveServingPreset(' 50 '), '50');
    assert.equal(getActiveServingPreset('30'), '30');
    assert.equal(getActiveServingPreset('75'), '');
    assert.equal(getActiveServingPreset(''), '');
  });
});
