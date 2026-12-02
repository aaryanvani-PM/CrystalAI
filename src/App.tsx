import React, { useState, useEffect, useRef } from 'react';
import { LESSON_SCENE_IDS, type LessonSceneId, type MinimalInfographicData } from './types/infographic';
import { SAMPLE_INFOGRAPHICS } from './data/sampleInfographics';
import { PromptBar, BlueprintCarousel } from './components/PromptBar';
import { useLesson } from './hooks/useLesson';
import { withLesson, sceneDocument, SCENE_LABELS } from './utils/lesson';
import { LessonNavigator } from './components/LessonNavigator';
import { InfographicCanvas } from './components/InfographicCanvas';
import { SynthesisLoadingState } from './components/SynthesisLoadingState';
import { EmptyCanvasNudge } from './components/EmptyCanvasNudge';
import { LiveEditorDrawer } from './components/LiveEditorDrawer';
const LazyExportModal = React.lazy(() => import('./components/ExportModal').then(m => ({ default: m.ExportModal })));
import { ShareModal } from './components/ShareModal';
import { TemplateGallery } from './components/TemplateGallery';
import { OnboardingWalkthrough } from './components/OnboardingWalkthrough';
import { TemplateItem, TEMPLATES_DATA } from './data/templateGalleryData';
import { AlertCircle, CheckCircle2, Loader2, RotateCcw, Sliders, Share2, Download } from 'lucide-react';

const IS_DEV = import.meta.env.DEV;
const LazyEvalPage = IS_DEV
  ? React.lazy(() => import('./components/EvalPage').then((m) => ({ default: m.EvalPage })))
  : null;
import {
  loadPersistedInfographic,
  persistInfographic,
  loadPersistedPrompt,
  persistPrompt,
  persistEmptyWorkspace,
  hasPersistedData,
} from './utils/storage';
import { parseInfographic } from './utils/infographicValidation';
import { postJsonWithRetry } from './utils/api';

const DEFAULT_EVERYDAY_SAMPLE_INDEX = 21; // "How does a mortgage work?"

export default function App() {
  // Start with a live everyday diagram visible on first load at 1440×900 and 390×844
  const [data, setData] = useState<MinimalInfographicData | null>(
    () => { const initial = hasPersistedData() ? loadPersistedInfographic() : SAMPLE_INFOGRAPHICS[DEFAULT_EVERYDAY_SAMPLE_INDEX] || SAMPLE_INFOGRAPHICS[0]; return initial ? withLesson(initial) : null; }
  );
  const [isLoading, setIsLoading] = useState(false);
  const [isAiRefining, setIsAiRefining] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [currentPrompt, setCurrentPrompt] = useState<string>(() => loadPersistedPrompt() || '');

  const [saveStatus, setSaveStatus] = useState<'saving' | 'saved' | 'error'>('saving');
  const [history, setHistory] = useState<MinimalInfographicData[]>([]);

  const updateData = (next: MinimalInfographicData) => {
    if (data) setHistory(previous => [...previous.slice(-19), data]);
    setData(withLesson(next));
  };
  const lesson = useLesson(data, updateData);
  const undo = () => {
    const previous = history[history.length - 1];
    if (!previous) return;
    lesson.reset();
    setData(previous);
    setCurrentPrompt(previous.originalPrompt || '');
    setHistory(history.slice(0, -1));
  };

  // Modal / Drawer states
  const [isEditorOpen, setIsEditorOpen] = useState(false);
  const [isExportOpen, setIsExportOpen] = useState(false);
  const [isShareOpen, setIsShareOpen] = useState(false);
  const [isTemplateGalleryOpen, setIsTemplateGalleryOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [isEvalPage, setIsEvalPage] = useState<boolean>(() => {
    if (!IS_DEV || typeof window === 'undefined') return false;
    return (
      window.location.pathname === '/eval' ||
      new URLSearchParams(window.location.search).get('eval') === '1'
    );
  });

  useEffect(() => {
    if (!IS_DEV) return;
    const handlePopState = () => {
      setIsEvalPage(
        window.location.pathname === '/eval' ||
          new URLSearchParams(window.location.search).get('eval') === '1'
      );
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const openEvalPage = () => {
    if (!IS_DEV) return;
    setIsEvalPage(true);
    if (window.location.pathname !== '/eval') {
      window.history.pushState({}, '', '/eval');
    }
  };

  const closeEvalPage = () => {
    if (!IS_DEV) return;
    setIsEvalPage(false);
    if (window.location.pathname === '/eval' || new URLSearchParams(window.location.search).get('eval') === '1') {
      window.history.pushState({}, '', '/');
    }
  };

  const handleOpenEvalResultInWorkspace = (evalData: MinimalInfographicData, prompt: string) => {
    lesson.replaceDocument(evalData);
    setCurrentPrompt(prompt);
    closeEvalPage();
    showToast(`Loaded "${evalData.title}" into workspace`);
    scrollToCanvas();
  };

  useEffect(() => {
    if (!data) return;
    setSaveStatus('saving');
    setSaveStatus(persistInfographic(data) ? 'saved' : 'error');
  }, [data]);

  useEffect(() => { persistPrompt(currentPrompt); }, [currentPrompt]);

  // Check URL query parameters for ?share=share_xyz on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareParam = params.get('share');
    if (shareParam) {
      loadSharedInfographic(shareParam);
    }
  }, []);

  const loadSharedInfographic = async (shareId: string) => {
    try {
      setIsLoading(true);
      const res = await fetch(`/api/share/${shareId}`);
      if (!res.ok) throw new Error('This share link is unavailable. Your current visual has been kept.');
      const shared = parseInfographic(await res.json());
      lesson.replaceDocument(shared);
      setCurrentPrompt(shared.originalPrompt || '');
      showToast('Loaded shared infographic');
    } catch (err) {
      setErrorMessage(err instanceof Error ? err.message : 'This shared visual could not be opened.');
    } finally {
      setIsLoading(false);
    }
  };

  const canvasViewportRef = useRef<HTMLDivElement>(null);
  const jumpToSection = (id: LessonSceneId) => {
    lesson.activateScene(id);
    document.getElementById(`lesson-section-${id}`)?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'start' });
  };
  useEffect(() => {
    if (!data || isLoading) return;
    let frame = 0;
    const track = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-lesson-section]'));
        const current = sections.filter(el => el.getBoundingClientRect().top <= 180).at(-1) || sections[0];
        if (current) lesson.activateScene(current.dataset.lessonSection as LessonSceneId);
      });
    };
    window.addEventListener('scroll', track, { passive: true });
    return () => { window.removeEventListener('scroll', track); cancelAnimationFrame(frame); };
  }, [data?.id, isLoading]);


  const scrollToCanvas = () => {
    setTimeout(() => {
      canvasViewportRef.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'center',
      });
    }, 80);
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // Generate new infographic from natural language prompt
  const handleGenerate = async (prompt: string) => {
    lesson.cancel();
    try {
      setIsLoading(true);
      setErrorMessage(null);
      setCurrentPrompt(prompt);
      scrollToCanvas();

      const generated = await postJsonWithRetry<MinimalInfographicData>(
        '/api/infographic/generate',
        { prompt },
        1
      );
      lesson.replaceDocument(parseInfographic(generated));
      showToast('Infographic generated!');
    } catch (err: any) {
      console.error('Generation error:', err);
      setErrorMessage(err?.message || 'Failed to generate infographic. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  // AI Refine existing infographic
  const handleAiRefine = async (editInstruction: string) => {
    try {
      setIsAiRefining(true);
      setErrorMessage(null);

      await lesson.refine(editInstruction);
      showToast('Refinement applied!');
    } catch (err: any) {
      console.error('AI refinement error:', err);
      setErrorMessage(err?.message || 'Refinement failed.');
    } finally {
      setIsAiRefining(false);
    }
  };

  // Domain classification for current active infographic
  const currentDomainInfo = React.useMemo(() => {
    if (!data) return undefined;
    const matched = TEMPLATES_DATA.find((t) => t.data.id === data.id);
    if (matched) {
      return { emoji: matched.domainEmoji, category: matched.category };
    }
    const textLower = `${data.title} ${data.subtitle || ''}`.toLowerCase();
    if (
      textLower.includes('fat') ||
      textLower.includes('cardio') ||
      textLower.includes('hypertrophy') ||
      textLower.includes('workout') ||
      textLower.includes('stress') ||
      textLower.includes('glycogen') ||
      textLower.includes('sleep') ||
      textLower.includes('caffeine') ||
      textLower.includes('habit')
    ) {
      return { emoji: '🏃', category: 'Health' };
    }
    if (
      textLower.includes('saas') ||
      textLower.includes('stripe') ||
      textLower.includes('payment') ||
      textLower.includes('equity') ||
      textLower.includes('waterfall') ||
      textLower.includes('order') ||
      textLower.includes('checkout') ||
      textLower.includes('finance') ||
      textLower.includes('pricing') ||
      textLower.includes('trading') ||
      textLower.includes('mortgage') ||
      textLower.includes('interest') ||
      textLower.includes('refinance')
    ) {
      return { emoji: '💼', category: 'Finance' };
    }
    if (
      textLower.includes('bill') ||
      textLower.includes('law') ||
      textLower.includes('veto')
    ) {
      return { emoji: '⚖️', category: 'Civics' };
    }
    if (
      textLower.includes('crispr') ||
      textLower.includes('mrna') ||
      textLower.includes('grid') ||
      textLower.includes('solar') ||
      textLower.includes('vaccine') ||
      textLower.includes('immunit') ||
      textLower.includes('biology') ||
      textLower.includes('energy') ||
      textLower.includes('rain') ||
      textLower.includes('weather') ||
      textLower.includes('atmosphere') ||
      textLower.includes('photosynthesis')
    ) {
      return { emoji: '🔬', category: 'Science' };
    }
    if (/software|architecture|database|backend|microservice|api|computer|network|wi-fi/.test(textLower)) return { emoji: '💻', category: 'Tech' };
    return { emoji: '✦', category: 'General' };
  }, [data]);

  const handleSelectSample = (index: number) => {
    const sample = SAMPLE_INFOGRAPHICS[index];
    if (sample) {
      lesson.replaceDocument(sample);
      if (sample.originalPrompt) {
        setCurrentPrompt(sample.originalPrompt);
      }
      showToast(`Loaded ${sample.title}`);
      scrollToCanvas();
    }
  };

  const handleSelectTemplate = (template: TemplateItem) => {
    lesson.replaceDocument(template.data);
    setCurrentPrompt(template.starterPrompt);
    setIsTemplateGalleryOpen(false);
    showToast(`Loaded template: ${template.title}`);
    scrollToCanvas();
  };

  const handleResetToDefault = () => {
    lesson.reset();
    setSaveStatus(persistEmptyWorkspace() ? 'saved' : 'error');
    setData(null);
    setHistory([]);
    setCurrentPrompt('');
    showToast('Canvas cleared. Pick any blueprint to start!');
    scrollToCanvas();
  };

  const handleTourComplete = () => {
    localStorage.setItem('visualizerai_onboarding_completed', 'true');
    showToast('Walkthrough complete! Click any node or prompt to start.');
  };

  if (IS_DEV && isEvalPage && LazyEvalPage) {
    return (
      <React.Suspense fallback={<div className="min-h-screen bg-[#101012]" />}>
        <LazyEvalPage
          onBack={closeEvalPage}
          onOpenInWorkspace={handleOpenEvalResultInWorkspace}
        />
      </React.Suspense>
    );
  }

  return (
    <div className="min-h-screen w-full max-w-full bg-[#101012] text-white flex flex-col font-sans selection:bg-zinc-800 selection:text-white">
      {/* Main Full-Width Canvas-First Workspace */}
      <main className="flex-1 w-full min-w-0 max-w-full mx-auto px-3 sm:px-6 lg:px-8 xl:px-10 pt-3 pb-16 flex flex-col gap-3.5 sm:gap-4 items-center">
        {/* Error Alert */}
        {errorMessage && (
          <div className="w-full flex items-center justify-between p-3 rounded-xl border border-rose-900/50 bg-rose-950/30 text-rose-300 text-xs shadow-lg">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{errorMessage}</span>
            </div>
            <button
              onClick={() => setErrorMessage(null)}
              className="text-zinc-400 hover:text-white px-2 py-1 cursor-pointer"
            >
              Dismiss
            </button>
          </div>
        )}

        {/* Compact Top Bar, 1-Line Hero, Prompt Bar & Instant Example Chips */}
        <PromptBar
          onGenerate={handleGenerate}
          isLoading={isLoading || isAiRefining}
          onOpenTemplates={() => setIsTemplateGalleryOpen(true)}
          onStartTour={() => setIsTourOpen(true)}
          onOpenEval={IS_DEV ? openEvalPage : undefined}
          currentPrompt={currentPrompt}
          compact={data?.generationInfo?.origin === 'ai'}
        />

        {/* Primary Canvas (Visible Above the Fold at 1440×900 and 390×844) */}
        <div ref={canvasViewportRef} data-tour="tour-canvas" className="w-full min-w-0 max-w-full">
          {isLoading ? (
            <div className="w-full flex justify-center">
              <SynthesisLoadingState promptText={currentPrompt} />
            </div>
          ) : data && lesson.document ? (
            <>
            <LessonNavigator data={lesson.document} selectedId={lesson.selectedId} loading={lesson.loading} disabled={isAiRefining} onSelect={jumpToSection} />
            <div className="space-y-10 sm:space-y-14">
            {LESSON_SCENE_IDS.map((id, index) => {
              const view = sceneDocument(lesson.document!, id);
              const scene = lesson.document!.lesson!.scenes[index];
              return <section key={`${data.id}:${id}`} id={`lesson-section-${id}`} data-lesson-section={id} aria-labelledby={`lesson-heading-${id}`} className="scroll-mt-20 min-w-0">
                <div className="flex items-start gap-3 mb-3 px-1"><span className="flex items-center justify-center rounded-full w-8 h-8 shrink-0 text-sm font-bold bg-blue-500/15 text-blue-300 border border-blue-500/30">{index + 1}</span><div><h2 id={`lesson-heading-${id}`} className="text-lg font-bold">{SCENE_LABELS[id]}</h2><p className="text-xs text-zinc-500 mt-1">{scene.question}</p></div></div>
                {view ? <InfographicCanvas
                  data={view} exportActive={lesson.selectedId === id} saveStatus={saveStatus}
                  onUndo={history.length ? undo : undefined} domainInfo={currentDomainInfo}
                  onOpenEditor={() => { lesson.activateScene(id); setIsEditorOpen(true); }}
                  onOpenShare={() => { lesson.activateScene(id); setIsShareOpen(true); }}
                  onOpenExport={() => { lesson.activateScene(id); setIsExportOpen(true); }}
                  onReset={handleResetToDefault}
                  onExplainBasics={isAiRefining || id !== 'overview' ? undefined : signal => lesson.explainBasics(signal, id)}
                  onAddExploration={isAiRefining ? undefined : signal => lesson.addExploration(signal, id)}
                /> : lesson.loading === id ? <SynthesisLoadingState promptText={scene.question} /> : <div className="rounded-xl border border-zinc-800 p-5 space-y-3"><p className="text-sm text-zinc-400">This older lesson does not have this visual section yet.</p><button type="button" disabled={isAiRefining} onClick={() => handleGenerate(data.originalPrompt || data.title)} className="rounded-lg bg-blue-600 px-4 py-2 text-sm">Create all four visuals together</button></div>}
              </section>;
            })}
            </div>
            {lesson.error && <p role="alert" className="mt-3 text-sm text-amber-200">{lesson.error}</p>}
            </>
          ) : (
            <EmptyCanvasNudge
              onSelectSample={handleSelectSample}
              onOpenTemplates={() => setIsTemplateGalleryOpen(true)}
            />
          )}
        </div>

        {/* Blueprint Carousel BELOW the Canvas */}
        <BlueprintCarousel
          onSelectSample={handleSelectSample}
          activeSampleId={data?.id}
        />
      </main>

      {/* Template Gallery Modal */}
      <TemplateGallery
        isOpen={isTemplateGalleryOpen}
        onClose={() => setIsTemplateGalleryOpen(false)}
        onSelectTemplate={handleSelectTemplate}
        currentTemplateId={data?.id}
      />

      {/* Slide-over Live Editor Drawer */}
      {data && lesson.displayedData && (
        <LiveEditorDrawer
          isOpen={isEditorOpen}
          onClose={() => setIsEditorOpen(false)}
          data={lesson.displayedData}
          saveStatus={saveStatus}
          onChange={lesson.updateCurrentView}
          onAiRefine={handleAiRefine}
          isAiRefining={isAiRefining}
          onReset={handleResetToDefault}
        />
      )}

      {/* Export Modal (PNG, SVG, Code, JSON) */}
      {data && isExportOpen && (
        <React.Suspense fallback={<div role="status" className="fixed bottom-4 right-4 rounded-xl bg-zinc-900 p-4 text-sm">Preparing export…</div>}>
        <LazyExportModal
          isOpen={isExportOpen}
          onClose={() => setIsExportOpen(false)}
          data={data}
        />
        </React.Suspense>
      )}

      {/* Share Modal */}
      {data && (
        <ShareModal
          isOpen={isShareOpen}
          onClose={() => setIsShareOpen(false)}
          data={data}
        />
      )}

      {/* Onboarding Walkthrough Tour */}
      <OnboardingWalkthrough
        isOpen={isTourOpen}
        onClose={() => setIsTourOpen(false)}
        onComplete={handleTourComplete}
      />

      {/* Toast Feedback */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 flex items-center gap-2 px-4 py-2.5 rounded-xl border border-zinc-800 bg-[#161619] text-white text-xs font-medium shadow-2xl backdrop-blur-md">
          <CheckCircle2 className="w-4 h-4 text-zinc-300" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
}
