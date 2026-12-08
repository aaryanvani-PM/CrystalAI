import type { PokerDecisionModel } from '../types/infographic';

export type PokerStage = 'flop' | 'turn' | 'river' | 'complete';
export interface PokerState {
  stage: PokerStage; pot: number; playerStack: number; opponentStack: number;
  toCall: number; history: string[]; decision?: { action: 'call' | 'fold'; equity: number; ev: number };
}
export type PokerAction = { type: 'bet'; amount: number } | { type: 'call' | 'fold'; equity: number };
export const POKER_BOARD = ['K♣', '7♦', '2♠', 'J♠', '10♠'];
export const POKER_HAND = ['A♠', 'A♥'];
export function startPoker(model: PokerDecisionModel): PokerState {
  return { stage: 'flop', pot: model.initialPot, playerStack: model.startingStack, opponentStack: model.startingStack, toCall: 0, history: ['Pre-flop: you raised with Aces; one opponent called. Opponent checks the flop.'] };
}
/** Incremental EV, relative to folding now. Pot already includes the opponent's bet.
 * Win probability is an estimate; ignores ties, rake and future betting.
 */
export function pokerOdds(pot: number, call: number, equity: number) {
  if (![pot, call, equity].every(Number.isFinite) || pot <= 0 || call <= 0 || call > pot || equity < 0 || equity > 100) throw new Error('Invalid pot, call or probability.');
  return { requiredEquity: call / (pot + call) * 100, ev: equity / 100 * pot - (1 - equity / 100) * call, finalPot: pot + call };
}
export function advancePoker(state: PokerState, action: PokerAction, model: PokerDecisionModel): PokerState {
  if (state.stage === 'complete') return state;
  if (action.type === 'bet') {
    if (state.stage !== 'flop' && state.stage !== 'turn') throw new Error('A bet is unavailable here.');
    // Reserve enough chips for the scripted river bet and a full call. No partial all-ins.
    const maxBet = Math.min(state.playerStack, state.opponentStack) - model.riverBet - 1;
    if (!Number.isInteger(action.amount) || action.amount < 0 || action.amount > maxBet) throw new Error('Bet exceeds the lesson stack limit.');
    const pot = state.pot + action.amount * 2;
    const playerStack = state.playerStack - action.amount, opponentStack = state.opponentStack - action.amount;
    const round = state.stage === 'flop' ? 'Flop' : 'Turn';
    const response = action.amount ? `${round}: you bet ${action.amount}; opponent calls ${action.amount}.` : `${round}: you check; no chips move.`;
    if (state.stage === 'flop') return { ...state, stage: 'turn', pot, playerStack, opponentStack, history: [...state.history, response, 'Turn: J♠ appears. Opponent checks.'] };
    return { ...state, stage: 'river', pot: pot + model.riverBet, playerStack, opponentStack: opponentStack - model.riverBet, toCall: model.riverBet, history: [...state.history, response, `River: 10♠ appears. Opponent bets ${model.riverBet}.`] };
  }
  if (state.stage !== 'river') throw new Error('Call or fold is available only on the river.');
  const { ev } = pokerOdds(state.pot, state.toCall, action.equity);
  return { ...state, stage: 'complete', pot: state.pot + (action.type === 'call' ? state.toCall : 0), playerStack: state.playerStack - (action.type === 'call' ? state.toCall : 0), decision: { action: action.type, equity: action.equity, ev }, history: [...state.history, `You ${action.type}${action.type === 'call' ? ` ${state.toCall}` : ''}. Decision evaluated at ${action.equity}% estimated wins; no showdown is simulated.`] };
}
