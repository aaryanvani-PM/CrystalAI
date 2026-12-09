/** Short human queries; review criteria never enter the user's question. Mixed
 * regression and new subjects, not a pristine held-out learning benchmark. */
export const INTERACTION_BENCHMARK_PROMPTS=[
  ['q01-siphon','Engineering','How does a siphon work?','Changing relative liquid levels should change the visible setup; flow and gravity must be explained honestly.'],
  ['q02-thermostat','Engineering','How does a thermostat work?','Temperature or setpoint changes should alter actual heating state and feedback.'],
  ['q03-gears','Engineering','How do bicycle gears work?','Show connected gears and a meaningful gear-ratio comparison.'],
  ['q04-aperture','Engineering','How does a camera aperture work?','Aperture setting should visibly change the opening and explain the light trade-off.'],
  ['q05-parachute','Engineering','Why does a parachute slow you down?','Recognizable canopy, person and opposing forces; avoid fabricated speed forecasts.'],
  ['q06-heart','Biology','How does the heart pump blood?','Connected chambers, valves and directions; stage changes must agree with actual geometry.'],
  ['q07-stomata','Biology','How do plants exchange gases?','Recognizable leaf/stoma; opening or conditions alter a real visible aperture or route.'],
  ['q08-reflex','Biology','How does a reflex work?','Show sensory input, spinal processing and motor output without inventing clinical timing.'],
  ['q09-neuron','Biology','How does a neuron fire?','Show threshold and local propagation honestly, not a particle racing down a wire.'],
  ['q10-cdn','Software','How does a CDN work?','Cache or origin requests should use a working software experience or explicit behavior.'],
  ['q11-message-queue','Software','How does a message queue work?','Adding work and changing service capacity should change actual queued/completed counts.'],
  ['q12-failover','Software','How does a load balancer handle failures?','New requests must exclude failed backends; queued/completed/rejected work remains accounted for.'],
  ['q13-transaction','Software','What is a database transaction?','Commit/rollback or before/after states must change stored illustrative data, not only captions.'],
  ['q14-binary-search','Software','How does binary search work?','The remaining search range should actually narrow according to comparisons.'],
  ['q15-loan','Finance','How does loan interest work?','Use the trusted loan calculator and changing rate/duration; no invented repayment law.'],
  ['q16-inflation','Finance','Why does inflation reduce buying power?','Use the trusted compounding/purchasing-power calculation with illustrative assumptions.'],
  ['q17-opportunity','Finance','What is opportunity cost?','Show a constrained resource, selected use and the best forgone alternative together.'],
  ['q18-auction','Finance','How does an auction work?','Bids and allocation or successive states should visibly change; specify auction type.'],
  ['q19-eclipse','Science','How do eclipses happen?','Keep Sun, Earth and Moon geometry coherent; changing alignment changes the shadow situation.'],
  ['q20-pendulum','Science','Why does a pendulum swing?','Show fixed pivot, restoring force and motion without changing rod length or inventing arbitrary physics.'],
].map(([id,category,prompt,criterion])=>({id,category,prompt,mustShow:[criterion],redFlags:['Only captions or decorative highlighting change.','Unsupported real-world quantitative claims.'],source:'',}));
