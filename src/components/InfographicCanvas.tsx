import React, { useState, useEffect } from 'react';
import { MinimalInfographicData } from '../types/infographic';
import { ScenarioAreaCard } from './cards/ScenarioAreaCard';
import { DynamicSliderScheduleCard } from './cards/DynamicSliderScheduleCard';
import { PipelineStepperCard } from './cards/PipelineStepperCard';
import { FlowDiagramCard } from './cards/FlowDiagramCard';
import { ConceptBasics } from './ConceptBasics';
import { ExplorationPanel } from './ExplorationPanel';
import { SectionHeading } from './SectionHeading';
import { getExploration, modelInsight } from '../utils/exploration';
import {
  Sliders,
  Share2,
  Download,
  CheckCircle2,
  RotateCcw,
  Maximize2,
  Minimize2,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react';

interface Props {
  data: MinimalInfographicData;
  saveStatus?: 'saving' | 'saved' | 'error';
  onUndo?: () => void;
  domainInfo?: { emoji: string; category: string };
  onOpenEditor?: () => void;
  onOpenShare?: () => void;
  onOpenExport?: () => void;
  onReset?: () => void;
  onExplainBasics?: (signal: AbortSignal) => Promise<void>;
  onAddExploration?: (signal: AbortSignal) => Promise<void>;
}

export const InfographicCanvas: React.FC<Props> = ({
  data,
  saveStatus = 'saving',
  onUndo,
  domainInfo,
  onOpenEditor,
  onOpenShare,
  onOpenExport,
  onReset,
  onExplainBasics,
  onAddExploration,
}) => {
  const [zoom, setZoom] = useState(1);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Esc key listener to exit fullscreen
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isFullscreen]);

  // Lock body scroll in fullscreen
  useEffect(() => {
    if (isFullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isFullscreen]);

  const handleZoomIn = () => {
    setZoom((prev) => Math.min(Number((prev + 0.15).toFixed(2)), 1.75));
  };

  const handleZoomOut = () => {
    setZoom((prev) => Math.max(Number((prev - 0.15).toFixed(2)), 0.65));
  };

  const handleResetZoom = () => {
    setZoom(1);
  };

  const renderCardContent = () => (
    <div
      id="infographic-export-card"
      className="w-full min-w-0 max-w-full rounded-2xl sm:rounded-3xl bg-[#111113] border border-zinc-800/90 p-4 sm:p-6 lg:p-8 shadow-2xl flex flex-col gap-4 sm:gap-5 text-white font-sans relative"
    >
      {/* Title, Subtitle & In-Card Contextual Action Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 sm:gap-4 min-w-0">
        <div className="flex flex-col gap-1 flex-1 min-w-0">
          {domainInfo && (
            <div className="text-xs text-zinc-400 font-medium">
              {domainInfo.category}
            </div>
          )}

          <h2 className="text-xl sm:text-2xl lg:text-[26px] font-bold tracking-tight text-white leading-tight">
            {data.title}
          </h2>
          {data.subtitle && (
            <p className="text-xs sm:text-sm text-zinc-400 font-normal leading-relaxed">
              {data.subtitle}
            </p>
          )}
        </div>

        {/* Action buttons inside the card (excluded from PNG/PDF export) */}
        <div
          data-html2canvas-ignore="true"
          className="flex items-center gap-2 shrink-0 self-start pt-0.5 flex-wrap max-w-full"
        >
          {/* Zoom Controls */}
          <div
            className="hidden sm:flex items-center gap-1 bg-[#161619] border border-zinc-800 rounded-xl px-1.5 py-1 text-xs text-zinc-300 shadow-xs"
            title="Adjust canvas zoom level"
          >
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 0.65}
              className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              title="Zoom Out (-15%)"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <button
              type="button"
              onClick={handleResetZoom}
              className="px-1.5 py-0.5 text-[11px] font-mono font-semibold text-zinc-300 hover:text-white rounded hover:bg-zinc-800 transition-colors cursor-pointer"
              title="Reset Zoom to 100%"
            >
              {Math.round(zoom * 100)}%
            </button>
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= 1.75}
              className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
              title="Zoom In (+15%)"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Fullscreen Maximize Toggle */}
          <button
            type="button"
            onClick={() => setIsFullscreen(true)}
            className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl border border-zinc-800 bg-[#161619] hover:bg-zinc-800 text-zinc-300 hover:text-white text-xs font-medium transition-colors cursor-pointer shadow-xs"
            title="Maximize to Fullscreen Theater Mode"
          >
            <Maximize2 className="w-3.5 h-3.5 text-zinc-400" />
            <span className="hidden sm:inline">Maximize</span>
          </button>

          {/* Saved locally status */}
          <div
            className="hidden md:flex items-center gap-1.5 text-[11px] text-zinc-400 bg-zinc-900/80 border border-zinc-800/80 px-2.5 py-1.5 rounded-xl shadow-xs"
            title="Your work is automatically saved in browser local storage and preserved on page refresh"
          >
            <CheckCircle2 className="w-3 h-3 text-emerald-400 shrink-0" />
            <span>{saveStatus === 'saved' ? 'Saved on this device' : saveStatus === 'error' ? 'Could not save' : 'Saving…'}</span>
          </div>

          {onUndo && <button type="button" onClick={onUndo} className="px-3 py-1.5 text-xs rounded-xl border border-zinc-700 hover:bg-zinc-800">Undo</button>}
          {/* Reset button */}
          {onReset && (
            <button
              type="button"
              onClick={onReset}
              className="text-[11px] text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer flex items-center gap-1 px-2.5 py-1.5 rounded-xl border border-zinc-800 bg-[#161619] hover:bg-zinc-800"
              title="Reset to default template"
            >
              <RotateCcw className="w-3 h-3 text-zinc-400" />
              <span className="hidden sm:inline">Reset</span>
            </button>
          )}

          {onOpenEditor && (
            <button
              type="button"
              data-tour="tour-editor"
              onClick={onOpenEditor}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-800 bg-[#18181d] hover:bg-zinc-800 text-zinc-200 hover:text-white text-xs font-medium transition-colors cursor-pointer shadow-xs"
              title="Edit infographic specs & data"
            >
              <Sliders className="w-3.5 h-3.5 text-zinc-400" />
              <span>Edit</span>
            </button>
          )}

          {onOpenShare && (
            <button
              type="button"
              onClick={onOpenShare}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-zinc-800 bg-[#18181d] hover:bg-zinc-800 text-zinc-200 hover:text-white text-xs font-medium transition-colors cursor-pointer shadow-xs"
              title="Share infographic"
            >
              <Share2 className="w-3.5 h-3.5 text-zinc-400" />
              <span>Share</span>
            </button>
          )}

          {onOpenExport && (
            <button
              type="button"
              data-tour="tour-export"
              onClick={onOpenExport}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-all cursor-pointer shadow-sm"
              title="Export as PNG, PDF, SVG, React Code, or JSON"
            >
              <Download className="w-3.5 h-3.5 text-black" />
              <span>Export</span>
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <p className="text-xs text-amber-200/80">
          {data.generationInfo?.origin === 'ai' ? 'AI-generated lesson' : 'Example lesson'} · Illustrative inputs; review AI-written claims.
        </p>
        <ConceptBasics basics={data.basics} onGenerate={onExplainBasics} />
        <ExplorationPanel data={data} onGenerate={onAddExploration} />
        {data.explanation && (
          <section aria-label="Explanation overview" className="rounded-2xl border border-amber-500/20 bg-amber-500/[0.035] p-4 sm:p-5 space-y-4">
            <SectionHeading eyebrow="What to notice" title="The key insight" tone="amber" />
            <p className="text-base leading-relaxed text-zinc-100">{modelInsight(getExploration(data)) || data.explanation.takeaway}</p>
            <details className="text-sm text-zinc-400">
                <summary className="cursor-pointer text-amber-200/80">Learning goal, original example & assumptions</summary>
                <p className="mt-3 leading-relaxed">{data.explanation.learningGoal}</p>
                {modelInsight(getExploration(data)) && <p className="mt-2 leading-relaxed">Original takeaway: {data.explanation.takeaway}</p>}
                {data.explanation.example && <p className="mt-3 leading-relaxed">{data.explanation.example}</p>}
                {data.explanation.assumptions.length > 0 && <ul className="mt-2 list-disc pl-5 space-y-1">{data.explanation.assumptions.map((a, i) => <li key={i}>{a}</li>)}</ul>}
              </details>
          </section>
        )}
      </div>

      {/* Dynamic Card Archetype */}
      <section aria-label="Step-by-step mechanism" className="space-y-4 border-t border-violet-400/20 pt-5 mt-1">
      <SectionHeading eyebrow={getExploration(data) ? 'How it works · starting example' : 'How it works'} title="Follow the mechanism" tone="violet" />
      {data.cardType === 'flow' && (
        <FlowDiagramCard data={data} isFullscreen={isFullscreen} />
      )}
      {data.cardType === 'scenario-area' && <ScenarioAreaCard data={data} />}
      {data.cardType === 'dynamic-slider-schedule' && (
        <DynamicSliderScheduleCard data={data} />
      )}
      {data.cardType === 'stepper-pipeline' && (
        <PipelineStepperCard data={data} />
      )}

      {/* Fallback for legacy or unspecified card types */}
      {data.cardType !== 'flow' &&
        data.cardType !== 'scenario-area' &&
        data.cardType !== 'dynamic-slider-schedule' &&
        data.cardType !== 'stepper-pipeline' &&
        (data.flowConfig ? (
          <FlowDiagramCard data={data} isFullscreen={isFullscreen} />
        ) : (
          <ScenarioAreaCard data={data} />
        ))}
      </section>
    </div>
  );

  return (
    <>
      {/* Standard In-Page Canvas View */}
      {!isFullscreen && (
        <div
          className={`w-full min-w-0 max-w-full flex justify-center py-2 ${
            zoom > 1 ? 'overflow-x-auto' : 'overflow-hidden'
          }`}
        >
          <div
            style={{
              transform: zoom !== 1 ? `scale(${zoom})` : undefined,
              transformOrigin: 'top center',
              transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="w-full min-w-0 max-w-full flex justify-center"
          >
            {renderCardContent()}
          </div>
        </div>
      )}

      {/* Fullscreen Theater Mode Overlay */}
      {isFullscreen && (
        <div className="fixed inset-0 z-50 bg-[#09090c]/98 backdrop-blur-2xl overflow-y-auto p-4 sm:p-8 flex flex-col items-center">
          {/* Floating Fullscreen HUD Bar */}
          <div className="sticky top-2 z-50 w-full max-w-6xl bg-[#141418]/95 border border-zinc-700/80 rounded-2xl px-4 py-2.5 backdrop-blur-md flex items-center justify-between gap-3 mb-6 shadow-2xl">
            <div className="flex items-center gap-2 min-w-0">
              {domainInfo && (
                <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold border flex items-center gap-1 bg-zinc-800/80 border-zinc-700/60 text-zinc-300 shrink-0">
                  <span>{domainInfo.emoji}</span>
                  <span>{domainInfo.category}</span>
                </span>
              )}
              <span className="text-xs font-semibold text-white leading-snug">
                {data.title}
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {/* Fullscreen Zoom Controls */}
              <div className="flex items-center gap-1 bg-zinc-900 border border-zinc-700/80 rounded-xl px-1.5 py-1 text-xs text-zinc-300">
                <button
                  type="button"
                  onClick={handleZoomOut}
                  disabled={zoom <= 0.65}
                  className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer disabled:opacity-30"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={handleResetZoom}
                  className="px-1.5 py-0.5 text-[11px] font-mono font-semibold text-zinc-300 hover:text-white rounded hover:bg-zinc-800 transition-colors"
                  title="Reset Zoom"
                >
                  {Math.round(zoom * 100)}%
                </button>
                <button
                  type="button"
                  onClick={handleZoomIn}
                  disabled={zoom >= 1.75}
                  className="p-1 rounded-lg hover:bg-zinc-800 text-zinc-400 hover:text-white transition-colors cursor-pointer disabled:opacity-30"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Exit Fullscreen Button */}
              <button
                type="button"
                onClick={() => setIsFullscreen(false)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white hover:bg-zinc-200 text-black text-xs font-semibold transition-all cursor-pointer shadow-sm"
                title="Exit Fullscreen Theater (Esc)"
              >
                <Minimize2 className="w-3.5 h-3.5 text-black" />
                <span>Exit Fullscreen</span>
                <kbd className="hidden sm:inline text-[9px] font-mono bg-zinc-200 px-1 py-0.5 rounded text-zinc-700 ml-0.5">
                  Esc
                </kbd>
              </button>
            </div>
          </div>

          {/* Scaled Fullscreen Card */}
          <div
            style={{
              transform: zoom !== 1 ? `scale(${zoom})` : undefined,
              transformOrigin: 'top center',
              transition: 'transform 0.2s cubic-bezier(0.16, 1, 0.3, 1)',
            }}
            className="w-full flex justify-center pb-12"
          >
            {renderCardContent()}
          </div>
        </div>
      )}
    </>
  );
};
