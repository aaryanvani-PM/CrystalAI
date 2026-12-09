import type { Generate, TokenUsage } from './aiProvider';

// Standard text-token prices checked 2026-12-09. Estimates, not a billing ledger.
export const TOKEN_PRICES: Record<string, { input: number; cached: number; output: number; source: string }> = {
  'gpt-6-luna': { input: 0.10, cached: 0.01, output: 0.50, source: 'https://developers.openai.com/api/docs/models/gpt-6-luna' },
  'gpt-6.1-terra': { input: 1, cached: 0.05, output: 5, source: 'https://developers.openai.com/api/docs/models/gpt-6.1-terra' },
  'gpt-6.2-sol': { input: 2, cached: 0.10, output: 10, source: 'https://developers.openai.com/api/docs/models/gpt-6.2-sol' },
};
export type GenerationPhase = 'planning' | 'drawing' | 'repair' | 'review';
export interface GenerationCall {
  phase: GenerationPhase; model: string; elapsedMs: number; ok: boolean;
  usage?: TokenUsage; estimatedUsd?: number; error?: string;
}
export function estimateTokenCost(model: string, usage?: TokenUsage): number | undefined {
  const price = TOKEN_PRICES[model];
  if (!price || !usage || usage.serviceTier && !['default', 'standard'].includes(usage.serviceTier)) return undefined;
  return ((usage.inputTokens - usage.cachedInputTokens) * price.input + usage.cachedInputTokens * price.cached + usage.outputTokens * price.output) / 1e6;
}
export function generationMetrics() {
  const started = performance.now(), calls: GenerationCall[] = [];
  let phase: GenerationPhase = 'planning', firstValidatedVisualMs: number | undefined;
  return {
    visualReady() { firstValidatedVisualMs ??= Math.round(performance.now() - started); },
    phase(next: GenerationPhase) { phase = next; },
    wrap(generate: Generate): Generate {
      return async (...args) => {
        const start = performance.now(), callPhase = phase;
        try {
          const result = await generate(...args);
          calls.push({ phase: callPhase, model: args[0], elapsedMs: Math.round(performance.now() - start), ok: true, usage: result.usage, estimatedUsd: estimateTokenCost(args[0], result.usage) });
          return result;
        } catch (error: any) {
          const usage = error?.usage as TokenUsage | undefined;
          calls.push({ phase: callPhase, model: args[0], elapsedMs: Math.round(performance.now() - start), ok: false, usage, estimatedUsd: estimateTokenCost(args[0], usage), error: Number.isInteger(error?.status) ? `HTTP_${error.status}` : error?.name === 'TimeoutError' || error?.name === 'AbortError' ? 'TIMEOUT' : 'GENERATION_ERROR' });
          throw error;
        }
      };
    },
    snapshot() {
      const known = calls.filter(c => c.estimatedUsd !== undefined);
      return { ...(firstValidatedVisualMs !== undefined ? { firstValidatedVisualMs } : {}), elapsedMs: Math.round(performance.now() - started), calls: calls.map(c => ({ ...c })), repairCalls: calls.filter(c => c.phase === 'repair').length, inputTokens: calls.reduce((n,c) => n + (c.usage?.inputTokens || 0),0), outputTokens: calls.reduce((n,c) => n + (c.usage?.outputTokens || 0),0), estimatedUsd: known.reduce((n,c) => n + c.estimatedUsd!,0), costComplete: calls.length > 0 && known.length === calls.length, pricingCheckedOn: '2026-12-09' };
    },
  };
}
export type GenerationMetrics = ReturnType<ReturnType<typeof generationMetrics>['snapshot']>;
