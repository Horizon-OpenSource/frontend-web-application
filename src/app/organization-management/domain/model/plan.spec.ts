import { describe, expect, it } from 'vitest';
import { normalizePlan, planPrice } from './plan';

describe('Academic plans', () => {
  it('keeps supported plan IDs and defaults invalid or missing values to basic', () => {
    expect(normalizePlan('pro')).toBe('pro');
    expect(normalizePlan('enterprise')).toBe('enterprise');
    expect(normalizePlan(null)).toBe('basic');
    expect(normalizePlan('invalid')).toBe('basic');
  });
  it('uses the same displayed prices as the landing page', () => {
    expect(planPrice('basic')).toBe('S/ 199');
    expect(planPrice('pro')).toBe('S/ 499');
    expect(planPrice('enterprise')).toBe('S/ 1,200+');
  });
});
