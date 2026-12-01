import React, { useEffect, useState } from 'react';
import type { MinimalInfographicData } from '../../types/infographic';
import { allocateSchedule } from '../../utils/scheduleAllocation';

/** Legacy examples are allocation illustrations, never validated domain simulations. */
export const DynamicSliderScheduleCard: React.FC<{ data: MinimalInfographicData }> = ({ data }) => {
  const config = data.sliderConfig;
  const initial = () => Math.min(config?.labels.length ?? 0, Math.max(0, Math.round(data.currentSliderValue ?? config?.defaultValue ?? 0)));
  const [count, setCount] = useState(initial);
  useEffect(() => setCount(initial()), [data.id, config]);
  if (!config) return <p className="text-zinc-400">This visual needs schedule data.</p>;
  const allocation = allocateSchedule(config.labels, config.primaryBase ?? config.liftingBase, config.accentBase ?? config.labels.map(() => 0), count);
  const names = config.seriesNames;
  const unit = names?.unit || '';
  const format = (n: number) => `${new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(n)}${unit ? ` ${unit}` : ''}`;
  return (
    <section aria-label="Illustrative allocation explorer" className="space-y-4">
      <div className="rounded-2xl bg-blue-500/5 border border-blue-400/20 p-4 space-y-2">
        <h3 className="font-semibold">Explore an illustrative allocation</h3>
        <p className="text-sm text-zinc-300 leading-relaxed">Choose how many slots receive the additional allocation shown below. This adds the supplied values; it does not predict performance, health, or an optimal setting.</p>
      </div>
      <label className="block rounded-2xl border border-zinc-800 p-4 space-y-3">
        <span className="flex justify-between gap-3 text-sm"><span>Allocated slots</span><strong>{allocation.count} of {config.labels.length}</strong></span>
        <input aria-label="Allocated slots" type="range" min={0} max={config.labels.length} step={1} value={allocation.count} onChange={e => setCount(Number(e.target.value))} className="w-full accent-blue-500" />
      </label>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div className="rounded-xl border border-zinc-800 p-4"><p className="text-xs text-zinc-400">{names?.primaryBar || 'Baseline'} total</p><p className="text-xl font-semibold mt-1">{format(allocation.baselineTotal)}</p></div>
        <div className="rounded-xl border border-zinc-800 p-4"><p className="text-xs text-zinc-400">{names?.accentBar || 'Additional allocation'} total</p><p className="text-xl font-semibold mt-1">{format(allocation.additionalTotal)}</p></div>
      </div>
      <div className="rounded-2xl border border-zinc-800 overflow-x-auto">
        <table className="w-full text-sm text-left">
          <caption className="text-left p-4 text-xs text-zinc-400">Illustrative values · Total = sum of the visible column. Allocations are spread evenly across slots.</caption>
          <thead className="bg-zinc-900 text-zinc-400"><tr><th scope="col" className="p-3">Slot</th><th scope="col" className="p-3">{names?.primaryBar || 'Baseline'}</th><th scope="col" className="p-3">{names?.accentBar || 'Additional'}</th></tr></thead>
          <tbody>{allocation.rows.map((row, i) => <tr key={i} className={`border-t border-zinc-800 ${row.active ? 'bg-blue-500/5' : ''}`}><th scope="row" className="p-3 font-medium">{row.label}</th><td className="p-3 tabular-nums">{format(row.baseline)}</td><td className="p-3 tabular-nums text-blue-300">{format(row.additional)}</td></tr>)}</tbody>
        </table>
      </div>
    </section>
  );
};
