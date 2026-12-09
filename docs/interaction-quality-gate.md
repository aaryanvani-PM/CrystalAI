# Interaction selection and rendered lesson review

Implemented 10 December 2026 in the existing Crystal app. Local development uses OpenAI `gpt-6.1-terra`, low reasoning, `AI_GENERATION_MODE=scene`, and `AI_QUALITY_REVIEW=on`. The provider is unchanged; no key is committed.

## Behavior

New scene generations choose an interaction contract before drawing: parameter, state-change, routing, decision, calculation or inspection. The contract names the learner action, visible result and reason for selecting that interaction. It travels with the saved exploration.

Trusted checks enforce what can be established from the model. A declared simulation parameter must affect its named non-text geometry at sampled settings, rather than only opacity or a readout. A qualitative state-change lesson must change non-text geometry, path, direction or object properties; highlighting alone is rejected. A calculation must expose a computed result or use an existing native calculator. Routing must use the working routing lab. These checks establish behavior, not the scientific validity of an authored mathematical relationship.

The reusable routing lab sends real numbered local jobs to 2–4 backends, supports round-robin and least-queued strategies, toggles backend availability and completes work. New jobs exclude offline backends. Existing jobs remain visibly blocked until restoration; no invisible retry or reassignment is implied. Sent = queued + completed + rejected. Each backend queue is capped at 50 jobs and a run at 200 sends. No network latency, real throughput or production failover behavior is claimed. The original queue, poker, calculator and software-interface tools remain.

Qualitative drawing states can update escaped short labels along with geometry. Each state starts from the original scene, so transformations do not accumulate. Label changes alone do not satisfy the interaction contract.

## Review before completion

With `AI_QUALITY_REVIEW=on`, trusted server code renders up to three conditions through the same SVG components used in the app. Resvg rasterizes those SVGs to an in-memory PNG. The adapter sends that generated image, the question, the interaction contract and concise lesson claims to a separate OpenAI review call. It checks recognizable structure, connections, arrows, labels, consistency and whether the promised action changes useful evidence. Native calculators without image snapshots receive model/contract review; their UI is not claimed to have been inspected by this call.

A blocking issue permits at most one full scene repair and one re-review. Reported factual and consistency issues are always blocking, even if the reviewer labels them advisory. Persistent defects return `QUALITY_REVIEW`; review timeouts return `REVIEW_TIMEOUT`. Failed or incomplete requests do not replace the user's saved document. A validated but unreviewed draft may appear while checks continue, clearly marked as still being checked. Only completion is persisted.

Review is optional and explicit. With the flag off, scene generation retains its single-request behavior and deterministic interaction checks. Reviewed generation normally uses two model calls and can use up to four. The total server deadline is 120 seconds, including generation, review and any repair; a drawing call is capped at 90 seconds, repair at 45 seconds and each review at 30 seconds, all within that deadline. The browser remains bounded at 130 seconds. There is no automatic client repeat or cross-provider fallback. Review usage and repair phases are included in saved timing/token/cost metrics.

The reviewer is another model call, not external fact retrieval, an independent expert or a guarantee. It can miss defects and raise false positives. A static selection of frames does not exercise every possible control state. The image renderer and browser can differ in fonts and rasterization. Explicit colored, auto-oriented SVG markers replaced context-stroke/auto-start-reverse markers after the initial review rasterizer drew some arrowheads black and facing right; the browser had oriented those arrows correctly. This discrepancy was fixed before the 20-question run.

## Actual browser measurements

Illustration and simulation SVGs measure their rendered labels and shape bounds after layout, font readiness, resizing and state changes. Diagnostics detect label clipping, text overlap and shape clipping. They remain in local DOM attributes; they are not telemetry and do not claim to judge factual correctness, recognizable anatomy or all occlusion. They do not block a lesson on heuristic overlap findings. The opt-in `/eval` view exposes these measurements alongside the generation contract and model review. It defaults to the latest attempt, including a rejection, rather than silently displaying an older accepted lesson.

## Short-question results

All questions were normal one-liners; review criteria were not appended to the user prompts. The 20-question set covers engineering, biology, software, finance and science. It mixes new subjects with related regression topics and is not a pristine held-out dataset. One attempt per question/configuration; no statistical confidence or ChatGPT comparison is asserted.

| Run | Returned | Median returned time | Recorded token estimate | Notes |
| --- | --- | --- | --- | --- |
| Initial 20-question run | 19/20 | 33.157s | at least $0.29311 | One repair timeout; one call has missing usage. Three repairs. Earlier advisory policy. |
| Final policy follow-up | 1/3 | 70.161s | $0.09732 | Aperture returned after repair; siphon and stomata rejected after repair. |
| Other flagged follow-ups | 4/4 | 44.426s | $0.06509 | Reflex, CDN, opportunity cost and auction. Opportunity cost needed repair. |

The initial 19/20 return count is **not a final-version quality score**. Five returned lessons had factual or consistency advisories that the final policy would block: siphon, reflex, CDN, opportunity cost and auction. The later runs rechecked those cases, the timed-out plant case and a parameter example. The seven follow-ups returned five lessons and rejected two. Results across these different versions must not be merged into one success rate. Saved candidates, including raw review responses, preserve the failures.

The initial returned lessons selected fourteen qualitative state changes, two parameter experiments (camera aperture and queue), two calculators (loan and inflation), and one routing lab. This is more useful than decorative highlighting, but it still does not consistently choose the strongest possible parameter experiment. Binary search and database transactions are authored conditions, not arbitrary-input executable algorithms.

Known estimates across the 20-question run and seven follow-ups total $0.45552. One timeout's usage is unknown, not free. The initial run's charged-or-conservatively-reserved budget ledger was $0.42145 under a $4 cap. The two follow-up groups were under their $1.50 caps. The earlier three-question pilot ($0.08371 known estimate) and separate sunglasses UI test ($0.01432) are excluded from the table. These dated token estimates, including reported image-input tokens, are not an invoice or a cost per usable lesson.

The initial manifests predate the final policy/renderer source-list expansion. Each run records the source hashes and settings available at its start; current future manifests include the policy module, SVG renderer and question suite. The later timeout-specific error label and view-plan metadata changes do not make the earlier runs fresh full-suite results for every final source edit.

## Rendered checks performed

The implementing developer inspected actual browser results and exercised selected controls. This was unblinded development review, not a learner study.

- Dispatch: first job went to Server A; taking B offline routed the next job to C. Completing both jobs, taking all servers offline and sending another yielded sent 3, completed 2, rejected 1, queued 0.
- Camera aperture: minimum/maximum radius visibly changed the opening and linked relative-light bar; parameter comparison had no time-playback controls. A later stricter review required the iris-blade depiction to move with the opening. The repaired version still received an advisory about schematic blade shape.
- Binary search: the comparison pointer and bracket narrowed to the target 13 in the sorted array. This is a fixed authored search, not a general search widget.
- Heart: fill/pump conditions changed chamber/valve geometry in a recognizable schematic. This is not anatomical or clinical certification.
- Sunglasses: a fresh UI question, “How do sunglasses work?”, streamed a validated draft while review continued, then completed and saved. Lifting the lens changed its position, the light path and the condition label. Server preview emission was 30.641s and completion 38.285s; these are not independently measured browser paint timings.
- Local rendered diagnostics reported no overlapping/clipped labels at selected aperture, binary-search, heart and sunglasses settings. Other viewports and settings were not exhaustively audited.

The final gate correctly retained two failures. The siphon repair still left a misleading unsupported water column in a stopped state. The stomata repair still had gas-exchange arrows pointing in the same direction and unclear labels. These generated lessons are not accepted as completed work; stronger diagram generation remains needed.

## Checks and artifacts

165 tests pass, TypeScript passes and the production build passes. Existing bundle-size warnings remain. Regressions cover job conservation and failed backends, visible parameter sensitivity, opacity-only rejection, safe label/path changes, real PNG review content, provider image restrictions, renderer marker compatibility, bounded repair, factual-contradiction policy, HTTP quality metadata/failure, review timeouts and actual-layout diagnostics. New contracts remain optional when loading older saved lessons; new provider responses require one.

Reproduce a reviewed cross-topic run with:

```
node --import tsx scripts/benchmark.ts --pipeline=scene --review=on --suite=interaction --models=gpt-6.1-terra --out=work/benchmark/unique-run --max-usd=4 --concurrency=2
```

Results and failed attempts stay under ignored `work/benchmark`. Start the dev server with `CRYSTAL_BENCHMARK_DIR=work/benchmark` and open `/eval?case=q04-aperture` for real controls and audit metadata. `scripts/interaction-report.ts` replays the recorded development runs into the output gallery without calling an API.

This chat's outputs contain `crystal-interaction-review.html`, `crystal-interaction-results.json`, `crystal-interaction-results.csv`, `crystal-interaction-findings.txt`, the patch and a live aperture screenshot. The gallery contains saved rendered settings, with links to working controls. No public deployment or merge was performed; the PR remains a draft.

Implementation references: [Resvg](https://github.com/thx/resvg-js), [OpenAI image inputs](https://developers.openai.com/api/docs/guides/images-vision?api-mode=chat). Generation does not browse these or retrieve domain sources at runtime.
