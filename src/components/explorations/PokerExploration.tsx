import React, { useState } from 'react';
import type { PokerDecisionModel } from '../../types/infographic';
import { advancePoker, pokerOdds, POKER_BOARD, POKER_HAND, startPoker, type PokerAction, type PokerState } from '../../utils/poker';
import { Control, Metrics } from './Primitives';
import { LinePlot } from './LinePlot';

const chips = (n: number) => `${Number(n.toFixed(1)).toLocaleString('en')} chips`;
const percent = (n: number) => `${Number(n.toFixed(2))}%`;
const button = 'min-h-11 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-4 py-2 text-sm text-emerald-200 hover:bg-emerald-500/20 disabled:opacity-40';
function Card({ card }: { card?: string }) {
  return <span className={`inline-flex items-center justify-center w-11 h-16 sm:w-14 sm:h-20 rounded-lg border text-lg sm:text-xl font-semibold shadow-sm ${card ? /[♥♦]/.test(card) ? 'bg-zinc-100 text-rose-700 border-white' : 'bg-zinc-100 text-zinc-900 border-white' : 'bg-emerald-950 text-emerald-600 border-emerald-800'}`} aria-label={card || 'Unrevealed card'}>{card || '?'}</span>;
}
export function PokerExploration({ model }: { model: PokerDecisionModel }) {
  const [snapshots, setSnapshots] = useState<PokerState[]>(() => [startPoker(model)]);
  const state = snapshots[snapshots.length - 1];
  const [equity, setEquity] = useState(model.winProbability);
  const [bet, setBet] = useState(Math.min(50, model.startingStack - model.riverBet - 1));
  const early = state.stage === 'flop' || state.stage === 'turn';
  const maxBet = Math.min(state.playerStack, state.opponentStack) - model.riverBet - 1;
  const wager = Math.min(bet, Math.max(0, maxBet));
  const river = state.stage === 'river' || state.stage === 'complete';
  const visibleCount = state.stage === 'flop' ? 3 : state.stage === 'turn' ? 4 : 5;
  const decisionPot = state.stage === 'complete' && state.decision?.action === 'call' ? state.pot - state.toCall : state.pot;
  const odds = river ? pokerOdds(decisionPot, state.toCall, state.decision?.equity ?? equity) : null;
  const commit = (action: PokerAction) => {
    setSnapshots(previous => [...previous, advancePoker(previous[previous.length - 1], action, model)]);
    if (state.stage === 'flop') setBet(Math.min(175, state.playerStack - wager - model.riverBet - 1));
  };
  const preferable = odds && (Math.abs(odds.ev) < 1e-8 ? 'Call and fold break even' : odds.ev > 0 ? 'Calling has higher expected value' : 'Folding has higher expected value');
  return <div className="space-y-4">
    <p className="text-xs text-zinc-400">Scripted practice hand · opponent calls flop/turn bets and leads the river. Probability is your estimate, not a calculation from the cards.</p>
    <div className="rounded-[2rem] border-2 border-emerald-800 bg-emerald-950/40 p-4 sm:p-6 text-center space-y-4" aria-label="Poker table">
      <p className="text-xs text-zinc-300">Opponent · {chips(state.opponentStack)} behind</p>
      <div className="inline-flex gap-2" aria-label="Opponent cards hidden"><Card /><Card /></div>
      <p className="text-xs font-semibold tracking-widest uppercase text-emerald-300" role="status">{state.stage} · Pot {chips(state.pot)}</p>
      <div className="flex justify-center gap-1.5 sm:gap-2" aria-label="Community cards">{POKER_BOARD.map((card, i) => <Card key={card} card={i < visibleCount ? card : undefined} />)}</div>
      <div className="flex justify-center gap-2" aria-label="Your cards">{POKER_HAND.map(card => <Card key={card} card={card} />)}</div>
      <p className="text-xs text-zinc-300">You · {chips(state.playerStack)} behind · Pair of Aces</p>
    </div>
    {early && <div className="space-y-4 rounded-xl border border-emerald-500/20 p-4">
      <p className="text-sm text-zinc-300">{state.stage === 'flop' ? 'The opponent checks. Choose a value bet to seek calls from weaker hands.' : 'J♠ adds possible straight and flush draws. Compare the price your bet offers.'}</p>
      <Control label="Bet size" min={0} max={Math.max(0, maxBet)} value={wager} display={wager ? chips(wager) : 'Check'} onChange={setBet} />
      <Metrics items={[{ label: 'Pot if called', value: chips(state.pot + wager * 2) }, { label: 'Opponent equity to break even', value: wager ? percent(pokerOdds(state.pot + wager, wager, 0).requiredEquity) : 'No bet to call' }, { label: 'Cards still to come', value: String(5 - visibleCount) }]} />
      <div className="flex flex-wrap gap-2"><button type="button" className={button} onClick={() => setBet(Math.min(state.stage === 'flop' ? 50 : 175, maxBet))}>{state.stage === 'flop' ? 'Small' : 'Medium'} · {Math.min(state.stage === 'flop' ? 50 : 175, maxBet)} chips</button><button type="button" className={button} onClick={() => commit({ type: 'bet', amount: wager })}>{wager ? `Bet ${wager}` : 'Check'} → {state.stage === 'flop' ? 'Deal turn' : 'Deal river'}</button></div>
      <p className="text-xs text-zinc-500">Bets are capped to leave a full river call. Opponent responses are scripted, not a strategy recommendation.</p>
    </div>}
    {river && odds && <div className="space-y-4">
      <p className="text-sm text-zinc-300">Opponent led {chips(state.toCall)}. A completed draw or a bluff is possible. Your A♠ blocks an Ace-high flush, but does not tell you how often you win.</p>
      {state.stage === 'river' && <Control label="Estimated chance of winning" value={equity} max={100} display={percent(equity)} onChange={setEquity} />}
      <LinePlot points={Array.from({ length: 101 }, (_, x) => ({ x, values: [pokerOdds(decisionPot, state.toCall, x).ev, 0] }))} selectedIndex={Math.round(state.decision?.equity ?? equity)} onSelect={state.stage === 'river' ? setEquity : undefined} series={[{ label: 'Call EV', color: '#34d399' }, { label: 'Fold EV', color: '#fbbf24', dashed: true }]} xLabel="Estimated win probability (%)" yLabel="Expected value (chips)" formatY={chips} />
      <Metrics items={[{ label: 'Required equity', value: percent(odds.requiredEquity) }, { label: 'Expected value of calling', value: chips(odds.ev) }, { label: 'Final pot if called', value: chips(odds.finalPot) }]} />
      <p role="status" className="text-sm text-emerald-200">{preferable} at {percent(state.decision?.equity ?? equity)} estimated wins. Folding has 0 incremental EV.</p>
      {state.stage === 'river' ? <div className="flex flex-wrap gap-2"><button type="button" className={button} onClick={() => commit({ type: 'call', equity })}>Call {state.toCall}</button><button type="button" className={button} onClick={() => commit({ type: 'fold', equity })}>Fold</button></div> : <p className="text-sm text-zinc-300">You chose to {state.decision!.action}. The graph retains your decision estimate. The hand ends before showdown; the pot is unawarded. Decision quality depends on the estimate, not a single result.</p>}
      <details className="text-xs text-zinc-400"><summary className="cursor-pointer">Pot odds & expected value</summary><p className="mt-2">Call EV = p × {decisionPot} − (1 − p) × {state.toCall}. Required equity = {state.toCall} / ({decisionPot} + {state.toCall}). Ignore ties and rake. Earlier bets are sunk costs and do not enter this decision.</p></details>
    </div>}
    <ol aria-label="Decision history" className="space-y-1 list-decimal pl-5 text-xs text-zinc-400">{state.history.map((line, i) => <li key={i}>{line}</li>)}</ol>
    <div className="flex flex-wrap gap-2"><button type="button" className={button} disabled={snapshots.length === 1} onClick={() => setSnapshots(previous => previous.slice(0, -1))}>Undo decision</button><button type="button" className={button} onClick={() => { setSnapshots([startPoker(model)]); setEquity(model.winProbability); setBet(Math.min(50, model.startingStack - model.riverBet - 1)); }}>Replay hand</button></div>
  </div>;
}
