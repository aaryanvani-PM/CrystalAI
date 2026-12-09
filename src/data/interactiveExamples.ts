import type { MinimalInfographicData, InteractiveExploration } from '../types/infographic';
import { withVisualizationPlan } from '../utils/visualizationPlan';

export const COMPOUND_EXPLORATION: InteractiveExploration = withVisualizationPlan({
  title: 'Watch interest earn interest', question: 'How do time and interest rate change the gap between simple and compound growth?',
  assumptions: ['Annual compounding at a constant illustrative rate.', 'No additional deposits, withdrawals, fees or taxes. Returns are not forecasts.'],
  example: { title: 'One deposit, two growth paths', context: 'Start with ₹100,000 at 10% annually for 30 years. Compare reinvesting interest with earning interest only on the original deposit.' },
  model: { kind: 'compound-interest', principal: 100000, annualRate: 10, years: 30, currency: 'INR' },
});
export const POKER_EXAMPLE: MinimalInfographicData = {
  id: 'sample-poker-decision', title: 'Pocket Aces: from flop to river', subtitle: 'Choose a bet, follow the response, and compare the price of calling.', cardType: 'interactive',
  basics: {
    term: 'Expected value', meaning: 'The average gain or loss if you could repeat a decision many times with the same chances.',
    terms: [{ term: 'Pot odds', meaning: 'The price of calling compared with the total pot after your call.' }, { term: 'Equity', meaning: 'Your estimated share of wins here; this lesson ignores ties.' }],
    miniExample: { before: 'A 600-chip pot before the river bet.', change: 'The opponent bets 300; calling costs 300.', after: 'The final pot would be 1,200, so calling breaks even at 25% wins.' },
    distinction: 'A profitable decision can lose once. This is scripted play-money practice, not optimal poker strategy.',
  },
  explanation: { learningGoal: 'Separate decision quality from a single outcome.', takeaway: 'Compare the price of calling with your estimated chance of winning.', assumptions: ['Heads-up, equal stacks, no ties or rake.', 'Opponent calls flop and turn bets, then bets the river.'] },
  exploration: withVisualizationPlan({
    title: 'Play the decision, inspect the math', question: 'How do earlier bets and estimated win probability affect a river call?',
    assumptions: ['Scripted opponent calls flop and turn, then bets 300 on the river.', 'A♠ A♥ on K♣ 7♦ 2♠ / J♠ / 10♠. No random dealing or hand evaluation.', 'Win probability is an adjustable estimate; ties and rake are ignored.', 'Flop starts with 150 in the pot and 940 behind each player. The pot is unawarded at lesson end.'],
    example: { title: 'Small flop, medium turn', context: 'Bet 50 on the flop and 175 on the turn. The river pot reaches 900 after the opponent bets 300. Compare calling with folding.' },
    model: { kind: 'poker-decision', initialPot: 150, startingStack: 940, riverBet: 300, winProbability: 30 },
  }),
  generationInfo: { origin: 'sample', numbers: 'illustrative' }, originalPrompt: 'Teach me poker pot odds and expected value from flop to river.', createdAt: 1796745600000, updatedAt: 1796745600000,
};

export const SYSTEM_DESIGN_EXAMPLE: MinimalInfographicData = {
  id: 'sample-system-queue', title: 'Where does a request backlog come from?', subtitle: 'Change arrivals and server capacity, then watch the queue evolve.', cardType: 'interactive',
  basics: { term: 'Queue', meaning: 'Work waiting because it has arrived faster than it can be served.', terms: [{ term: 'Throughput', meaning: 'The number of items served during an interval.' }], miniExample: { before: '12 requests arrive each tick.', change: 'Two servers each serve 4 requests per tick.', after: '4 more requests wait after every tick until the buffer fills.' } },
  exploration: withVisualizationPlan({
    title: 'Scale capacity, inspect the backlog', question: 'When do extra workers drain a queue, and when does a finite buffer reject new work?',
    assumptions: ['Illustrative request counts per abstract tick, not measured production traffic.', 'Identical independent servers; uniform arrivals; arrivals are served before overflow is rejected.', 'No network, cache, retry, latency or cost prediction. Controls affect future ticks.'],
    example: { title: 'A small service under load', context: '12 requests arrive per tick; two servers each serve 4, with room for 40 waiting requests. Add a server and inspect the change.' },
    model: { kind: 'queue', sourceLabel: 'Clients', workerLabel: 'Server', unit: 'requests', arrivalsPerTick: 12, servicePerWorker: 4, workers: 2, bufferCapacity: 40 },
  }),
  explanation: { learningGoal: 'Relate arrivals, throughput and finite waiting capacity.', takeaway: 'Capacity above arrival rate can drain a backlog; equal capacity only keeps pace.', assumptions: ['A bounded discrete flow illustration, not a production performance model.'] },
  generationInfo: { origin: 'sample', numbers: 'illustrative' }, originalPrompt: 'Explain system design queues, throughput and horizontal server scaling.', createdAt: 1796745600000, updatedAt: 1796745600000,
};
