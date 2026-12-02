import React, { useState } from 'react';
import type { CompoundInterestModel } from '../../types/infographic';
import { compoundSeries } from '../../utils/exploration';

const gap = (model: CompoundInterestModel) => { const points = compoundSeries(model); const last = points[points.length - 1]; return last.compound - last.simple; };
export function CompoundChallenge({ baseline, current }: { baseline: CompoundInterestModel; current: CompoundInterestModel }) {
  const [prediction, setPrediction] = useState<string | null>(null);
  const targetRate = baseline.annualRate <= 28 ? baseline.annualRate + 2 : baseline.annualRate - 2;
  const ready = current.annualRate === targetRate && current.years === baseline.years && current.principal === baseline.principal;
  const difference = gap(current) - gap(baseline);
  const actual = Math.abs(difference) < 1e-7 ? 'Stay the same' : difference > 0 ? 'Widen' : 'Narrow';
  return <details className="rounded-xl border border-zinc-700/70 bg-zinc-900/30 px-3 py-2 text-sm">
    <summary className="cursor-pointer font-medium text-emerald-200">Try a prediction</summary>
    <div className="mt-3 space-y-3"><p className="text-zinc-300">Set the rate to <strong>{targetRate}%</strong>, keeping {baseline.years} years and the starting amount unchanged. Will the gap between compound and simple interest widen, stay the same, or narrow?</p><div role="group" aria-label="Predict the change in the interest gap" className="flex flex-wrap gap-2">{['Widen', 'Stay the same', 'Narrow'].map(choice => <button key={choice} type="button" aria-pressed={prediction === choice} onClick={() => setPrediction(choice)} className={`rounded-lg border px-3 py-2 text-xs ${prediction === choice ? 'border-emerald-400/50 bg-emerald-500/15 text-emerald-100' : 'border-zinc-700 text-zinc-400 hover:text-white'}`}>{choice}</button>)}</div>{prediction && <p role="status" className="text-xs leading-relaxed text-zinc-300">{!ready ? `Now try it: move the rate to ${targetRate}%, and keep the other inputs at their starting settings.` : prediction === actual ? `You predicted correctly. The gap ${actual === 'Widen' ? 'widens' : actual === 'Narrow' ? 'narrows' : 'stays the same'}. Check the two lines and the extra-interest total.` : `The calculated gap ${actual === 'Widen' ? 'widens' : actual === 'Narrow' ? 'narrows' : 'stays the same'}. Compare the lines and use the year breakdown to see why.`}</p>}</div>
  </details>;
}
