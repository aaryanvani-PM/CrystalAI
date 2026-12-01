# CrystalAI

**Turn a question into an editable visual explanation: a clear takeaway, a diagram, and guided steps that explain what happens and why.**

The interface is branded **VisualizerAI**. This is a React/TypeScript prototype with an Express API and server-side Gemini generation.

[Deployed prototype](https://visualizerai.ai.studio/) · [Card types](src/types/infographic.ts) · [Runtime validation](src/utils/infographicValidation.ts)

## Explanation workflow

1. Choose a sample, or enter a question and select the reader's level.
2. Generated explanations include a learning goal, a main takeaway, assumptions, and an optional illustrative example.
3. Explore the spatial diagram beside its explanation on desktop. On phones, use readable guided steps and labeled connections instead of a shrunken diagram.
4. Edit titles and descriptions directly, or ask AI to refine the visual. Undo returns to the previous document state during this browser session.
5. Work and prompts save on this device and restore on refresh. A cleared workspace also stays empty. Save errors are shown instead of claiming success.
6. Export structured JSON, an image, or a PDF; sharing creates a snapshot on the same server.

## What is implemented

| Visual | Behavior |
| --- | --- |
| Generic flow | Six shapes: linear, cycle, branch, hierarchy, cause/effect, timeline; labeled arrows, guided steps, reasons, and optional exceptions. |
| Software pipeline | Component connections and a guided architecture walkthrough. |
| Scenario comparison | Supplied data, explicit optional units/axis labels, signed values, and one shared scale across scenarios. Lines connect the actual points without spline overshoot. Unspecified units are labeled rather than assumed to be percentages. |
| Legacy allocation example | A transparent slot allocation explorer: distribute additional supplied values across slots and show exact column sums. No predicted physiology, domain performance, or claimed optimum. New AI generation does not produce these legacy simulations. |

All bundled samples and templates remain loadable. Generated cards receive stricter text and structural checks than legacy saved examples.

## Trust and generation behavior

- Generated explanations and all numeric examples are **unverified**. The UI labels illustrative numbers. There is no retrieval, source verification, measured analytics connection, or validated domain simulation.
- The prompt asks the model to plan a learning goal and takeaway before expressing the concept as a visual. This is one structured generation request, not a separate research/planning service.
- The API validates requests and every completed response, including card/configuration matching, unique IDs, node references, chart lengths, annotation indices, finite numeric values, and slider ranges.
- Generated flows must include connected nodes, explicitly labeled relationships, guided steps, and reasons. They are rejected rather than silently truncated into an incomplete diagram.
- Text budget violations receive at most one shortening request per candidate. Repairs can change only the fields originally identified as over budget; the result is validated again.
- Generation tries configured models in sequence with a 12-second timeout per main provider call; optional text repair has an 8-second timeout. There is a targeted compatibility retry for rejected schema constraints. The browser bounds a request at 60 seconds and does not automatically repeat generation POSTs.
- If all attempts fail, the API returns a categorized error. There is **no keyword-template fallback masquerading as generation**. Missing configuration, quota limits, timeouts, unavailable models, and invalid generated output have separate messages.
- Loading UI indicates that work is pending; it does not invent completion percentages.
- Chart-derived callouts report observed values and changes. They do not infer an optimum, capacity ceiling, or a cause from a numerical pattern.

## Run locally

Use Node.js 24 and npm. Dependencies use the committed npm lockfile; the unused direct esbuild dependency that conflicted with Vite was removed.

```bash
npm ci
npm run dev
```

Open `http://localhost:3000`. Samples, editing, saving, and sharing work without an AI key. Live generation requires `GEMINI_API_KEY` in `.env` or the deployment environment. Use `.env.example` as a starting point.

`GEMINI_MODELS` optionally sets a comma-separated list of model IDs in failover order. The defaults preserve the prototype's configuration; availability must be checked against the deploying account. Never put API keys into frontend variables or commits.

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

Generation accepts `{ prompt, audience? }`, or `{ currentData, editInstruction, audience? }`. `audience` is `beginner`, `intermediate`, or `advanced`. Successful documents include `explanation` and `generationInfo` metadata; older samples do not need these fields.

## Validation coverage

Tests cover bundled-content compatibility, malformed cards, duplicate/missing references, chart data lengths and nonfinite values, generation budgets, signed/small chart scales, transparent allocation math, cautious annotations, saved-content recovery, and save failures. Local HTTP tests inject simulated provider responses to exercise success, model failover, invalid output, missing configuration, quota errors, and timeouts. They do not establish live model quality or availability.

Manual browser checks should include desktop and mobile reading, next/previous steps, relationship disclosure, edit/refresh recovery, cleared-workspace recovery, and missing-key behavior. Visual quality and comprehension still need a broader prompt benchmark with real model responses.

## Prototype boundaries

- Project/share APIs use local JSON files and synchronous I/O. They have no authentication, per-user isolation, managed storage, or rate limiting. Do not deploy them with private data or expose unprotected project management APIs in a public service.
- Share links are bearer links: anyone holding a link can view its snapshot. They have no expiry or revocation UI. Storage can diverge across replicas or disappear on ephemeral disks. `.data/` and `.env` are ignored by Git.
- Undo is session-only; it is not durable revision history. AI refinement regenerates a full document and can still change unrelated content despite the preservation instruction.
- PNG/PDF capture the currently displayed view. PDF embeds a raster image. SVG uses an HTML `foreignObject` wrapper and is not a portable native-vector export. React/HTML exports remain starter placeholders, not complete interactive reproductions.
- The explanation model still produces a single visual document. Linked multi-scene explanations, comparison matrices, annotated structures, source retrieval, claim-level provenance, and broader comprehension evaluation remain future work.

No generation accuracy, learning improvement, or speed benchmark is claimed.
