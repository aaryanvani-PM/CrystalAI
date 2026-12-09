/** Keep the browser deadline outside the full planning/rendering/repair window. */
export const GENERATION_BUDGET = {
  total: 120_000,
  planning: 20_000,
  singleModel: 90_000,
  multipleModels: 40_000,
  repair: 45_000,
  client: 130_000,
} as const;
export function requestTimeout(url: string) {
  return url.split('?')[0] === '/api/infographic/generate' ? GENERATION_BUDGET.client : 60_000;
}
