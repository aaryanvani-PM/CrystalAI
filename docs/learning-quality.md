# Visual and learning quality assessment

9 December 2026. This is an engineering inspection of the user-provided refrigerator screenshot, the existing Crystal implementation, the referenced poker chat, and observed browser behavior. It is not a learner study, an independent model benchmark, or a claim that Crystal improves retention over ChatGPT.

## Assessment

Before this upgrade, the refrigerator was a recognizable picture with preset state changes. It lagged behind the bespoke poker lesson in teaching depth: poker connected a decision to an actual pot, stacks, required equity, expected value and decision-specific reasoning. The refrigerator picture had crowded or clipped labels, excessively outlined typography, weak visual hierarchy, and limited opportunities to make and test a prediction. A successful render and functioning buttons were insufficient evidence of educational quality.

Crystal's strongest experiences currently use trusted local engines (compound interest, queue behavior, poker accounting, amortization and dice). Arbitrary illustrations are authored comparisons, with more variation in conceptual accuracy, composition and interaction depth. An attractive SVG is not evidence that its scientific relationships are correct. The observed tides alignment error in the earlier live checks demonstrates that limitation.

| Criterion | Evidence available | Assessment |
| --- | --- | --- |
| Recognizable domain objects | Fridge, cards, queue workers, dough and gear drawings | Present, variable visual polish |
| Legibility and composition | Original refrigerator labels crowded edges and used heavy outlines | Needed improvement; new bounded annotation layout helps |
| Meaningful input consequences | Exact calculations in trusted engines; condition snapshots in illustrations | Stronger in existing engines, shallower in arbitrary diagrams |
| Guided reasoning and feedback | Bespoke poker decisions versus general state captions | Broad learning flow was missing |
| Accuracy | Software validation and tested arithmetic, plus limited manual content inspection | Structural correctness is tested; arbitrary science remains unverified |
| Learning transfer and retention | No controlled novice study for Crystal or its comparison answer | Unknown; no superiority claim supported |

## Implemented in this iteration

The illustration toolkit now has Explore, Compare conditions, and Predict & test modes. These apply to every existing and newly generated illustration across categories; no topic-name routing selects these behaviors. Existing numeric engines and poker keep their specialized controls.

- Layout labels separately from domain geometry: wrapping, canvas clamping and a bounded collision search. Moving a label never moves a scientific object. Subtle leader lines preserve its attachment when displaced. Contrast follows underlying simple shapes and opacity instead of trusting authored label colors. Heavy outlined text was removed. Dense scenes and complex path backgrounds can still need review.
- Compare two independently selected conditions in the same coordinate frame, side by side on larger displays and stacked on small displays.
- Previous/next, play/pause and reset for authored stages. Playback starts only on request and stops at the final condition. This is not presented as a continuous physical simulation.
- Optional inspectable parts link explanations to validated mark IDs. New generated illustrations request this metadata. Named diagram parts and equivalent HTML controls support keyboard use; highlighting does not change the scientific geometry. Missing references and executable fields are rejected.
- Predict, keep the prediction, test a different condition, compare evidence, explain the mechanism, and consider a new case. Generated exercises can specify concept-relevant prompts; old lessons receive a neutral reflective exercise. An AI-authored answer key is not used to grade a learner. Notes remain in view memory and survive mode changes, but are not persisted across refresh.

## Verification

104 automated tests pass. They include legacy compatibility, bounded label layout, preservation of text, contrast against simple surfaces, invalid part/practice references, escaped text and safe rendering. TypeScript and production build checks pass; the existing bundle-size warning remains.

Browser checks exercised comparison and the full prediction/reflection path on the existing photosynthesis illustration. Fresh normal one-line prompts, “How does a refrigerator work?” and “How does a bicycle gear work?”, produced lessons with inspectable components and specific prediction questions. The fridge had three authored stages and four inspectable parts. The gear example compared 40/20 and 40/40 tooth combinations, showing two and one wheel turns respectively. Keyboard inspection, playback completion, condition selection and prediction preservation across mode changes were checked. At 390px viewport width, comparison figures stacked at 292px and the document width was 384px: no horizontal page overflow was observed.

These checks establish functionality and observed presentation improvements, not measured learning gains or comprehensive factual verification. The new refrigerator still simplifies its cycle; it should not be mistaken for a complete thermodynamic model. Arbitrary topics do not acquire a numerical simulation merely because the learner can inspect parts and compare authored conditions.

## Next product priorities

1. Select interactions from the relationship being taught: vary quantities, make a decision, trace a process, build/debug a system, manipulate spatial constraints, or compare evidence. Use richer verified engines for mechanisms that require continuous quantities or executable rules.
2. Give each lesson a concrete learning objective, a meaningful action, an observable consequence and a task requiring the learner to apply the mechanism to a new situation. Add misconception-specific feedback only where the answer can be checked reliably.
3. Add content and spatial review of generated diagrams, independently of schema validation. Expand the held-out set across subjects and record first-attempt failures, costs and latency.
4. Evaluate against a strong generic LLM answer using equal prompts, equal study time and novice learners. Counterbalance which interface is seen first. Test predictions on unseen variants, explanatory correctness, time to a correct answer and retention the next day. Grade explanations against an independently prepared rubric, ideally blind to interface. Include failed generations and misconceptions. A small pilot can reveal problems; it cannot establish a universal “learn anything” claim.

A defensible product promise should follow those results. Crystal can aim to make the learner act, observe and explain with less prompting effort; current evidence does not establish that it teaches every concept better than a general LLM.

## Research basis and limits

The IES practice guide recommends combining graphics with verbal descriptions, alternating worked examples with problems, and using retrieval practice: https://ies.ed.gov/ncee/wwc/PracticeGuide/1. The Freeman et al. meta-analysis covers active learning in undergraduate STEM classrooms: https://pubmed.ncbi.nlm.nih.gov/24821756/. Those findings motivate design and evaluation; their effect sizes must not be transferred to Crystal without a study of this product.
