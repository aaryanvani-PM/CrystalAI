import React, { useEffect, useState } from 'react';
import type { MinimalInfographicData } from '../types/infographic';
import { getExploration } from '../utils/exploration';
import { FlowDiagramCard } from './cards/FlowDiagramCard';
import { PipelineStepperCard } from './cards/PipelineStepperCard';
import { ScenarioAreaCard } from './cards/ScenarioAreaCard';
import { DynamicSliderScheduleCard } from './cards/DynamicSliderScheduleCard';

/** Keep legacy/reference diagrams available without rendering a second default lesson. */
export function OptionalMechanism({ data, isFullscreen }: { data: MinimalInfographicData; isFullscreen: boolean }) {
  const hasExperiment = Boolean(getExploration(data));
  const [expanded, setExpanded] = useState(!hasExperiment);
  useEffect(() => { setExpanded(!hasExperiment); }, [data.id, hasExperiment]);
  const hasReference = Boolean(data.flowConfig || data.pipelineConfig || data.switcherConfig || data.sliderConfig);
  if (!hasReference) return null;
  const render = () => {
    if (data.cardType === 'scenario-area' && data.switcherConfig) return <ScenarioAreaCard data={data} />;
    if (data.cardType === 'dynamic-slider-schedule' && data.sliderConfig) return <DynamicSliderScheduleCard data={data} />;
    if (data.pipelineConfig && data.cardType === 'stepper-pipeline') return <PipelineStepperCard data={data} />;
    if (data.flowConfig) return <FlowDiagramCard data={data} isFullscreen={isFullscreen} />;
    return null;
  };
  return <details open={expanded} onToggle={event => setExpanded(event.currentTarget.open)} aria-label="Optional process reference" className="border-t border-zinc-800 pt-4">
    <summary className="cursor-pointer text-sm font-medium text-zinc-400 hover:text-zinc-200">{hasExperiment ? 'Optional: see the original process diagram' : 'Process diagram'}</summary>
    {expanded && <div className="mt-4 space-y-3">{hasExperiment && <p className="text-xs text-zinc-500">Reference for the original example. Use the experiment above to explore changed inputs.</p>}{render()}</div>}
  </details>;
}
