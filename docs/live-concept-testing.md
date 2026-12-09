# Live unfamiliar-concept checks

Session: 8–9 December 2026. Provider: OpenAI, `gpt-6-luna`, reasoning disabled, output cap 8192 tokens. Tests used the normal prompt field and Visualize button in the running existing app. The exact user-facing prompts below were entered without visualization instructions. These topics were absent from the bundled sample titles and original prompts. No topic was added to the sample catalog to make these checks succeed.

## First pass

Six of eight questions generated lessons; tides and the motor timed out. Working controls did not automatically count as a quality pass: opportunity cost used generic actor boxes, refrigerator/bread labels had poor contrast, and a later tides attempt drew the ocean's major axis perpendicular to the Earth–Moon direction despite its caption. Further motor attempts exposed malformed nested JSON and an overlong example field. These failures motivated general architecture and rendering fixes, not canned topic responses.

## Final-format observations

Every row below generated a validated lesson and had its controls exercised after the final transport/schema changes. This is a small manual check, not a reliability benchmark or scientific certification. Earlier failures and retries are not erased by these later successes.

| Exact one-line prompt | Generated experience | Interaction checked |
| --- | --- | --- |
| How does a refrigerator work? | Fridge compartment, inside/outside coils and compressor in an SVG illustration | Running/paused changes machinery and heat-flow marks; paused labels remain opaque with a contrasting halo. |
| Why do tides happen? | Earth, Moon, ocean outline and a moving coastal town | Town moves between near-side high water, between-bulge water and far-side high water. Latest frame aligns the ocean outline with the Moon. Assumptions disclose schematic scale and omitted Sun, continents and depths. |
| How does DNS work? | A network of browser, resolver, root, .com, domain server and website | Three lookup stages change the active request/answer connections and participating actors. A network diagram fits this subject. |
| How does binary search work? | Sorted number marks and shrinking highlighted search range | Step through middle comparisons to the target. Final example searched for 23 in eight sorted values. This replays authored stages; it is not an editable algorithm executor. |
| What is opportunity cost? | A wallet, book and lunch with a fixed $20 choice | Buying lunch versus a book swaps chosen and forgone alternatives. Final example uses money, not invented utility points or person-to-option arrows. |
| How does supply and demand work? | A schematic market chart with authored quantities at three prices | $2: demand 8/supply 4; $4: 6/6; $6: 4/8. Price selection changes marks and captions. This is an illustrative comparison, not a computed market forecast. |
| How does an electric motor work? | Fixed magnets, a rotor coil, magnetic ends and current/rotation arrows | Two states switch the coil's magnetic ends and explanation. Qualitative teaching diagram only; detailed force and direction consistency remains a subject-matter review item. |
| Why does bread rise? | Dough and trapped gas bubbles | Just mixed/after resting changes dough geometry and bubbles. Explains yeast fermentation in a simplified wheat-dough example. |

## General fixes

- Native structured model objects for OpenAI, replacing the compact nested-JSON string for that provider. Other provider formats remain supported.
- Shape-specific SVG schemas to reduce irrelevant null fields, and provider-enforced declared text limits.
- Optional-field normalization handles both model-kind and vector-type discriminators, then existing runtime validation runs unchanged.
- A single model can use up to 40 seconds within the existing 50-second generation deadline. Multi-model failover retains its 20-second attempt budget.
- Labels receive a contrasting outline and stay opaque when a scene is faded; deliberately hidden labels remain hidden.
- Planning guidance asks for concrete resource trade-offs, stable framing, high contrast and a coordinate-versus-caption consistency check. Removed conflicting advice that sent physical concepts back to icon networks.
- Test fixtures are isolated from the developer's real provider settings and cannot make an unmocked paid call.

## Verification and limits

99 automated tests pass; TypeScript and production build pass. The existing bundle-size warning remains. The browser checks used real provider calls; automated tests use simulated responses. Controls, shape changes and readable labels were inspected in the running UI. Exact billed usage was not recorded, so this report does not give a measured dollar cost or exact response-time average.

Safe data and correct science are different checks. The runtime rejects executable SVG fields, unsupported formulas, invalid structures, refusals, truncation and malformed data; it cannot certify arbitrary scientific claims, spatial relationships or every label placement. Generated illustrations still have variable composition and occasional label crowding. Keep human review before sharing scientific examples publicly. The observed tides alignment error is a concrete reason for this limit, even though the later retry improved it.

Reference checks used [NOAA's tide explanation](https://www.noaa.gov/education/resource-collections/ocean-coasts/tides), [NASA's tide overview](https://science.nasa.gov/moon/tides/) and the [DOE electrical science handbook](https://www.energy.gov/sites/default/files/2026-04/DOE-HDBK-1011-92_VOL4.pdf). This is not an expert audit of generated diagrams.
