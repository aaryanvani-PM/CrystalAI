# Cross-concept architecture and quality audit

Reviewed 9 December 2026. The engine screenshots are a benchmark for the whole product, not a request for an engine-only template.

## Findings

The old generator required a single visual and the general illustration renderer only switched among authored pictures. Richer buttons did not supply continuous causal relationships or cover the surrounding system. Functioning controls and valid JSON did not establish teaching quality.

The new pipeline separates planning from drawing. It identifies essential relationships, a learner action and evidence, chooses a primary toolkit, and plans up to two complementary views. Drawing is restricted to the selected model families; output must preserve the planned views. Simple concepts need no extra view. Existing saved content remains compatible.

The simulation toolkit is generic: an ordered, bounded numeric graph drives shared SVG geometry, controls, playback, readouts and optional charts. Fixed-distance, equality and sum constraints can express rigid links and conserved quantities. A trusted inline slider-crank operation covers a family of mechanisms, with no engine keyword routing or canned engine lesson. All generated content remains declarative data. A single targeted batch repair can fix all flagged explorations within the shared request deadline; it cannot replace continuous motion with snapshots.

## What was tested

115 automated tests pass, with TypeScript and production build checks. Tests use mocked providers, not paid calls. Coverage includes 721 slider-crank positions preserving crank radius/rod length/shared joints, a second oscillation model using the same evaluator, graph/reference/arity/range validation, constraints, unsafe data, undefined arithmetic, visible scale, playback, plot/scene consistency, complementary view persistence/sharing, targeted repair and separate planning with capability enforcement. The existing large bundle warning remains.

Live browser checks used the exact short questions below with the configured OpenAI Luna model. The development process had failures and repeated attempts; this is not a first-attempt reliability benchmark.

| Question | Observation |
| --- | --- |
| How does a car engine work? | Early attempts failed limits/validation, chose static pictures, or produced incorrect linkage maths. After the separate planner, the final run produced continuous crank/piston motion with a distinct gas/drivetrain context view. Checked 0 and 180 degrees (travel 0 and 110 drawing units), intermediate scrubbing, and the context condition switch. Geometry still needs visual/domain review; some cylinder/valve depiction and wording remain weak. |
| How does a pendulum work? | Early output had a severe scale error; later output still selected snapshots. After separate planning, the final run produced continuous phase/starting-angle controls and a separate gravity/support view. At phase90 the bob angle was0. The prediction exercise changed starting angle30 to50 and revealed reflection. Playback is an illustrative relationship, not a measured nonlinear pendulum solver. |
| How does a bank loan work? | Before the separate planner was enabled, selected the amortization calculator. At12000 USD,6%,3 years, payment365.06 USD; changing rate to0 produced333.33 USD and0 interest. Local controls worked. |
| How does a load balancer work? | Before the separate planner, generated a simulation, but selecting server3 unavailable hid all server bodies/routes. Failed semantic quality despite valid geometry. This case needs a fresh post-planner audit and better domain checks. |
| How do vaccines work? | Before separate planning, generated a two-condition immune-memory illustration with inspectable parts. State switching worked. Subtitle ended mid-sentence; wording failed polish. This is not clinical guidance or a validated immune simulation. |

OpenAI reasoning was previously disabled. Default reasoning is now low and configurable, with a12288 output-token cap. This can use more time/tokens than the previous none/8192 configuration. Fresh lessons normally make a planning and a rendering request; an eligible repair adds one. The initial50-second total deadline was subsequently raised to120 seconds after live boat-engine requests hit the40-second render cutoff; planning/rendering/repair remain bounded and the browser does not automatically repeat explicit provider timeouts. No interaction with an already loaded lesson calls the AI.

## Limits and next evaluation

- This is a more expressive architecture, not proof of ChatGPT parity or better comprehension.
- Declared constraints only verify what is expressed. Range sampling is not a mathematical proof across every setting; runtime guards catch undefined frames. A valid numeric graph can still encode the wrong science or software rule.
- Fixed geometry cannot express every mechanism; no path morphing, arbitrary algorithms, generated component code, live network simulation or general physics solver is enabled.
- Label collision, enclosure/alignment, full causal coverage and concise complete wording still need stronger review. Planner instructions target short complete sentences; the UI derives simulation/illustration instructions from real controls to avoid promising unsupported direct dragging. That wording change is code-verified, not a fresh live reliability study.
- New lessons gain the new generation pipeline. Existing saved pictures do not turn into continuous simulations automatically.
- Simulation state and practice notes are local to the mounted view. Saving/sharing preserves content and defaults, not a running session.
- Next quality gates should inspect actual rendered states, verify claims against domain references, and exercise every control for the effect it promises. A model reviewing its own output is not factual certification.
- Compare Crystal and a fixed ChatGPT baseline on held-out short prompts across categories, with blinded reviews of correctness, causal visibility, meaningful interaction and layout. Then measure learners' prediction, explanation, delayed recall and transfer. Do not assign an objective quality score without that evaluation.

Reference for the four-stroke context: [NASA Glenn's ideal engine analysis](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/engine-thermodynamic-analysis/). Geometry is additionally checked by rigid-link invariants, independently of the AI's descriptions.

## API reliability follow-up

Boat-engine requests exposed two separate issues: rendering hit the former40-second cutoff, and a repair of the primary simulation left an independently invalid supporting view unchanged. Generation now has a120-second combined budget (planning20, single-model rendering90, batch repair up to45, all limited by remaining time); the browser waits130 seconds. Explicit provider timeout responses are not automatically retried. One repair request now includes every flagged exploration, rejects missing/duplicate/unexpected targets, preserves valid views, and fully validates the repaired lesson.118 mocked tests pass, including timeout coordination, no duplicate paid request after explicit timeout, and multi-view repair.

A subsequent boat-engine check completed both generation and repair in73.8 seconds but was rejected solely for a stale SVG authoring coordinate (piston.y66 versus computed75). Calculated bindings are now authoritative: validated simulation defaults are canonicalized locally from the same safe evaluator that renders them. This avoids a needless paid repair/rejection without weakening range, finite-value, visible-change, constraint or code-execution guards.

After the timeout, batch-repair and safe-default normalization fixes, a fresh one-line “How does a boat engine work?” request returned HTTP200 in47.846 seconds, with provider=openai, model=gpt-6-luna, a simulation and one supporting view. This verifies the request path and app validation on that attempt, not factual certification or a reliability benchmark.

## Visual composition follow-up

The subsequent reusable SVG-object, attachment, spatial-planning and picture-first UI changes have129 passing tests. Live short-prompt checks still exposed semantic diagram failures and variable latency; they do not establish parity or a speed gain. See [the visual composition assessment](visual-composition.md) for the full changes, attempts, actual timings and release gaps. Its saved-scene compatibility caveat supersedes the earlier general compatibility statement for invalid simulation geometry.

## Model comparison and compact-generation follow-up

A later57-attempt development comparison tested three models and a single-request semantic compiler. Compact Terra returned12/12 structurally valid lessons with a19.94-second median, but rendered review still found important visual and interaction weaknesses. Native-tool and streamed-preview changes then received separate regression and production smoke checks. See [the model comparison](model-comparison.md) for complete counts, costs, failures, code-version caveats and limits. This supersedes earlier timing observations as the latest sample; it does not establish parity or learner benefit.
