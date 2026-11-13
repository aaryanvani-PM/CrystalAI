# CrystalAI

**Turn a prompt into an editable interactive infographic for explaining a concept, comparing scenarios, or walking through a system.**

The interface is branded **VisualizerAI**. This repository contains the React editor, three card renderers, an Express API, and optional server-side Gemini generation.

[Try the deployed prototype](https://visualizerai.ai.studio/) · [Card schema](src/types/infographic.ts) · [Generation API](server.ts)

**Status:** Portfolio prototype built in Google AI Studio. Samples and fallback templates are illustrative. Generated numbers and explanations need source checking before being presented as evidence.

## The product question

How can a product manager turn a complex explanation into something a reader can explore? CrystalAI uses a structured card schema so generated content can be rendered, edited, and exported through a consistent interface.

## Explore the workflow

1. Open the default architecture sample or choose a card from the template gallery.
2. Explore one of three card types: **scenario comparison** with switchable charts, **adjustable schedule** with a slider, or **pipeline walkthrough** with architecture steps.
3. Open the live editor, change the title or displayed data, and inspect the result. The current card and prompt are saved in this browser.
4. With Gemini configured, try: “Explain a support RAG pipeline with retrieval, generation, and human escalation. Label all numbers as illustrative.” Review generated labels and values.
5. Export JSON to retain the structured content, or PNG/PDF for a presentation. Sharing creates a snapshot on the same server.

## What is real and what is illustrative

| Capability | Current behavior and limits |
| --- | --- |
| Gemini generation | The server calls Gemini and parses JSON into a card configuration. Model availability and quota determine success. |
| Fallbacks | If all model attempts fail, a keyword-matched template is returned with synthetic figures. The response has no reliable live-versus-fallback flag; a successful-looking card is not proof of AI generation. |
| Data provenance | Samples, fallback figures, and generated metrics are not verified measurements. There is no source retrieval, fact-checking, or real analytics dataset connection. Architecture names and scale figures in examples are illustrative. |
| Interactive cards | Actual React renderers for `scenario-area`, `dynamic-slider-schedule`, and `stepper-pipeline`. Controls operate on supplied configuration; these are not validated domain simulations. |
| Editing and saving | Current card/prompt persist in browser `localStorage`. Server project CRUD endpoints exist, but the main UI does not offer a complete server-project management flow. |
| Share links | Snapshots saved to `.data/shares.json`, loaded via `?share=...` on the same host. No live collaboration, account-based access, or managed cloud storage. Anyone with the link can read the snapshot. |
| PNG / PDF | Browser exports via html2canvas and jsPDF. PDF embeds a raster image; fidelity depends on browser/CSS support. |
| SVG | HTML `foreignObject` wrapper, rather than a fully portable native-vector chart. |
| React / HTML | Starter snippets with title, subtitle, and a card-type placeholder; they do not reproduce the full interactive renderer. React output assumes Tailwind styling. |

## Architecture

```mermaid
flowchart TD
    P[Prompt or refinement] --> U[React editor]
    U --> A[Express generation endpoint]
    A --> G[Gemini model attempts]
    G -->|Parsed JSON| C[Card configuration]
    G -->|All attempts fail| F[Keyword-matched template]
    F --> C
    C --> R[Three React card renderers]
    R --> U
    U <--> L[Browser localStorage]
    U --> E[Browser exports]
    U --> S[Share API]
    S --> J[Local JSON file]
    J --> V[Shared snapshot on same host]
```

**Stack:** React, TypeScript, Vite, Tailwind CSS, Express, `@google/genai`, html2canvas, and jsPDF. Generated JSON receives lightweight parsing/normalization, rather than comprehensive schema validation.

| Endpoint | Purpose |
| --- | --- |
| `POST /api/infographic/generate` | Generate with `{ prompt }` or refine with `{ currentData, editInstruction }`. |
| `GET /api/projects` | Read projects from the local server file. |
| `POST /api/projects` | Create or update using `{ project }`. |
| `DELETE /api/projects/:id` | Remove a project. |
| `POST /api/share` | Save `{ data }` as a share snapshot. |
| `GET /api/share/:shareId` | Retrieve a snapshot. |

## Run locally

Checked with Node.js 24 and npm 11. A plain npm install currently hits a Vite/esbuild peer conflict; the temporary workaround below preserves the dependency files. TypeScript and the frontend build passed with it.

```bash
git clone https://github.com/aaryanvani-PM/CrystalAI.git
cd CrystalAI
npm install --legacy-peer-deps --package-lock=false
npm run dev
```

Open `http://localhost:3000` to explore the samples. For live generation, copy `.env.example` to `.env`, replace `MY_GEMINI_API_KEY` with your key, and restart. Live calls use your provider quota.

The server creates `.data/` for project/share files. Keep `.env` and `.data/` out of commits; `.data/` is not currently covered by the ignore rules. Use sample content when exploring share links.

The Gemini client is constructed at startup and logs missing-key warnings when no key is set. In the checked setup, the sample UI still starts and generation falls back to templates. There is no explicit offline-mode flag. For a **frontend-only sample preview**, use `npx vite --port 3000`; generation and sharing APIs will be unavailable.

```bash
npm run lint    # TypeScript check
npm run build   # Frontend bundle
```

`npm run preview` serves frontend assets only. For the built full app, use `NODE_ENV=production npx tsx server.ts` after building, consistent with the development runner. The existing `npm start` uses `node server.ts` and depends on Node's TypeScript/module support.

## Prototype boundaries and next steps

The server uses local JSON files, synchronous writes, minimal validation, and no authentication, per-user isolation, or generation rate limit. Public deployment needs those controls and persistent storage; multiple replicas or ephemeral disks can lose or diverge share data.

Next work: repair the dependency manifest/lockfile, label fallback output, distinguish sourced data from generated examples, validate the card schema, and test export fidelity across browsers. No generation-speed, accuracy, adoption, or time-saved benchmark is claimed.

Start with [`server.ts`](server.ts), [card renderers](src/components/cards), [`storage.ts`](src/utils/storage.ts), [`exportHelpers.ts`](src/utils/exportHelpers.ts), and [`codeGenerators.ts`](src/utils/codeGenerators.ts).
