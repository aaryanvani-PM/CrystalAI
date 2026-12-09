# CrystalAI

**Turn a question into an interactive visual explanation: change inputs, inspect the result, and follow the mechanism.**

The interface is branded **VisualizerAI**. This is a React/TypeScript prototype with an Express API and server-side AI generation through a configurable provider adapter.

[Deployed prototype](https://visualizerai.ai.studio/) · [Card types](src/types/infographic.ts) · [Runtime validation](src/utils/infographicValidation.ts)

## Explanation workflow

1. Enter a question. Every new explanation assumes a beginner with everyday basic knowledge; there is no level selector.
2. Get **one interactive explanation** that combines the meaning, mechanism and one concrete example. There is no required overview/mechanism/example/exceptions bundle, section quota or repeated diagram.
3. Use **Walk through example** to apply successive changes to the same visual. Short calculated observations accompany numeric changes; schematic examples follow the states already present in that model. Previous/next and replay work locally without another AI call.
4. Change any actual control to explore freely. This clears the walkthrough's fixed caption while preserving the live visual, preventing a stale preset claim beside manually changed inputs. Extra caveats and explanation expand on demand.
5. Edit or refine the explanation. Undo restores the previous document in this browser session. Older multi-view saves show only their main explanation by default; additional saved visuals remain available under a collapsed disclosure without generating anything.
6. The explanation and prompt save on this device. Generated example context and model definitions survive refresh, JSON and share snapshots; walkthrough position and exploratory controls reset to saved defaults. Save failures are shown.
7. Images/PDFs capture the displayed visual; JSON/share snapshots preserve the full document, including older archived views when present.

## Reviewed beginner catalog

The public gallery contains **20 interactive lessons**, five each in Tech, Health, Business & Finance, and Science & Math. AI, system design and financial mathematics lead the professional demo route; everyday health and science show broader learning coverage. Every lesson has concept sources, a concrete setup and model assumptions. The catalog uses eight original interactive illustrations, four working software interfaces, dedicated finance calculators, a playable die, poker, compound growth, queues and an activity log. Gallery previews are interactive, and homepage chips load examples without an AI key.

The topics are curated using public search/AI-use context and editorial judgment; they are not advertised as a measured global search ranking. See [the template review](docs/template-review.md) for the audit, source methodology, topic list, demo route and limits. Old samples remain loadable for compatibility but are no longer promoted in discovery surfaces.

## What is implemented

| Visual | Behavior |
| --- | --- |
| Poker decision lesson | Scripted flop → turn → river with adjustable bets, changing cards, exact pot/stack accounting, river pot odds and EV graph, frozen decision feedback, undo and replay. Win probability is estimated by the learner, not inferred. |
| Queue / resource-flow simulation | Adjustable arrivals, workers, service capacity and finite buffer; step/run/pause/reset, live SVG workers and queue, and throughput/backlog history. The same model works for server requests, service counters and manufacturing jobs. |
| Compound-interest experiment | Rate, years, and starting-amount controls; calculated compound/simple interest curves, point inspection, and live totals. Annual compounding, no additional cash flows. |
| Half-life experiment | Starting amount, half-life, and elapsed-time controls; locally calculated decay curve. Illustrative constant-half-life model, not a validated biological prediction. |
| Proportional experiment | Input and coefficient controls with a line graph and selected output. Uses only output = input × coefficient under explicit assumptions. |
| Ratio explorer | Adjustable part and whole, filled share bar, 100-square grid, exact percentage and remainder; no invented downstream scores. |
| Event timeline | Click individual status tiles to change a timeline; actual counts and share bar update. Useful across payment history, attendance, repeated observations and other event records. |
| Schematic states | Stable domain objects, symbolic quantities, changing object states and active/blocked connections. Compare conditions or scrub a real temporal sequence; symbol counts are explicitly illustrative (larger counts use a visible multiplier). |
| Legacy scenario experiment | Existing text-based scenario cards remain readable, but new generation does not use this format. |
| District experiment | Move a hypothetical boundary while preserving total population and one seat per district; representation per person is computed on a shared scale. |
| Generic flow | Six shapes: linear, cycle, branch, hierarchy, cause/effect, timeline; labeled arrows, guided steps, reasons, and optional exceptions. |
| Software pipeline | Component connections and a guided architecture walkthrough. |
| Scenario comparison | Supplied data, explicit optional units/axis labels, signed values, and one shared scale across scenarios. Lines connect the actual points without spline overshoot. Unspecified units are labeled rather than assumed to be percentages. |
| Legacy allocation example | A transparent slot allocation explorer: distribute additional supplied values across slots and show exact column sums. No predicted physiology, domain performance, or claimed optimum. New AI generation does not produce these legacy simulations. |

All bundled samples and templates remain loadable. Generated cards receive stricter text and structural checks than legacy saved examples.

The AI chooses a structured experiment from this bounded library; the browser renders controls and computes numeric results. It never executes AI-generated code or arbitrary formulas. Poker/pot-odds questions require the decision model; compound-interest questions require the compound model; electoral-boundary questions require the population model. Unsupported quantitative relationships use schematic objects and changing states rather than fabricated formulas. These are reusable representations across subjects, not topic-specific templates. Legacy district visuals are adapted into the main exploration panel without regeneration.

Generated model defaults persist in saved lessons, JSON, and share snapshots. Control positions, walkthrough position and graph-point inspection are exploratory UI state and reset to those defaults on refresh; PNG/PDF capture the current visible experiment. Cached views retain their own experiment definitions. Refining a view can replace its experiment.

## Trust and generation behavior

- AI-written explanations, assumptions, and chosen parameters are **unverified**. Numeric experiments evaluate the stated formulas locally; their inputs and model assumptions remain illustrative. There is no retrieval, source verification, measured analytics connection, or validated domain simulation.
- The initial request produces one interactive card with a concise definition, explanation, assumptions and a required concrete example setup (`exploration.example`). The same visual teaches the idea and mechanism through that example. New generation rejects multiple-view bundles and text-only scenarios; exceptions are included only as meaningful caveats, not a mandatory section.
- The provider receives a compact outer JSON schema, with model parameters encoded as JSON data in a string. The server decodes and validates the selected discriminated model before rendering or persistence. This does not execute code or relax model bounds.
- The browser derives walkthrough presets from supported model controls, keeping shared actors, units, totals and assumptions. It does not generate a second diagram or a domain prediction. Compound interest inspects years on the same curve; ratios change part then total; event timelines change actual tiles; district examples move a boundary; schematic examples follow existing model states. Adjacent no-op checkpoints are omitted.
- The API validates requests and every completed response, including card/configuration matching, unique IDs, node references, chart lengths, annotation indices, finite numeric values, and slider ranges.
- New generated views must include a validated exploration; static-flow-only candidates are rejected. Generated flows must include connected nodes, explicitly labeled relationships, guided steps, and reasons. They are rejected rather than silently truncated into an incomplete diagram.
- Text budget violations receive at most one shortening request per candidate. Repairs can change only the fields originally identified as over budget; the result is validated again.
- Generation shares a 120-second total deadline across planning, rendering and repair. Planning is bounded at20 seconds; rendering gets up to90 seconds with one configured model, or40 seconds per model with several configured. Text repair is bounded at8 seconds. There is a targeted compatibility retry for rejected schema constraints. The browser waits up to130 seconds for main generation and does not automatically repeat generation POSTs.
- If all attempts fail, the API returns a categorized error. There is **no keyword-template fallback masquerading as generation**. Missing configuration, quota limits, timeouts, unavailable models, and invalid generated output have separate messages.
- Loading UI indicates that work is pending; it does not invent completion percentages.
- Beginner introductions define the core term before discussing its mechanism. Definitions and example frames have enforced length limits. Bill/policy prompts instruct the model to distinguish the general concept from a specific proposal and acknowledge missing bill text; this is a generation constraint, not legal source verification.
- Chart-derived callouts report observed values and changes. They do not infer an optimum, capacity ceiling, or a cause from a numerical pattern.

## Learning through illustrations

Illustrations share Explore, Compare conditions, and Predict & test modes. Compare authored conditions in one frame, inspect referenced components, step or replay stages, and keep a prediction while checking visible evidence. Reflection is not automatically graded. Existing saved illustrations remain compatible; newly generated ones include optional validated part/practice metadata. Local interaction makes no AI request. See [the quality assessment and evaluation criteria](docs/learning-quality.md) for verified behavior, current limits and the proposed learner benchmark.

## Run locally

Use Node.js 24 and npm. Dependencies use the committed npm lockfile; the unused direct esbuild dependency that conflicted with Vite was removed.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. Samples, editing, saving, and sharing work without an AI key. Live generation requires a server-side provider key in `.env` or the deployment environment. Gemini remains the default. Use `.env.example` as a starting point; see [AI provider setup](docs/ai-providers.md) for OpenAI, DeepSeek, OpenRouter, Groq, and OpenCode Console.

`GEMINI_MODELS` optionally sets a comma-separated list of model IDs in failover order. The defaults use `gemini-3.5-flash-lite`, then `gemini-3.8-flash`. Both require model availability and quota in the deploying account. `AI_PROVIDER` selects another provider; `AI_MODELS` overrides its models. Keys are isolated by provider, and changing providers never silently spends another provider’s balance. Never put API keys into frontend variables or commits.

```bash
npm test        # Unit and local HTTP integration tests; no AI credentials or paid calls
npm run lint    # TypeScript check
npm run build   # Production frontend build
NODE_ENV=production npm start
```

`npm run preview` serves frontend assets only. The full Express server is needed for generation and share APIs.

## Architecture

```mermaid
flowchart LR
    Q[Question] --> UI[React workspace]
    UI --> API[Express generation API]
    API --> P[Server-side provider adapter]
    P --> AI[Structured explanation from selected provider]
    AI --> V[Runtime validation and conditional text repair]
    V --> R[Deterministic React renderers]
    R --> UI
    UI <--> L[Browser local storage]
    UI --> S[Share snapshot API]
    S --> F[Local JSON storage]
    UI --> E[Exports loaded on demand]
```

### Concept planning and composable rendering

`src/utils/visualizationPlan.ts` separates the teaching contract from rendering: objective → relationship → representation → controls → observable changes. Fresh questions first run a separate concept-design pass to select the primary toolkit, essential relationships and complementary views. Generation is restricted to those selected capabilities; the server attaches a versioned `exploration.plan` from trusted toolkit metadata after validating the selected model. Plans survive JSON, saved documents and share snapshots; older documents without plans remain loadable. Plan/model and calculation-mode mismatches are rejected. A plan records the supported experiment, not hidden model reasoning or verified domain knowledge.

This is a shared visual language across concepts. The model can compose concept-specific graphics with the validated `illustration` vector language, or choose working software interfaces and bounded calculators. `states` remains for schematic actor networks; the featured catalog does not use its icon-box layout. The new `queue` model is a relationship primitive, not a system-design-only template. Poker is a specialized decision engine because card rounds and chip accounting have additional rules. Unsupported scientific mathematics uses qualitative illustrations with explicit limits.

`ExamplePlayground` selects trusted React renderers. `Primitives` shares accessible controls and result cards; `LinePlot` shares dynamic, inspectable SVG curves; schematic states compose stable objects and connections. `SafeExploration` validates again at the display boundary and contains component failures with a retry message. AI output is data only: it cannot specify executable JavaScript, DOM markup, event handlers or arbitrary expressions. No generated-code iframe is needed in this architecture. New poker and queue parameter schemas are strict, reject unknown fields, and bound simulation work; queue playback ends at 60 ticks and timers stop on pause or unmount.

To add a relationship: define a discriminated model, add bounded validation and provider schema, define planning capabilities and instructions, implement its trusted renderer using shared primitives, and test math/state invariants plus malformed input. Add topic-specific routing only when an existing generic representation cannot teach the relationship faithfully.

### Try without an AI key

Open **Templates** and choose **Pocket Aces**, **How does compound interest grow?**, or **Where does a request backlog come from?**. For the referenced poker river: bet 50, then 175; the opponent's scripted 300-chip bet produces a 900-chip pot, a 300-chip call, and 25% break-even equity. At 30% estimated wins, calling has +60 chips EV. Both players' stacks plus the unawarded pot always total 2,030 chips. Ending before showdown keeps the lesson about decision quality rather than a fabricated outcome.

For the queue example, two servers serving four requests each cannot keep up with twelve arrivals per tick; three servers keep pace without draining existing backlog; four can drain it. Work is conserved: arrived = served + waiting + rejected. Inputs affect subsequent ticks; history retains earlier values. Neither this example nor the poker lesson makes real workload or opponent predictions.

Exploratory poker decisions and queue history remain local React state. Refreshing or switching documents resets them to saved model defaults, as it does for existing chart controls. Saving/sharing preserves the plan and defaults, not a live simulation session.

Generation accepts `{ prompt }`, or `{ currentData, editInstruction }`, and returns an interactive explanation with a `teachingPlan` and zero to two complementary `supportingViews`. No new legacy four-scene `lesson` bundle is created. For compatibility with saved older views, `{ currentData, sceneId }` can refine one using `editInstruction`; the UI no longer creates missing role-based views on navigation. Accepted legacy audience fields are ignored: new explanations always use accessible beginner language. Older audience and cached-view metadata remain loadable.

`POST /api/infographic/explore` accepts `{ currentData }` and returns only a validated exploration. It uses a 40-second server deadline and up to 18 seconds per configured model, without automatic client retries. The browser attaches the result to the selected view only if the lesson has not changed. `exploration` is optional when loading legacy content and required for newly generated overviews and deeper views. Its discriminated model union enforces finite numeric ranges, valid part/whole relationships, bounded event lists, stable scene objects and connections, visible state changes, and supported model types. Numeric curves include zero, use one shared domain for their comparison series, and remain inspectable with pointer or keyboard. Interactive-only documents require an exploration instead of a flow configuration. For interest, a linked year scrubber and chart inspection expose opening balance → interest this year → closing balance, including how much interest comes from prior interest. An optional prediction challenge asks readers to anticipate a rate change and checks the result using the calculated gap. Formula invariants supply the visible takeaway so changing controls cannot leave a stale fixed-balance claim beside the graph; original prose remains under original-example details.

`POST /api/infographic/basics` accepts `{ currentData }` and returns only a validated `ConceptBasics` object. The browser attaches it to the selected visual with a stale-document guard; existing views remain intact. This uses a separate small response schema, a 28-second server deadline, and up to 12 seconds per configured model without automatic client retries. `basics` is optional when loading older documents and required for newly generated overviews. It survives persistence, JSON export, and lesson sharing.

## Validation coverage

Tests cover bundled-content compatibility, malformed cards, duplicate/missing references, chart data lengths and nonfinite values, generation budgets, signed/small chart scales, transparent allocation math, cautious annotations, saved-content recovery, and save failures. Local HTTP tests inject simulated provider responses to exercise success, model failover, invalid output, missing configuration, quota errors, and timeouts. Tests also cover legacy lesson upgrades, view identity and references, independent view refinement, one-explanation generation, integrated example metadata, walkthrough model invariants and boundary movement from balanced starting states, constrained scene prompts, full-lesson share snapshots, and cached-view persistence. New tests cover the reference poker river, all bounded action branches and chip conservation, terminal decision snapshots, queue overload/scale-up/overflow conservation, versioned-plan compatibility, strict parameter rejection, escaped text and invalid-render containment, and provider transport for both new model types. They do not establish live model quality or availability.

Manual browser checks should include desktop and mobile reading, next/previous steps, relationship disclosure, edit/refresh recovery, cleared-workspace recovery, and missing-key behavior. Visual quality and comprehension still need a broader prompt benchmark with real model responses.

## Prototype boundaries

- Project/share APIs use local JSON files and synchronous I/O. They have no authentication, per-user isolation, managed storage, or rate limiting. Do not deploy them with private data or expose unprotected project management APIs in a public service.
- Share links are bearer links: anyone holding a link can view its snapshot. They have no expiry or revocation UI. Storage can diverge across replicas or disappear on ephemeral disks. `.data/` and `.env` are ignored by Git.
- Undo is session-only; it is not durable revision history. AI refinement regenerates a full document and can still change unrelated content despite the preservation instruction.
- PNG/PDF capture the currently displayed view. PDF embeds a raster image. SVG uses an HTML `foreignObject` wrapper and is not a portable native-vector export. React/HTML exports remain starter placeholders, not complete interactive reproductions.
- The library supports vector illustrations, authored software-interface labs, loan amortization, inflation arithmetic, budget allocation, dice experiments, poker decisions, discrete resource queues, compound interest, constant-half-life decay, proportional relationships, district representation, ratios, event timelines and schematic states. This is a bounded visual language, not an arbitrary-domain numerical simulator. The generator chooses one model and a concrete example for each question; the walkthrough uses supported controls. Live source retrieval, arbitrary numerical laws, advanced custom interactions and comprehension evaluation remain future work. Existing separate process diagrams stay collapsed when an experiment is present. Old multi-view documents remain compatible and their extra visuals are tucked away rather than repeated on the main page.

No generation accuracy, learning improvement, or speed benchmark is claimed.

### Continuous scenes and complementary views

The generic `simulation` toolkit composes SVG objects with an ordered numeric dependency graph, shared bindings, sliders, a scrub/play/pause timeline, readouts, optional linked charts, and predict/test/reflection exercises. Operations are allowlisted arithmetic and trigonometry plus an exact inline slider-crank primitive reusable for engines, pumps and linkages. No expressions, JavaScript, HTML, event handlers or network calls are accepted. Distance/equality/sum constraints check declared relationships; bounded range sampling and runtime guards reject unsafe frames. Simulation is labelled illustrative: correct graph execution is not verified domain physics.

`supportingViews` can add context, comparison or a missing mechanism with any supported renderer. They are bounded, nonrecursive, validated, saved and shared with the primary experiment. Existing saved lessons still load. The planner cannot silently trade continuous motion for fixed pictures; one bounded repair request can correct all flagged explorations together while preserving valid views. Fresh generation now normally uses two AI calls; an eligible repair adds one. All share a120-second request budget. Explicit provider timeouts are not automatically repeated by the browser. Local learning interactions make no AI calls.

See [cross-concept architecture and quality audit](docs/cross-concept-quality.md) for live findings and remaining gaps. The current work does not establish learning superiority or ChatGPT parity across arbitrary concepts.

### Recognizable objects and visual composition

Illustrations and simulations now share twelve trusted SVG parts: boat, rotor, gear, slider-crank, tank, leaf, cell, server, database, document, light bulb and battery. These reusable parts can be combined with custom safe geometry for other subjects. Objects support rotation, mirroring and appropriate internal phase motion. The reciprocating linkage preserves its joints and lengths locally. ID-based connectors follow moving ports; labels can attach to objects, named parts or connector midpoints.

Planning selects the needed objects, motion capability and a spatial blueprint before drawing. One bounded repair carries the same required parts and layout. The app checks references and sampled viewport bounds and rejects invalid simulation frames at runtime. Custom SVG path extents and scientific meaning are not certified by these checks. Older saved scenes with invalid geometry may be rejected when loaded; they are not silently redrawn or deleted.

Context pictures precede the main experiment; scene controls, example setup and background explanation follow the image. The existing app theme and toolbar remain. See [visual composition assessment](docs/visual-composition.md) for actual one-line live results, failures, latency and remaining release gaps. Passing code checks does not establish that generated lessons match ChatGPT quality.

### Measured compact generation path

Set `AI_PROVIDER=openai`, `AI_GENERATION_MODE=scene`, `AI_MODELS=gpt-6.1-terra` and `AI_REASONING_EFFORT=low` to try the current development selection. Omit the mode or use `legacy` for the original planning/drawing pipeline. Other providers retain that existing path. This is an experimental local selection, not a production quality guarantee.

The compact request describes semantic objects, attachment ports, directed connections, forces and causal steps. Trusted app code places assemblies, routes opposite-direction messages separately, draws labels, and supplies linked motion or an existing native calculator/interface. Unknown objects can use bounded local SVG paths. Neither route executes generated code. Native poker, queues and calculators remain available. A trusted discounted-cash-flow compiler is also available; selection quality is still uneven.

The client accepts validated preview/completion events. A complete safe picture can be shown while explanatory fields finish. Previews are ephemeral and do not replace saved work; an incomplete or failed stream cannot become a successful saved lesson. The full result receives the same validation, including topic capability checks. Server first-preview time is distinct from measured browser paint. Legacy JSON responses remain supported without duplicate paid requests.

Provider usage, cached inputs, output/reasoning tokens, phase durations, repair counts, first validated preview time and dated token-cost estimates are now available in generation metadata. Unknown usage and unpriced models are explicitly incomplete, never treated as free.

Run `node --import tsx scripts/benchmark.ts --out=work/benchmark/my-run --max-usd=5 --concurrency=2` for the fixed 15-question regression suite. Live calls use the configured OpenAI key and incur charges. Use `--pipeline=scene --models=gpt-6.1-terra` for the compact path. Each run saves its manifest, code hashes, outcomes and usage, including failures, without credentials. `work/` is ignored. The conservative spend guard includes reservations for calls with unknown usage and stops before another call can exceed its estimate cap; it is not a provider billing limit.

Set `CRYSTAL_BENCHMARK_DIR=work/benchmark` when starting the development server to use `/eval` for side-by-side measurements and interactive lesson review. This reader is opt-in and absent in production. The previous node-count evaluator remains in source; the new viewer separates structural generation success from teaching quality.

See [the model comparison](docs/model-comparison.md) for exact prompts, measured results, costs, review findings and limitations.

### Interaction selection and rendered review

Scene generations now declare a learner-action contract. Parameter controls must change real geometry; state changes cannot be opacity-only. A new native `routing` lab executes request allocation, backend availability and conserved job counts. Existing calculators, poker and interfaces remain available.

Set `AI_QUALITY_REVIEW=on` for a separate model review of rendered SVG frames and lesson claims, with at most one repair and re-review before completion. This normally adds a review request and can use up to four model calls. It is model review, not factual certification; failed checks preserve the previous saved lesson. The local development configuration enables it. Use `off` to keep deterministic checks without the extra model review.

For the 20 short-question suite, add `--suite=interaction --review=on` to the benchmark command. The original default suite now includes 15 questions after additional regression cases. See [interaction quality gate](docs/interaction-quality-gate.md) for exact results, rejected lessons, costs, timing and limitations.
