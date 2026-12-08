# Template review — 8 December 2026

## Result

The public gallery now contains 20 complete interactive beginner lessons, five in each existing category. Every entry has a definition, a concrete example, controls, model assumptions, a versioned visualization plan, and linked concept references. All examples work without a Gemini key. Existing saved documents and legacy sample IDs remain loadable; the old specialist samples are no longer promoted through the gallery, carousel, empty canvas or prompt chips.

The ordering targets a global beginner audience encountering the product on LinkedIn, Reddit or a professional portfolio. This is a product/editorial decision, not a measured claim about the demographic composition of either platform.

## Topic selection and limits

We reviewed [OpenAI's consumer usage study](https://openai.com/index/how-people-are-using-chatgpt/), [Google's Year in Search discussion](https://blog.google/products-and-platforms/products/search/year-in-search-2025/), [its methodology](https://trends.withgoogle.com/year-in-search/data-methodology/), and [Ahrefs' November 2026 question list](https://ahrefs.com/blog/top-google-questions/).

OpenAI's study supports the broad demand for practical guidance, learning and information seeking, rather than a ranking of individual concepts. Google's annual lists describe rising interest, not the largest absolute search volumes. Ahrefs provides third-party keyword estimates and includes AI and API questions; those estimates are not first-party global counts and were not imported into the product. The remaining topics are evergreen editorial choices for usefulness and visual teaching potential. The gallery makes no exact “most searched” or “top on AI” claim.

| Category | Five ready-made lessons | Priority rationale |
| --- | --- | --- |
| Tech | Generative AI, system queues/scaling, APIs, RAG, caching | Relevant to builders, product managers and professional learning; demonstrates paths, states and simulation. |
| Business & finance | Compound interest, poker EV, budgeting, inflation/buying power, loan amortization | Familiar decisions and arithmetic; demonstrates graphs, scenarios and part/whole relationships. |
| Health | Caffeine/sleepiness, body clock/sleep pressure, vaccines, habit cues, activity logging | Relatable everyday mechanisms with carefully stated limits; no personal diagnosis or fabricated physiology scores. |
| Science & math | Photosynthesis, water cycle, greenhouse effect, circuits, probability | Broad learning coverage and clear changes in energy, material flow or outcomes. |

Suggested short demo route: generative AI → system queue → compound interest → poker → photosynthesis. This shows domain breadth and different interaction types before a longer tour.

## Issues corrected

- Removed promoted claims such as 95% fat oxidation, 3× reaction slowdown, 99.4% hallucination suppression, invented company latency/throughput metrics, and “Production-Grade”/“Enterprise” labels. The legacy source data remains available for compatibility; it is not presented as verified evidence.
- Replaced advanced jargon in the public catalog with beginner questions and actual learning interactions.
- Replaced duplicate gallery/carousel/empty-canvas lists with one catalog. Numeric sample positions are resolved by stable ID, and displayed counts come from the catalog.
- Added live interactive gallery previews and concept references with a review date. The references support the underlying concept, not a claim that the entire simulation predicts reality.
- Homepage example chips load ready-made lessons locally, avoiding a failed generation request during a demonstration without a key.
- Changed the featured compound-interest example to USD with a consistent $1,000, 8%, 20-year setup. Its year-two balance is $1,166.40.
- Probability uses a playable die with exact theoretical chances, reproducible simulated rolls, and an observed-frequency chart.
- Schematic diagrams respond to their container, wrap full labels, separate opposing arrows, and route long connections around intervening objects.

## Concept and calculation review

Each lesson's references are stored in `src/data/conceptTemplates.ts` and appear in its loaded canvas and preview. Sources include IBM, Cloudflare, AWS, CFPB, the Federal Reserve, NIH/NIDDK, CDC, NASA, USGS, EIA and Khan Academy. An inaccessible Smithsonian link and an obsolete USGS path were replaced with accessible NASA/USGS pages during review.

Medical examples are simplified general explanations. They contain no dosage, treatment, personal sleep forecast or efficacy estimate. The activity log counts recorded days, not health improvement. AI continuations and retrieval cases are authored examples, not live model output. Queue ticks are abstract; no production latency is predicted. Poker equity is supplied by the learner. Budget allocation and fixed-rate loan amortization use explicit arithmetic; neither prescribes a personal budget or borrowing decision. Inflation uses a hypothetical basket while distinguishing economy-wide inflation from one product's price.

References and dates survive document validation, JSON serialization, browser saves and share snapshots. Untouched built-in samples refresh to the latest catalog when reopened; edited samples and AI lessons are preserved. Source URLs accept HTTPS only; executable URL schemes and invalid dates are rejected. New generated content is not automatically granted this editorial review status.

## Validation

The catalog tests check all 20 lessons against the stricter generated-document budgets, render them, check source preservation, sample-index identity and category balance, reject unsafe reference links, and verify worked arithmetic and dice trial accounting. Local HTTP tests share and reload all 20 documents with generation disabled. Geometry checks cover compact layout, complete text wrapping, reverse arrows and nonadjacent connections.

Browser review opened every template and exercised a control in each. It also checked category filtering, search/empty-state recovery, the live preview, probability keyboard increments, source recovery after refresh, and desktop/mobile reading. These checks do not establish pedagogical effectiveness or live Gemini response quality.

## Visual redesign after the first catalog review

The initial catalog relied too heavily on schematic icons in boxes. That was insufficient for demonstrating the product's intended interaction quality. Every featured template now uses one of these experiences:

- Eight original SVG compositions: a leaf and its inputs/products, water-cycle landscape, Earth/atmosphere energy flow, battery/switch/bulb circuit, receptor binding, body-clock and sleep-pressure graphic, routine calendar, and immune-recognition scene.
- Four working software interfaces: word-level generation replay, document retrieval with highlighted passages and enabled sources, mock API request/response fixtures, and real local cache-copy/invalidation behavior.
- Three new financial tools: monthly loan amortization with payment inspection, basket-price/purchasing-power charts, and editable budget categories with shortfall detection.
- A playable die experiment with actual simulated trials and a frequency chart.
- Existing poker table, compound-growth calculator, queue simulation and activity log.

No featured template uses the icon-box `states` renderer or a generic ratio grid as its main surface. The legacy renderer remains available for saved documents and cases where a schematic network is the subject.

The reusable `illustration` model composes bounded vector marks, so new scenes can show actual domain geometry without adding executable generated code. Validation rejects URL paint, event handlers, unsupported fields, nonfinite/unbounded paths and state changes that alter only text. Software interfaces are real local interactions with authored fixtures, not live AI or network-service claims. The planner and provider schemas expose the new formats; physical mechanisms and software experiences reject a boxed-icon fallback in supported cases. Live provider output quality still needs a real-model benchmark.
