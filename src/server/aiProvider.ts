import { readCompletionStream } from './streaming.ts';
import { GoogleGenAI, ThinkingLevel } from '@google/genai';
import { InvalidGenerationError, ProviderConfigurationError } from '../utils/generationErrors.ts';

export type ProviderId = 'gemini' | 'openai' | 'deepseek' | 'openrouter' | 'groq' | 'opencode';
type Environment = Record<string, string | undefined>;
type JsonSchema = Record<string, any>;
export interface TokenUsage { inputTokens: number; cachedInputTokens: number; outputTokens: number; reasoningTokens: number; serviceTier?: string }
export type Generate = (model: string, contents: string, config: Record<string, any>, maxRetries?: number, timeoutMs?: number) => Promise<{ text?: string; usage?: TokenUsage }>;
export interface AIProvider {
  id: ProviderId;
  models: string[];
  modelTransport: 'object' | 'json-string';
  configurationError?: string;
  hasApiKey(): boolean;
  generate: Generate;
}

const PROVIDERS = {
  gemini: { key: 'GEMINI_API_KEY', base: '', models: 'gemini-3.5-flash-lite,gemini-3.8-flash', mode: 'json_schema' },
  openai: { key: 'OPENAI_API_KEY', base: 'https://api.openai.com/v1', models: 'gpt-6-luna', mode: 'json_schema' },
  deepseek: { key: 'DEEPSEEK_API_KEY', base: 'https://api.deepseek.com', models: 'deepseek-flash', mode: 'json_object' },
  openrouter: { key: 'OPENROUTER_API_KEY', base: 'https://openrouter.ai/api/v1', models: '', mode: 'json_schema' },
  groq: { key: 'GROQ_API_KEY', base: 'https://api.groq.com/openai/v1', models: '', mode: 'json_schema' },
  // Console pay-as-you-go only. Do not silently spend a coding subscription allowance.
  opencode: { key: 'OPENCODE_API_KEY', base: 'https://opencode.ai/inference/openai/v1', models: '', mode: 'json_object' },
} as const;

/** Translate Gemini's schema dialect into strict JSON Schema without mutating it. */
export function strictOutputSchema(schema: JsonSchema): JsonSchema {
  const result: JsonSchema = {};
  for (const [key, value] of Object.entries(schema)) {
    if (['nullable', 'propertyOrdering', 'required', 'additionalProperties', 'additionalItems', '$schema'].includes(key)) continue;
    if (key === 'const') result.enum = [value];
    else if (key === 'type') result.type = typeof value === 'string' ? value.toLowerCase() : value;
    else if (key === 'properties') {
      const required = new Set(schema.required || []);
      result.properties = Object.fromEntries(Object.entries(value as JsonSchema).map(([name, child]) => {
        const converted = strictOutputSchema(child as JsonSchema);
        return [name, required.has(name) ? converted : { anyOf: [converted, { type: 'null' }] }];
      }));
    } else if (key === 'items') result.items = Array.isArray(value) ? { anyOf: value.map(strictOutputSchema) } : strictOutputSchema(value);
    // Structured Outputs accepts anyOf, not JSON Schema's oneOf. Runtime Zod
    // still enforces each discriminated shape and any stricter refinements.
    else if (key === 'anyOf' || key === 'oneOf') result.anyOf = value.map(strictOutputSchema);
    else if (['minItems', 'maxItems', 'minLength', 'maxLength', 'minimum', 'maximum'].includes(key)) result[key] = Number(value);
    else result[key] = value;
  }
  if (result.type === 'object' || result.properties) {
    result.additionalProperties = false;
    result.required = Object.keys(result.properties || {});
  }
  return schema.nullable ? { anyOf: [result, { type: 'null' }] } : result;
}

/** Optional fields travel as null in strict mode; restore the app's optional-field contract. */
export function restoreOptionalFields(value: any, schema: JsonSchema): any {
  if (!value || typeof value !== 'object') return value;
  const branches = schema.anyOf || schema.oneOf;
  if (branches) {
    const branch = branches.find((s: JsonSchema) => ['kind', 'type'].some(key => s.properties?.[key]?.enum?.includes(value[key]) || s.properties?.[key]?.const === value[key] && value[key] !== undefined));
    if (branch) return restoreOptionalFields(value, branch);
  }
  if (Array.isArray(value)) return value.map((item, index) => restoreOptionalFields(item, Array.isArray(schema.items) ? schema.items[index] || {} : schema.items || {}));
  const required = new Set(schema.required || []);
  return Object.fromEntries(Object.entries(value).filter(([key, item]) => !(item === null && schema.properties?.[key] && !required.has(key)))
    .map(([key, item]) => [key, restoreOptionalFields(item, schema.properties?.[key] || {})]));
}

export function parseTokenUsage(raw: any, serviceTier?: unknown): TokenUsage | undefined {
  const input = raw?.prompt_tokens ?? raw?.promptTokenCount, output = raw?.completion_tokens ?? (raw?.candidatesTokenCount !== undefined ? raw.candidatesTokenCount + (raw.thoughtsTokenCount || 0) : undefined);
  const cached = raw?.prompt_tokens_details?.cached_tokens ?? raw?.cachedContentTokenCount ?? 0, reasoning = raw?.completion_tokens_details?.reasoning_tokens ?? raw?.thoughtsTokenCount ?? 0;
  if (![input, output, cached, reasoning].every(n => Number.isSafeInteger(n) && n >= 0) || cached > input || reasoning > output) return undefined;
  return { inputTokens: input, outputTokens: output, cachedInputTokens: cached, reasoningTokens: reasoning, ...(typeof serviceTier === 'string' && ['default', 'standard', 'flex', 'priority', 'scale'].includes(serviceTier) ? { serviceTier } : {}) };
}

class UpstreamError extends Error {
  constructor(public status: number) { super(`AI provider request failed (${status}).`); }
}

export function createAIProvider(env: Environment = process.env, dependencies: { fetch?: typeof fetch } = {}): AIProvider {
  const requested = (env.AI_PROVIDER || 'gemini').trim().toLowerCase();
  const known = Object.hasOwn(PROVIDERS, requested);
  const id: ProviderId = known ? requested as ProviderId : 'gemini';
  const preset = PROVIDERS[id];
  const apiKey = (env[preset.key] || '').trim();
  const models = (env.AI_MODELS || (id === 'gemini' ? env.GEMINI_MODELS : '') || preset.models).split(',').map(s => s.trim()).filter(Boolean).slice(0, 3);
  const mode = env.AI_OUTPUT_MODE || preset.mode;
  const maxOutput = Number(env.AI_MAX_OUTPUT_TOKENS || 12288);
  const reasoningEffort = env.AI_REASONING_EFFORT || 'low';
  const configurationError = !known ? 'AI_PROVIDER is not supported.'
    : !models.length ? 'Set AI_MODELS for the selected provider.'
    : !['json_schema', 'json_object'].includes(mode) ? 'AI_OUTPUT_MODE must be json_schema or json_object.'
    : !Number.isInteger(maxOutput) || maxOutput < 256 || maxOutput > 32768 ? 'AI_MAX_OUTPUT_TOKENS must be an integer from 256 to 32768.'
    : id === 'openai' && !['none', 'low', 'medium', 'high'].includes(reasoningEffort) ? 'AI_REASONING_EFFORT must be none, low, medium or high.' : undefined;
  const fetcher = dependencies.fetch || fetch;
  let gemini: GoogleGenAI | undefined;
  const provider: AIProvider = {
    id, models, configurationError, modelTransport: id === 'openai' && mode === 'json_schema' ? 'object' : 'json-string',
    hasApiKey: () => Boolean(apiKey && !/^(MY_|YOUR_|REPLACE_|<)/i.test(apiKey)),
    generate: async (model, contents, config, maxRetries = 1, timeoutMs = 12000) => {
      if (configurationError) throw new ProviderConfigurationError(configurationError);
      if (!provider.hasApiKey()) throw new ProviderConfigurationError('Missing provider key.');
      for (let attempt = 0; ; attempt++) {
        try {
          if (id === 'gemini') {
            gemini ||= new GoogleGenAI({ apiKey });
            const thinking = ['gemini-4-hydrogen', 'gemini-3.8-flash'].includes(model)
              ? { thinkingConfig: { thinkingLevel: ThinkingLevel.LOW } } : {};
            const result = await gemini.models.generateContent({ model, contents, config: { ...config, ...thinking, maxOutputTokens: maxOutput, abortSignal: AbortSignal.timeout(timeoutMs) } });
            return { text: result.text, usage: parseTokenUsage(result.usageMetadata) };
          }
          const schema = config.responseJsonSchema || config.responseSchema;
          if (!schema) throw new ProviderConfigurationError('A structured response schema is required.');
          const jsonSchema = strictOutputSchema(schema);
          if(config.reviewImageDataUrl && (id!=='openai'||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(config.reviewImageDataUrl)||config.reviewImageDataUrl.length>2000000))throw new ProviderConfigurationError('Unsupported review image.');
          const callOutput = Number.isInteger(config.maxOutputTokens) ? Math.max(256, Math.min(maxOutput, config.maxOutputTokens)) : maxOutput;
          const streaming = id === 'openai' && typeof config.onPartialText === 'function';
          const body = {
            model,
            ...(streaming ? { stream: true, stream_options: { include_usage: true } } : {}),
            messages: [
              { role: 'system', content: `${config.systemInstruction || ''}\nReturn only JSON. ${mode === 'json_object' ? `Match this JSON Schema exactly: ${JSON.stringify(jsonSchema)}` : 'Use null for optional fields that do not apply.'}` },
              { role: 'user', content: config.reviewImageDataUrl ? [{type:'text',text:contents},{type:'image_url',image_url:{url:config.reviewImageDataUrl,detail:'high'}}] : contents },
            ],
            response_format: mode === 'json_schema'
              ? { type: 'json_schema', json_schema: { name: 'crystal_visual', strict: true, schema: jsonSchema } }
              : { type: 'json_object' },
            ...(id === 'openai' ? { max_completion_tokens: callOutput, reasoning_effort: reasoningEffort } : { max_tokens: callOutput }),
            ...(id === 'deepseek' ? { thinking: { type: 'disabled' } } : {}),
            ...(id === 'openrouter' && mode === 'json_schema' ? { provider: { require_parameters: true } } : {}),
          };
          const response = await fetcher(`${preset.base}/chat/completions`, {
            method: 'POST', redirect: 'error', signal: AbortSignal.timeout(timeoutMs),
            headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
            body: JSON.stringify(body),
          });
          // Never log or return upstream bodies, which can contain credentials or request text.
          if (!response.ok) { await response.body?.cancel(); throw new UpstreamError(response.status); }
          const payload = streaming && response.body ? await readCompletionStream(response.body, config.onPartialText) : await response.json();
          const choice = payload.choices?.[0];
          const usage = parseTokenUsage(payload.usage, payload.service_tier);
          if (choice?.finish_reason !== 'stop' || choice?.message?.refusal || typeof choice?.message?.content !== 'string' || !choice.message.content.trim()) {
            const finishReason = ['stop', 'length', 'tool_calls', 'content_filter'].includes(choice?.finish_reason) ? choice.finish_reason : 'missing-or-unknown';
            console.warn('Provider output rejected:', { provider: id, finishReason, refusal: Boolean(choice?.message?.refusal) });
            throw Object.assign(new InvalidGenerationError('The provider refused, truncated, or omitted the visual.'), { usage });
          }
          try { return { text: JSON.stringify(restoreOptionalFields(JSON.parse(choice.message.content), schema)), usage }; }
          catch { throw Object.assign(new InvalidGenerationError('The provider returned invalid JSON.'), { usage }); }
        } catch (error: any) {
          if (attempt >= maxRetries || ![500, 502, 503, 504].includes(Number(error?.status))) throw error;
          await new Promise(resolve => setTimeout(resolve, 500 * (attempt + 1)));
        }
      }
    },
  };
  return provider;
}
