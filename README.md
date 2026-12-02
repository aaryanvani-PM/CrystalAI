# CrystalAI

**Turn a question into an interactive visual explanation: change inputs, inspect the result, and follow the mechanism.**

The interface is branded **VisualizerAI**. This is a React/TypeScript prototype with an Express API and server-side Gemini generation.

[Deployed prototype](https://visualizerai.ai.studio/) · [Card types](src/types/infographic.ts) · [Runtime validation](src/utils/infographicValidation.ts)

## Explanation workflow

1. Choose a sample, or enter a question and select the reader's level.
2. Read **The idea**, then use **Try it yourself** to change a meaningful input or condition. Inspect **What to notice** and the supporting optional process reference. Larger headings and separate accents distinguish these sections; definitions and original-example details expand on demand. Older lessons offer **Explain the basics** and **Add interactive exploration**, which preserve existing content.
3. Move through four connected views: **Overview → Mechanism → Worked example → Exceptions**. Each newly generated deeper view gets its own interactive exploration and concise explanation. A separate diagram is optional, reserved for useful sequences or structures. It is generated only on first open and then cached in the lesson.
4. Explore spatial diagrams beside their explanations on desktop. On smaller screens, use readable guided steps and labeled connections instead of a shrunken diagram.
5. Edit the active view, or ask AI to refine it. Refining a deeper view preserves the overview and other views; refining the overview creates a new lesson plan and clears deeper views so they cannot contradict the changed explanation. Undo returns to the previous document state during this browser session.
6. Work, cached views, and prompts save on this device and restore on refresh. A cleared workspace also stays empty. Save errors are shown instead of claiming success.
7. Export JSON to retain the full lesson and its cached views. Images/PDFs capture the active view. Sharing saves all generated views in a snapshot on the same server; ungenerated views can be created later when AI generation is configured.

## What is implemented

| Visual | Behavior |
| --- | --- |
| Compound-interest experiment | Rate, years, and starting-amount controls; calculated compound/simple interest curves, point inspection, and live totals. Annual compounding, no additional cash flows. |
| Half-life experiment | Starting amount, half-life, and elapsed-time controls; locally calculated decay curve. Illustrative constant-half-life model, not a validated biological prediction. |
| Proportional experiment | Input and coefficient controls with a line graph and selected output. Uses only output = input × coefficient under explicit assumptions. |
| Scenario experiment | Select among 2–4 distinct conditions to see qualitative mechanisms and outcomes change. Used when no supported numeric model honestly applies. |
| District experiment | Move a hypothetical boundary while preserving total population and one seat per district; representation per person is computed on a shared scale. |
| Generic flow | Six shapes: linear, cycle, branch, hierarchy, cause/effect, timeline; labeled arrows, guided steps, reasons, and optional exceptions. |
| Software pipeline | Component connections and a guided architecture walkthrough. |
| Scenario comparison | Supplied data, explicit optional units/axis labels, signed values, and one shared scale across scenarios. Lines connect the actual points without spline overshoot. Unspecified units are labeled rather than assumed to be percentages. |
| Legacy allocation example | A transparent slot allocation explorer: distribute additional supplied values across slots and show exact column sums. No predicted physiology, domain performance, or claimed optimum. New AI generation does not produce these legacy simulations. |

All bundled samples and templates remain loadable. Generated cards receive stricter text and structural checks than legacy saved examples.

The AI chooses a structured experiment from this bounded library; the browser renders controls and computes numeric results. It never executes AI-generated code or arbitrary formulas. Compound-interest questions require the compound model; electoral-boundary questions require the population model. Unsupported quantitative relationships use qualitative scenario choices rather than fabricated sliders. Legacy district visuals are adapted into the main exploration panel without regeneration.

Generated model defaults persist in saved lessons, JSON, and share snapshots. Control positions and graph-point inspection are exploratory UI state and reset to those defaults on refresh; PNG/PDF capture the current visible experiment. Cached views retain their own experiment definitions. Refining a view can replace its experiment.

## Trust and generation behavior

- AI-written explanations, assumptions, and chosen parameters are **unverified**. Numeric experiments evaluate the stated formulas locally; their inputs and model assumptions remain illustrative. There is no retrieval, source verification, measured analytics connection, or validated domain simulation.
- The initial request produces an overview, learning goal, takeaway, and three specific questions for deeper views. Opening a new view sends the overview, reader level, and that view's question to the model. Mechanism views unpack causal transformations; examples follow one concrete case; exceptions show meaningful conditions and alternate outcomes. Each view is independently validated. New views default to cardType interactive with no diagram nodes. A supporting flow/pipeline is optional when a real sequence or structure adds information. This is not a source-retrieval or fact-checking service.
- The API validates requests and every completed response, including card/configuration matching, unique IDs, node references, chart lengths, annotation indices, finite numeric values, and slider ranges.
- New generated views must include a validated exploration; static-flow-only candidates are rejected. Generated flows must include connected nodes, explicitly labeled relationships, guided steps, and reasons. They are rejected rather than silently truncated into an incomplete diagram.
- Text budget violations receive at most one shortening request per candidate. Repairs can change only the fields originally identified as over budget; the result is validated again.
- Generation tries configured models in sequence with a 12-second timeout per overview provider call (20 seconds for a deeper view); optional text repair has an 8-second timeout. There is a targeted compatibility retry for rejected schema constraints. The browser bounds a request at 60 seconds and does not automatically repeat generation POSTs.
- If all attempts fail, the API returns a categorized error. There is **no keyword-template fallback masquerading as generation**. Missing configuration, quota limits, timeouts, unavailable models, and invalid generated output have separate messages.
- Loading UI indicates that work is pending; it does not invent completion percentages.
- Beginner introductions define the core term before discussing its mechanism. Definitions and example frames have enforced length limits. Bill/policy prompts instruct the model to distinguish the general concept from a specific proposal and acknowledge missing bill text; this is a generation constraint, not legal source verification.
- Chart-derived callouts report observed values and changes. They do not infer an optimum, capacity ceiling, or a cause from a numerical pattern.

## Run locally

Use Node.js 24 and npm. Dependencies use the committed npm lockfile; the unused direct esbuild dependency that conflicted with Vite was removed.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. Samples, editing, saving, and sharing work without an AI key. Live generation requires `GEMINI_API_KEY` in `.env` or the deployment environment. Use `.env.example` as a starting point.

`GEMINI_MODELS` optionally sets a comma-separated list of model IDs in failover order. The defaults use `gemini-3.5-flash-lite`, then `gemini-3.8-flash`. Both require model availability and quota in the deploying account. Never put API keys into frontend variables or commits.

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
    Q[Question and reader level] --> UI[React workspace]
    UI --> API[Express generation API]
    API --> AI[Gemini structured explanation]
    AI --> V[Runtime validation and conditional text repair]
    V --> R[Deterministic React renderers]
    R --> UI
    UI <--> L[Browser local storage]
    UI --> S[Share snapshot API]
    S --> F[Local JSON storage]
    UI --> E[Exports loaded on demand]
```

Generation accepts `{ prompt, audience? }`, or `{ currentData, editInstruction, audience? }`. Deeper views use `{ currentData, sceneId }`, where `sceneId` is `mechanism`, `example`, or `exceptions`; include `editInstruction` to refine a cached view. The response is a standalone visual to cache in the parent lesson. Overview responses include a versioned `lesson` with four ordered scene descriptors, their overview concept references, and optional cached content. Nested lessons are excluded from scene content. `audience` is `beginner`, `intermediate`, or `advanced`. Successful documents include `explanation` and `generationInfo` metadata; older samples do not need these fields.

`POST /api/infographic/explore` accepts `{ currentData }` and returns only a validated exploration. It uses a 40-second server deadline and up to 18 seconds per configured model, without automatic client retries. The browser attaches the result to the selected view only if the lesson has not changed. `exploration` is optional when loading legacy content and required for newly generated overviews and deeper views. Its discriminated model union enforces finite numeric ranges, distinct scenarios, and supported model types. Numeric curves include zero, use one shared domain for their comparison series, and remain inspectable with pointer or keyboard. Interactive-only documents require an exploration instead of a flow configuration. For interest, a linked year scrubber and chart inspection expose opening balance → interest this year → closing balance, including how much interest comes from prior interest. An optional prediction challenge asks readers to anticipate a rate change and checks the result using the calculated gap. Formula invariants supply the visible takeaway so changing controls cannot leave a stale fixed-balance claim beside the graph; original prose remains under original-example details.

`POST /api/infographic/basics` accepts `{ currentData }` and returns only a validated `ConceptBasics` object. The browser attaches it to the selected visual with a stale-document guard; existing views remain intact. This uses a separate small response schema, a 28-second server deadline, and up to 12 seconds per configured model without automatic client retries. `basics` is optional when loading older documents and required for newly generated overviews. It survives persistence, JSON export, and lesson sharing.

## Validation coverage

Tests cover bundled-content compatibility, malformed cards, duplicate/missing references, chart data lengths and nonfinite values, generation budgets, signed/small chart scales, transparent allocation math, cautious annotations, saved-content recovery, and save failures. Local HTTP tests inject simulated provider responses to exercise success, model failover, invalid output, missing configuration, quota errors, and timeouts. Tests also cover legacy lesson upgrades, view identity and references, independent view refinement, stale-cache invalidation after overview changes, constrained scene prompts, full-lesson share snapshots, and cached-view persistence. They do not establish live model quality or availability.

Manual browser checks should include desktop and mobile reading, next/previous steps, relationship disclosure, edit/refresh recovery, cleared-workspace recovery, and missing-key behavior. Visual quality and comprehension still need a broader prompt benchmark with real model responses.

## Prototype boundaries

- Project/share APIs use local JSON files and synchronous I/O. They have no authentication, per-user isolation, managed storage, or rate limiting. Do not deploy them with private data or expose unprotected project management APIs in a public service.
- Share links are bearer links: anyone holding a link can view its snapshot. They have no expiry or revocation UI. Storage can diverge across replicas or disappear on ephemeral disks. `.data/` and `.env` are ignored by Git.
- Undo is session-only; it is not durable revision history. AI refinement regenerates a full document and can still change unrelated content despite the preservation instruction.
- PNG/PDF capture the currently displayed view. PDF embeds a raster image. SVG uses an HTML `foreignObject` wrapper and is not a portable native-vector export. React/HTML exports remain starter placeholders, not complete interactive reproductions.
- Connected lessons currently use four fixed teaching views. Comparison matrices, annotated structures, source retrieval, claim-level provenance, and broader comprehension evaluation remain future work. Separate process diagrams are collapsed and lazily mounted when an experiment exists; older diagram-only documents remain readable. New generation does not manufacture a workflow to satisfy a required diagram field. The exploration library currently supports compound interest, constant-half-life decay, proportional relationships, district representation, and qualitative scenarios; it is not an arbitrary-domain simulator. Deeper views use additional provider requests on first creation; revisiting a cached view does not generate again. Cancelling navigation stops the browser from applying a late response, but does not guarantee cancellation of an upstream request already in progress.

No generation accuracy, learning improvement, or speed benchmark is claimed.
