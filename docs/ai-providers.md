# AI provider setup

Crystal uses one server-side adapter for generation, basics, deeper views, refinements and text-budget repair. The same bounded visual formats, numeric checks, SVG validation and trusted React renderers apply to every provider. Existing Gemini configurations continue to work without changes. No new SDK or frontend dependency is required.

## Choose a provider

Edit `.env` in the Crystal checkout, save it, then restart `npm run dev`. Use deployment secrets in production. Keep keys out of browser code, chat messages, screenshots and version control.

| AI_PROVIDER | Key variable | Default model | Default output mode |
| --- | --- | --- | --- |
| `gemini` | `GEMINI_API_KEY` | Existing `GEMINI_MODELS` or `gemini-3.5-flash-lite,gemini-3.8-flash` | Gemini native schema |
| `openai` | `OPENAI_API_KEY` | `gpt-6-luna` | `json_schema` |
| `deepseek` | `DEEPSEEK_API_KEY` | `deepseek-flash` | `json_object` |
| `openrouter` | `OPENROUTER_API_KEY` | Set `AI_MODELS` explicitly | `json_schema` |
| `groq` | `GROQ_API_KEY` | Set `AI_MODELS` explicitly | `json_schema` |
| `opencode` | `OPENCODE_API_KEY` | Set `AI_MODELS` explicitly | `json_object` |

Only the selected provider's key is read. `AI_MODELS` takes priority over provider defaults, including `GEMINI_MODELS`. It accepts up to three comma-separated models, tried in order on invalid output or model availability errors. There is no automatic cross-provider fallback. Model availability, pricing and output support depend on your account and may change; choose an explicit model from the provider's current catalog.

For OpenAI, replace the key placeholder locally:

```dotenv
AI_PROVIDER=openai
OPENAI_API_KEY=your_key_here
AI_MODELS=gpt-6-luna
```

For DeepSeek:

```dotenv
AI_PROVIDER=deepseek
DEEPSEEK_API_KEY=your_key_here
AI_MODELS=deepseek-flash
```

For OpenCode Console, use `AI_PROVIDER=opencode`, `OPENCODE_API_KEY`, and an explicit paid model ID in `AI_MODELS`. Requests go to `https://opencode.ai/inference/openai/v1/chat/completions`. This adapter does not use Go subscription endpoints, imitate a coding agent, or enable OpenCode-only free models. Confirm your account has paid API credits before selecting this provider.

For free testing through OpenRouter, explicitly choose a currently available free model in `AI_MODELS`. The adapter never adds a paid fallback for you. Free-tier daily and token limits still apply. One lesson can use more than one request when output needs repair or a fallback model is attempted.

## Structured output and token limits

`AI_OUTPUT_MODE=json_schema` sends a strict JSON Schema. OpenAI receives the full model union as native objects, avoiding malformed JSON nested inside a string; Gemini and compatible JSON-mode gateways retain the compact transport. Optional properties become nullable for transport, then optional nulls are removed according to the original schema before normal application validation. SVG marks use separate shape variants so a circle does not carry unused path, rectangle or text attributes. Declared character limits are enforced in the structured exploration schema. Required nulls, unexpected values and broken models must pass application validation. Failed explorations in a simulation lesson can receive one targeted batch repair within the request deadline, followed by full validation; no unsafe data is executed. Provider support for strict schemas varies by model and endpoint. OpenRouter requests require parameter-compatible routing.

`AI_OUTPUT_MODE=json_object` sends the schema in the system instructions and requests JSON mode. This guarantees less than a schema-constrained response; the app still rejects incomplete or unsafe visuals. DeepSeek defaults to this mode, with thinking disabled. OpenCode Console also defaults to JSON mode for compatibility across its different model families. Switching modes is explicit; a schema error never silently disables strict output.

OpenAI uses Chat Completions with `reasoning_effort=low` by default and `max_completion_tokens`. Set `AI_REASONING_EFFORT` to `none`, `low`, `medium`, or `high` for a compatible model; higher settings can add latency and token use. Choose a model that accepts these settings (the default Luna does). Other compatible providers use `max_tokens`. Gemini retains its native SDK, schema settings and existing model-specific thinking settings.

`AI_MAX_OUTPUT_TOKENS` caps each response at 12288 by default (allowed range 256–32768). Longer SVG illustrations may need a higher cap; higher caps may also hit free-tier token limits. Truncation, refusal, empty content and invalid JSON are failures, never a successful substitute lesson. No paid search, image-generation or other model tools are enabled. Local interaction with an already generated lesson makes no AI request.

## Errors and testing

Missing selected-provider keys and invalid configuration stop before any upstream request. HTTP 401/403 (authentication), 402 (billing), and 429 (quota) stop model failover. Upstream error bodies are not exposed or logged by compatible adapters. Request deadlines remain bounded: overview generation has a120-second total deadline; planning gets up to20 seconds, a single configured rendering model gets up to90 seconds, and multi-model rendering attempts get up to40 seconds each within that same total. The browser waits130 seconds for main generation and does not automatically repeat an explicit provider timeout. Generated lessons save both the provider and model as provenance; older saved lessons remain valid.

Tests simulate HTTP responses and exercise the real application routes without credentials or paid calls. They cover schema translation, optional fields, provider-specific requests, incomplete output, failures, fallbacks and provenance. These tests establish integration behavior. Live OpenAI checks with eight unfamiliar one-line questions and the issues they exposed are recorded in [the live test report](live-concept-testing.md). Generated scientific illustrations still require factual and spatial review.

References: [OpenAI structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs), [DeepSeek JSON mode](https://api-docs.deepseek.com/guides/json_mode/), [OpenRouter structured outputs](https://openrouter.ai/docs/guides/features/structured-outputs), [Groq structured outputs](https://console.groq.com/docs/structured-outputs), [OpenCode inference](https://opencode.ai/docs/console/api/inference/), [OpenCode Go scope](https://opencode.ai/docs/console/go/#where-can-i-use-it).

Fresh generation has a separate small planning call followed by rendering. The planner selects relationships, toolkit and zero to two complementary views; output is checked against that plan. Older-content refinements retain their existing scope. Local slider/playback/practice actions make no provider request. A failed planner stops generation and preserves the loaded document.

## Compact scene mode and measurements

`AI_GENERATION_MODE=scene` opts into the OpenAI single-request semantic-scene compiler; `legacy` preserves the earlier pipeline. The selected development configuration after the9 December2026 comparison is `gpt-6.1-terra` with low reasoning. This is provisional for further iteration: diagram correctness and interaction depth still vary. Existing native tools remain available and all renderable output is validated.

The browser requests NDJSON events. Only a complete validated scene may be previewed; full completion is required before saving. Failed or disconnected streams preserve the previous document. The provider adapter parses streamed text and final usage locally. It does not send app callbacks or secrets as prompt content. Native optional fields, literal unions and fixed-length tuples are translated into supported strict output schemas.

Generation metadata records call phases, durations, token usage, repairs and dated Standard token-cost estimates. Reasoning tokens are already inside completion-token totals and are not charged twice. Timeout/refusal usage can be incomplete. Estimates are not invoices and do not certify all service-tier or cache-write charges. See the linked official model price pages in `src/server/generationMetrics.ts`; update the checked date/rates when pricing changes.

## Rendered lesson review

With scene mode and OpenAI, `AI_QUALITY_REVIEW=on` adds a separate multimodal review using an in-memory PNG rendered from the same SVG components as the app. Native tools without picture snapshots receive model/contract review. One repair and one re-review are allowed; generated code is never executed. Costs and phases include these extra calls. Factual/consistency findings block completion, and review timeouts preserve previous work. The total server deadline remains 120 seconds and browser deadline 130 seconds. The local development configuration enables review; it is optional and is not factual certification. See [interaction quality gate](interaction-quality-gate.md).
