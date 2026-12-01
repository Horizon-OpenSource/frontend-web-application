export const PLANS = [
  { id: 'basic', price: 'S/ 199' },
  { id: 'pro', price: 'S/ 499' },
  { id: 'enterprise', price: 'S/ 1,200+' }
] as const;
export type PlanId = typeof PLANS[number]['id'];
export function normalizePlan(value: string | null | undefined): PlanId {
  return PLANS.some(plan => plan.id === value) ? value as PlanId : 'basic';
}
export function planPrice(value: string | null | undefined): string {
  return PLANS.find(plan => plan.id === normalizePlan(value))!.price;
}
