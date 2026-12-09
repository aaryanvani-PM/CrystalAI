# Model comparison and compact generation path

Reviewed 9 December 2026. Implemented in the existing Crystal app on codex/interactive-learning. The local development selection is now OpenAI gpt-6.1-terra, low reasoning, AI_GENERATION_MODE=scene. The original pipeline remains available as legacy. No key is committed, and no public deployment or merge was performed.

## What ran

The fixed suite contains 12 ordinary one-line questions, three each in engineering, biology, finance and software. It mixes regression examples with additional topics; it is not a pristine held-out dataset. The same prompts, low reasoning, 12288-token cap and baseline schema were used across Luna, Terra and Sol. All 36 baseline attempts were retained, including failures. Then a 9-attempt compact pilot compared all three models on boat, plant and DNS questions. A 12-question compact Terra follow-up used the same suite.

The compact pipeline asks for objects, attachment relationships, directed connections, causal steps and optionally an exact native tool. Trusted code calculates positions, joints, labels and linked motion. Custom local SVG paths cover unfamiliar subjects without generated code. Reversed message edges are curved apart; inactive connection labels are hidden. Whole assemblies can move to avoid unrelated objects without breaking their internal attachments. The native calculators, poker table, queue and authored software interfaces remain available.

## Measured results

| Configuration | Structurally valid responses | Median successful generation | Recorded Standard text-token estimate |
| --- | --- | --- | --- |
| baseline / gpt-6-luna | 10/12 | 44.58s | $0.04895 |
| baseline / gpt-6.1-terra | 10/12 | 82.79s | at least $0.39303 |
| baseline / gpt-6.2-sol | 3/12 | 80.36s | at least $0.22474 |
| scene-pilot / gpt-6-luna | 3/3 | 13.46s | $0.00337 |
| scene-pilot / gpt-6.1-terra | 3/3 | 19.11s | $0.02256 |
| scene-pilot / gpt-6.2-sol | 1/3 | 24.88s | $0.03473 |
| scene-terra / gpt-6.1-terra | 12/12 | 19.94s | $0.08189 |

The compact Terra follow-up had a 19.94-second median, 8.824–27.861-second range, one model call per lesson and no repairs. Its 12 responses totalled an estimated$0.08189 from reported usage (about$0.00682 per returned valid lesson). A valid response is not necessarily a usable learning experience; no cost per usable lesson is asserted without a completed acceptance review.

The baseline had 11 timeout calls with missing usage. Their cost is unknown, not zero. Recorded baseline costs are lower bounds. The baseline harness budgeted but did not trace a possible legacy text-length repair; that instrumentation gap was fixed before later runs. The baseline conservative charged-or-reserved budget ledger ended at$3.45820, versus a$5 cap. The compact pilot used about$0.06066 and the compact Terra run$0.08189, below their respective$0.50/$0.75 caps. These estimates and conservative reservations are not a provider invoice. Separate browser smoke requests are not included in these benchmark totals.

The comparison is developmental: one attempt per question/configuration, baseline concurrency 2 versus compact Terra concurrency 1, normal provider variability and caching, and different representations/work quantities. It supports a promising speed improvement on this sample, not a statistically controlled speed claim at equal visual/interaction quality. A fixed ChatGPT output benchmark was not rerun.

Terra is a provisional development selection because its reviewed compact pilot gave more complete causal wording than Luna, while the compact follow-up completed all 12 requests. Luna remains a cheaper candidate. Sol's timeout-heavy baseline does not prove a general model-quality ranking; it shows that it fit this pipeline and its deadlines poorly.

## Rendered review

All 12 primary compact Terra scenes were inspected in the browser. Selected stage, inspection, calculator, keyboard and playback controls were exercised. The review was by the implementing agent, not a blinded independent reviewer or learner study. Baseline visual review was selective, so no all-model visual-quality score is assigned.

- boat: Aft propeller and opposing water/thrust directions are clearer; the drive is visible. Waterline/submersion, engine scale and simplified stage wording still need refinement.
- fridge: Causal refrigerant cycle, power input and heat directions are present. Open coil paths filled into white wedges: a visual failure. The subsequent schema now permits fill:none; this frozen run predates that fix.
- hydraulics: Recognizable pedal, cylinder and disc, with a correct causal sequence. Guided highlighting does not provide a pressure/area experiment or moving brake pads.
- plant: Transpiration pull now appears in the explanation and the route is visible. The separated leaf/stem layout still weakens the idea of one connected plant.
- kidney: Filtration and recovery are distinguished, with a tubule and return route. The glomerulus silhouette is misleadingly kidney-like and needs anatomical review.
- nerve: Neuron, axon and synapse are distinct and threshold/propagation/release are described. The experience highlights stages rather than simulating membrane changes.
- compound: Real calculator retained. At 1000 USD, 5%, 2 years:1102.50 compound versus 1100 simple; setting rate 0 produced 1000 and 0 interest. The initial two-year horizon makes visual divergence weak.
- bonds: Correct qualitative fixed-coupon versus market-rate explanation, but it selected a picture despite an available discounted-cash-flow calculator. This does not meet the stronger numeric-experiment criterion.
- insurance: Premiums feed a common pool and the Pay step highlights a covered claim. Suitable as a schematic introduction; no empirical risk prediction or cash-conservation experiment is supplied.
- dns: Resolver has separate directed queries/referrals to root, TLD and authority. Curved reverse routes and hidden inactive labels improve clarity. Final answer/cache stage checked; no working DNS network is implied.
- index: Index and table are distinct and the route is clear. The tree is schematic; there is no executable lookup or full-scan comparison to demonstrate the speed difference.
- encryption: Public/private roles are correct and the Decrypt step activates the recipient's private-key route. This is a schematic explanation, not functioning cryptographic software.

The main unresolved weaknesses are disconnected physical assemblies, anatomical fidelity, thin operational interaction in qualitative diagrams, and inconsistent selection of an available quantitative tool. There is no claim of ChatGPT/Claude visual parity, factual certification or improved comprehension.

## Final production follow-up

The native-tool union and streamed-preview changes followed the 12-question run. They were verified by automated regressions and separate live smoke checks; the 12/12 result is not a fresh full-suite result for every later source edit.

- A first parachute request exposed unsupported tuple schema translation after the native-tool union was added. Literal/tuple translation was fixed. A subsequent request exposed an unnecessary two-part inspector requirement for a single complete picture; that compiler bug was fixed. Neither failure was hidden.
- A later short “How does a parachute work?” request returned a recognizable custom canopy, suspension lines, person and opposing-force arrows. Stage and inspection controls worked. The first validated preview was emitted at 27.905s, full completion at 30.499s, estimated$0.00912.
- “Explain poker pot odds” returned the real card table. Betting 50 on the flop dealt the turn, changed the pot 100→200 and player stack 200→150.
- “How does a CPU cache work?” returned recognizable CPU/cache/memory components and separate request/return routes. The Miss stage correctly highlighted a request to main memory. It selected a schematic rather than the available working cache interface. Server first validated preview 22.551s, completion 25.378s, estimated$0.007001.

The streaming client can display a complete validated picture while remaining explanation fields are generated. A preview is never persisted as a completed lesson. Both preview and full output pass rendering and topic-capability validation; failed or truncated streams preserve the previous saved work. The preview hides the save badge. Legacy JSON responses still work, with no automatic duplicate paid requests. Server preview timestamps measure event emission, not independently measured browser paint; the short live preview window was not captured in a browser screenshot.

144 tests pass, TypeScript passes and the production build passes. The existing large-bundle warning remains. Checks cover native-tool preservation, local custom paths, rigid/mirrored attachments, assembly overlap avoidance, reverse-message routing, tuple/literal schema conversion, usage accounting, complete-prefix parsing, streamed HTTP framing, preview validation and failure preservation. Tests explicitly select the relevant generation mode, independent of the user's local .env.

## Reproduce and inspect

- Benchmark: node --import tsx scripts/benchmark.ts --out=work/benchmark/unique-run --max-usd=5 --concurrency=2
- Compact: add --pipeline=scene --models=gpt-6.1-terra. Each live call uses the configured OpenAI key and incurs cost. Keep a fresh output directory. Failed runs remain recorded and are not automatically repeated.
- Local reviewer: start the development app with CRYSTAL_BENCHMARK_DIR=work/benchmark, then open /eval. It shows recorded times/costs and lets you inspect the actual saved lessons and export notes. The reader is absent in production and accepts no filesystem path from the browser.
- Exported comparison: outputs/crystal-model-comparison.html, .csv and .json outside the repository. The HTML includes default snapshots; use the local viewer for working controls. work/ contains ignored manifests, source hashes, raw compact candidates and outcomes.

Price references checked 9 December 2026: [Luna](https://developers.openai.com/api/docs/models/gpt-6-luna), [Terra](https://developers.openai.com/api/docs/models/gpt-6.1-terra), [Sol](https://developers.openai.com/api/docs/models/gpt-6.2-sol). Reported reasoning tokens are already included in output tokens and are not counted twice. Service-tier, cache-write and missing-usage charges are not certified by the estimate.

Concept review references include [OpenStax plant transport](https://openstax.org/books/biology-2e/pages/30-5-transport-of-water-and-solutes-in-plants), [OpenStax hydraulic pressure](https://openstax.org/books/college-physics-2e/pages/11-5-pascals-principle), [NIDDK kidney function](https://www.niddk.nih.gov/health-information/kidney-disease/kidneys-how-they-work), [SEC fixed-rate bond interest risk](https://www.investor.gov/introduction-investing/general-resources/news-alerts/alerts-bulletins/investor-bulletins-86), and [Cloudflare DNS](https://www.cloudflare.com/learning/dns/what-is-dns/). They inform developer review; generation does not automatically retrieve sources.

## Whole-subject composition follow-up

The later screenshot comparison prompted a shared drawing canvas, shape-specific schemas and actual per-condition geometry changes. See [whole-subject composition](whole-subject-composition.md) for fresh one-line checks, failures, observed visual improvements and remaining factual/interaction gaps. The earlier 12-question speed result above is not a result for this richer drawing path.
