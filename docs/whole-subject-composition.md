# Whole-subject visual composition

Reviewed 10 December 2026 on `codex/interactive-learning`. This extends the existing single-request scene mode; it does not replace the app or change providers.

## Problem and change

The previous fast path primarily assembled small catalog symbols in preset slots. The supplied jet-engine example exposed the limit: disconnected rotor symbols and a nozzle did not resemble one engine. More animation could not fix that spatial representation.

Scene mode now supports a shared 800×420 `drawing` canvas. The model authors continuous outlines, cutaways, internal parts, directional flows, leaders and short labels using shape-specific JSON. Related layers form inspectable components. A long assembly can occupy the full canvas without being forced into square glyphs or network slots. The network renderer remains available when separate actors are the right representation. Supported calculators, poker and working software interfaces retain their native controls and no longer require unused picture placeholders.

Qualitative conditions can change numeric shape properties or safe path geometry through `steps.changes`. Each condition starts from the original drawing, preventing accumulated transforms. This supports visible valve positions, object displacement, diaphragm curvature, size changes and reversed arrows. Bounded arithmetic experiments can instead bind controls to drawing geometry, using the existing interpreter. Parameter comparisons hide time-playback controls and carry a conceptual-model note. This capability is general, but the model still does not consistently choose the strongest experiment.

No generated HTML, scripts, event attributes, URLs or source-code evaluation are accepted. Shape-specific discriminated schemas reduce irrelevant fields and prevent confusing global paths with local glyphs. OpenAI schema translation maps `oneOf` to supported `anyOf`; runtime Zod validation retains shape and relationship checks. Layer/part references, duplicate targets, geometry compatibility, sizes and simple-shape viewport bounds are checked. The existing renderer escapes labels and clips local glyphs. General path syntax and coordinate magnitudes are bounded; arbitrary curved-path extents and scientific accuracy are not mathematically certified. Streaming can publish a fully validated drawing before the trailing explanation completes.

## Live one-line checks

All checks used the configured OpenAI `gpt-6.1-terra`, low reasoning, one request per attempt. The prompts below were submitted without added user-side detail. Earlier failing development attempts were retained rather than hidden or silently retried.

| Prompt | Corrected shape-contract run | Final geometry-state run |
| --- | --- | --- |
| How does a jet engine work? | 32.2s / $0.0169 | 34.8s / $0.0185 |
| How do lungs work? | 25.8s / $0.0112 | 25.2s / $0.0116 |
| How does a load balancer work? | 15.5s / $0.0078 | Not repeated |
| How does compound interest work? | 8.0s / $0.0028 | Not repeated |
| How does a refrigerator work? | Not included | 25.9s / $0.0117 |

These seven post-fix attempts returned structurally valid lessons. The final three cost an estimated $0.04185 in reported text-token usage. Costs are estimates using the previously checked price table, not invoices. No new first-paint/streaming speed claim is made: the benchmark requests wait for full completion. This small development sample is not a controlled quality or latency comparison against ChatGPT.

The initial four-attempt implementation returned one valid network lesson; two drawings confused `path.d` with `glyph.paths`, and a calculator included an invalid unused custom placeholder. A second four-attempt run hit provider HTTP 400 because the new discriminated JSON schema used unsupported `oneOf`. Shape-specific schemas, the provider translation and removal of required native placeholders fixed these failures. All 15 development attempts remain in ignored `work/benchmark/composition-*` directories. Recorded known estimates across the runs total $0.14812; four rejected HTTP requests have missing usage, so their billing is not asserted as zero. Current benchmark manifests include the new compiler file in future source hashes; these development manifests were created before that source-list addition. Saved candidates and validated lessons remain replayable.

## Rendered review and practical limits

The implementing developer inspected the returned engine, lungs, refrigerator, load-balancer and compound-interest lessons in the local browser. This was unblinded review, not a learner study.

- Engine: the new output is one recognizable longitudinal turbojet cutaway, with axial stage blades, combustor, shared shaft, nozzle and opposing exhaust/thrust directions. Inspecting the turbine/shaft explains the connection. It is still a schematic turbojet, less detailed than the supplied turbofan reference, and it chose stage inspection rather than a throttle experiment.
- Lungs: connected airway and lung outlines replace isolated symbols. The final breathe-out condition changes both lung paths, diaphragm curvature and airway-arrow direction; these changes were checked in the browser. Gas-exchange detail is schematic and has no clinical predictive role.
- Refrigerator: the cabinet, connected tubing and heat-exchange sides render without the old filled-path wedges. Electricity and outgoing room heat are visible. The generated definition incorrectly says heat is transferred “outdoors” while the subtitle correctly says “into the room.” This is a factual wording defect, retained in the review. It demonstrates why structural validation is not content certification.
- Load balancer: an appropriate network diagram remains, with separate request/return curves and dispatcher-to-backend routes. Selecting Choose highlights both candidate backend routes; it does not execute a single-request allocation algorithm or demonstrate failed-server exclusion.
- Compound interest: the native calculator remains. The returned $1,000 / 10% / 10-year example yields $2,593.74; setting the rate to zero produces a flat $1,000 balance and zero earned interest. The graph and year-by-year arithmetic remain linked.

The architecture removes a visual ceiling, but does not establish general ChatGPT parity, correct factual claims for arbitrary topics, reliable experiment selection or superior comprehension. The draft remains appropriate until stronger acceptance review covers those gaps.

## Validation and inspection

151 tests pass, TypeScript passes and the production build passes. New regression checks cover whole-subject context, grouped inspection, numeric control effects, parameter playback behavior, incompatible/off-screen/unsafe changes, nonaccumulating state geometry, discriminated provider schemas, native tools without artificial placeholders, and validated streamed drawing previews. Existing large-bundle warnings remain.

Start `CRYSTAL_BENCHMARK_DIR=work/benchmark npm run dev` and open `/eval?case=jet`. The reviewer defaults to the latest successful lesson for each question, retains failed rows, and lets the reviewer explicitly select older attempts. Main-workspace saved lessons are preserved; new generation uses the enhanced scene mode.

Outside the repository, `outputs/crystal-whole-subject-review.html` contains all conditions of the three final drawings, and `outputs/crystal-updated-jet.jpg` is the inspected live browser screenshot. The gallery snapshots have condition selection; the local application supplies the full inspection/practice controls.

Review references: [NASA engine diagrams](https://www.grc.nasa.gov/www/k-12/airplane/aturbf.html), [NHLBI respiratory system](https://www.nhlbi.nih.gov/health/lungs/respiratory-system), and [Cloudflare load balancing](https://www.cloudflare.com/learning/performance/what-is-load-balancing/). These inform developer review, not automatic retrieval during generation.

## Later interaction/review milestone

The subsequent [interaction quality gate](interaction-quality-gate.md) adds enforceable learner actions, real request dispatch, rendered-frame model review and local SVG layout diagnostics. It also changes the development viewer to show the latest attempt even when rejected. Earlier timings and success counts on this page remain historical results for the earlier source version.
