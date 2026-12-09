# Visual composition assessment

Reviewed 9 December 2026. This work updates the existing Crystal app on `codex/interactive-learning`; it does not replace the app or introduce an engine-only lesson template.

## Implemented

- Twelve reusable SVG parts: boat, rotor, gear, slider-crank, tank, leaf, cell, server, database, document, light bulb and battery. Other subjects can combine these with safe custom geometry. These parts improve recognizable detail; they are not a catalog limiting teachable concepts.
- Shared geometry for the reciprocating linkage, preserving crank radius, connecting-rod length and cylinder containment through rotation. Mirroring, whole-object rotation and internal phase work through trusted React/SVG code.
- ID-based connections with geometric and named attachment ports; endpoints follow moving parts. Named ports include the drive/slider, boat engine/stern/bow, leaf stem/tip and cell nucleus. Connector-center labels are supported without recursive geometry references.
- Attached labels with leader lines, bounded placement, text wrapping and avoidance of label/subject overlap where space permits. Exact named-port anchors are preserved, including at viewport edges. Layout search is a heuristic, not a guarantee that dense scenes are collision-free.
- Concept planning selects a visual vocabulary, motion capability and a spatial blueprint before drawing. Repair requests retain each target's required objects and spatial plan. A motion requirement is normalized before plan compatibility validation, so a conflicting snapshot choice cannot accidentally reject the plan before capability correction.
- Actual viewport checks for supported simple geometry, rotated objects and connections, including sampled intermediate simulation frames and runtime guards. Unsafe or unrenderable content remains rejected. Custom SVG curve extents are not analyzed; path syntax/size/finite-value guards remain.
- Pictures precede stage/mode controls and background explanation. Context illustrations appear before the primary experiment with compact condition controls. Titles occupy their own row above the wrapping toolbar. Existing theme, editing, saving and export controls remain.

The active local provider is OpenAI with `gpt-6-luna`, low reasoning. The stored Gemini key is inactive. There is no cross-provider fallback. Fresh lessons normally use a planning request and a drawing request; one bounded repair may add a third. Local controls do not call an AI. No credentials are included in this report or committed changes.

## Verification

129 automated tests pass. TypeScript and production build checks pass; the existing large-chunk warning remains (about780 kB main and615 kB export chunks before gzip). Tests use simulated provider responses and are not evidence of live-model teaching quality.

Coverage includes all trusted parts rendering safely,721 crank positions, fixed joints/lengths, mirrored/named ports, moving connections, attached labels, connector midpoint and edge anchors, sampled off-screen geometry rejection, executable/arbitrary-asset rejection, context order, motion capability normalization, and repairs retaining required objects and spatial blueprints. Existing poker, financial calculators, queues, persistence, sharing and provider checks continue to pass.

## Actual short-prompt browser checks

These are development observations using the real configured API, with failed attempts and changes between runs. They are not a controlled benchmark or first-attempt reliability rate. Times below are server generation elapsed time, including planning and any repair, not time to first picture or a measured ChatGPT comparison.

| Exact question | Result and quality finding |
| --- | --- |
| How does water move through a plant? | Two earlier attempts failed. The first exposed unsupported connection endpoints followed by a repair dropping a required leaf; the second also returned an incomplete-visual error, without enough captured diagnostics to assign its cause. After repair-context and plan-normalization changes, the final attempt completed in28.662 seconds with a continuous scene. Recognizable roots/stem/leaves and moving water dots were visible. Stage selection, play/pause, keyboard End at100%, and reset to0 worked. Assumptions correctly describe a route illustration rather than a prediction of flow speed. The visible scene does not adequately explain transpiration-driven pull; route animation alone is insufficient teaching depth. |
| How does a boat engine work? | A52.209-second run produced recognizable assets and continuous piston/propeller motion, but its overview had arrows inconsistent with boat orientation and the detailed view left the drive connection unclear. A subsequent run with the new spatial blueprint completed in48.462 seconds with a visible shaft and continuous motion; stage selection and context condition switching worked. It still placed the propeller on the wrong side of the boat and misplaced some flow annotations. This remains a semantic visual failure despite passing app validation. |
| How does DNS work? | Completed in77.592 seconds with inspectable server/document graphics, four lookup conditions, and a complementary local mock API. Stage changes and the cached-answer fixture returned the authored simulated response. The graphic implied a root→TLD→authoritative server chain rather than clearly showing the recursive resolver's separate queries and referrals. The interaction works, but the network explanation needs correction. This run preceded the final spatial-blueprint addition; DNS has not been rechecked after it. |

The previous clipped, unbounded linkage is now covered by a regression guard, and reusable parts supply more detail than crude lines. However, recognizable artwork and finite geometry do not establish correct spatial meaning. The model can still choose the wrong attachment, direction, physical placement or causal sequence. A layout instruction is not an enforced scientific invariant.

## Release assessment and remaining work

This is a useful architecture improvement, not evidence that Crystal is better than ChatGPT/Claude, or that it teaches arbitrary topics accurately. Keep the PR in draft. Semantic diagram quality and variable latency remain release blockers for that claim. No speed improvement is established: successful checks in this pass ranged from roughly29 to78 seconds, and failures occurred.

Before promoting broad quality claims, compare fixed held-out one-line prompts and a fixed baseline using blinded correctness/layout/causal-visibility reviews. Review multiple settings rather than screenshots alone. Add independently checked semantic relationships for applicable component families and enforce them against rendered geometry; declared constraints cannot verify a law the model omitted or stated incorrectly. Measure learning with prediction, explanation, delayed recall and transfer tasks. Do not substitute automated pass counts or an AI's self-rating for those outcomes.

Existing saved scenes do not gain new illustrations automatically. Older invalid simulation geometry can now be rejected when loaded; the app does not delete or silently redraw those saved documents. Saving/sharing preserves lesson content and defaults, not a running simulation session.

Domain references used to assess the missing causal relationships: [OpenStax plant transport](https://openstax.org/books/biology-2e/pages/30-5-transport-of-water-and-solutes-in-plants), [Cloudflare's DNS explanation](https://www.cloudflare.com/learning/dns/what-is-dns/), and [NASA Glenn engine analysis](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/engine-thermodynamic-analysis/). These references inform the manual assessment; they are not live retrieval built into generation.
