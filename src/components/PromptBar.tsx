import React, { useState, useEffect, useRef } from 'react';
import {
  Loader2,
  Sparkles,
  LayoutTemplate,
  ArrowRight,
  Check,
  HelpCircle,
  ChevronLeft,
  ChevronRight,
  FlaskConical,
} from 'lucide-react';

export const EVERYDAY_EXAMPLE_PROMPTS = [
  'How does a credit score work?',
  'How does Wi-Fi reach your phone?',
  'How do noise-canceling headphones work?',
  'How does photosynthesis make food?',
] as const;

interface PromptBarProps {
  onGenerate: (prompt: string, audience?: string) => Promise<void>;
  isLoading: boolean;
  onOpenTemplates?: () => void;
  onStartTour?: () => void;
  onOpenEval?: () => void;
  currentPrompt?: string;
  compact?: boolean;
}

export const PromptBar: React.FC<PromptBarProps> = ({
  onGenerate,
  isLoading,
  onOpenTemplates,
  onStartTour,
  onOpenEval,
  currentPrompt,
  compact = false,
}) => {
  const [audience, setAudience] = useState('beginner');
  const [prompt, setPrompt] = useState(currentPrompt || '');

  useEffect(() => {
    if (currentPrompt !== undefined) {
      setPrompt(currentPrompt);
    }
  }, [currentPrompt]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || isLoading) return;
    onGenerate(prompt.trim(), audience);
  };

  const handleChipClick = (examplePrompt: string) => {
    if (isLoading) return;
    setPrompt(examplePrompt);
    onGenerate(examplePrompt, audience);
  };

  return (
    <div className="w-full min-w-0 max-w-full mx-auto flex flex-col gap-2.5 sm:gap-3">
      {/* Compact Single-Row Top Bar */}
      <header className="w-full min-w-0 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2 shrink-0">
          <div className="w-7 h-7 rounded-lg bg-zinc-900 border border-zinc-700/80 flex items-center justify-center p-1 shrink-0">
            <svg viewBox="0 0 24 24" fill="none" className="w-4 h-4 text-white">
              <line x1="6" y1="6" x2="12" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <line x1="18" y1="6" x2="12" y2="17" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <line x1="8" y1="10.5" x2="16" y2="10.5" stroke="#71717a" strokeWidth="1.5" strokeLinecap="round" strokeDasharray="1.5 2" />
              <circle cx="12" cy="10.5" r="1.2" fill="currentColor" />
              <circle cx="6" cy="6" r="2.2" fill="#18181b" stroke="currentColor" strokeWidth="1.5" />
              <circle cx="12" cy="17" r="2.4" fill="#18181b" stroke="#38bdf8" strokeWidth="1.5" />
              <circle cx="18" cy="6" r="2.2" fill="#18181b" stroke="currentColor" strokeWidth="1.5" />
            </svg>
          </div>
          <span className="font-bold text-sm tracking-tight text-white whitespace-nowrap shrink-0">
            Visualizer<span className="text-zinc-400 font-normal">AI</span>
          </span>
        </div>

        <nav className="flex items-center gap-2 text-xs shrink-0">
          {onOpenEval && (
            <button
              type="button"
              onClick={onOpenEval}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-800/90 bg-[#161619] hover:bg-zinc-800 text-zinc-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Prompt Depth & Outcome Eval Suite"
            >
              <FlaskConical className="w-3.5 h-3.5 text-cyan-400 shrink-0" />
              <span className="hidden sm:inline">Eval</span>
            </button>
          )}

          {onStartTour && (
            <button
              type="button"
              onClick={onStartTour}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-zinc-800/90 bg-[#161619] hover:bg-zinc-800 text-zinc-300 hover:text-white transition-colors cursor-pointer whitespace-nowrap shrink-0"
              title="Feature Walkthrough Tour"
            >
              <HelpCircle className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
              <span className="hidden sm:inline">Tour</span>
            </button>
          )}

          {onOpenTemplates && (
            <button
              type="button"
              data-tour="tour-templates"
              onClick={onOpenTemplates}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-zinc-700/80 bg-zinc-800/90 hover:bg-zinc-700 text-zinc-100 font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <LayoutTemplate className="w-3.5 h-3.5 text-zinc-300 shrink-0" />
              <span>Templates</span>
            </button>
          )}
        </nav>
      </header>

      {/* Single-Line Compact Hero */}
      {!compact && (
      <h1 className="text-center text-[15px] min-[420px]:text-lg sm:text-2xl lg:text-[28px] font-bold tracking-tight text-white leading-tight whitespace-nowrap overflow-hidden text-ellipsis px-1">
        Ask anything. Get a diagram, not an essay.
      </h1>
      )}

      {/* Compact Command Prompt Bar with Animated Running Border Beam */}
      <form
        data-tour="tour-prompt"
        onSubmit={handleSubmit}
        className="group relative w-full max-w-4xl mx-auto rounded-2xl p-[1.5px] overflow-hidden shadow-xl transition-all duration-300 focus-within:shadow-[0_0_32px_-6px_rgba(56,189,248,0.28)] hover:shadow-[0_0_24px_-6px_rgba(56,189,248,0.16)]"
      >
        {/* Soft Ambient Radiance */}
        <div
          className="absolute -inset-[200%] animate-border-beam opacity-25 group-hover:opacity-45 group-focus-within:opacity-60 blur-xl pointer-events-none transition-opacity duration-500"
          style={{
            background:
              'conic-gradient(from 0deg at 50% 50%, transparent 0deg, transparent 70deg, #38bdf8 120deg, #6366f1 165deg, #a855f7 205deg, #f43f5e 245deg, #f59e0b 285deg, #10b981 325deg, #06b6d4 350deg, transparent 360deg)',
          }}
        />

        {/* Sharp Luminous Running Spectrum Border Track */}
        <div
          className="absolute -inset-[200%] animate-border-beam opacity-80 group-hover:opacity-95 group-focus-within:opacity-100 pointer-events-none transition-opacity duration-500"
          style={{
            background:
              'conic-gradient(from 0deg at 50% 50%, #27272a 0deg, #27272a 70deg, #38bdf8 120deg, #6366f1 165deg, #a855f7 205deg, #f43f5e 245deg, #f59e0b 285deg, #10b981 325deg, #06b6d4 350deg, #27272a 360deg)',
          }}
        />

        {/* Single-Row Inner Command Bar */}
        <div className="relative w-full rounded-[15px] bg-[#141418] px-2.5 py-2 sm:px-3 sm:py-2 z-10 flex items-center gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="How does a mortgage work?"
            aria-label="Ask anything to generate a diagram"
            className="flex-1 min-w-0 bg-transparent text-sm text-zinc-100 placeholder-zinc-500 px-2 py-1.5 focus:outline-none"
            disabled={isLoading}
          />

          <button
            type="submit"
            disabled={!prompt.trim() || isLoading}
            className="flex items-center justify-center gap-1.5 px-3.5 sm:px-4 py-2 rounded-xl bg-white hover:bg-zinc-200 text-black font-semibold text-xs transition-colors shadow-sm cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin text-black shrink-0" />
                <span>Generating...</span>
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5 text-black shrink-0" />
                <span>Diagram</span>
              </>
            )}
          </button>
        </div>
      </form>

      <label className="flex items-center justify-center gap-2 text-xs text-zinc-400">
        Explain for
        <select aria-label="Explanation level" value={audience} onChange={e => setAudience(e.target.value)} disabled={isLoading} className="bg-zinc-900 border border-zinc-700 rounded-lg px-2 py-1 text-zinc-200">
          <option value="beginner">A beginner</option>
          <option value="intermediate">Someone with the basics</option>
          <option value="advanced">An experienced reader</option>
        </select>
      </label>
      {/* Instant-Generate Everyday Example Prompt Chips */}
      {!compact && (<div
        className="w-full min-w-0 max-w-5xl mx-auto flex items-center justify-start lg:justify-center gap-1.5 sm:gap-2 overflow-x-auto no-scrollbar py-0.5"
        aria-label="Everyday example prompts"
      >
        {EVERYDAY_EXAMPLE_PROMPTS.map((examplePrompt) => (
          <button
            key={examplePrompt}
            type="button"
            disabled={isLoading}
            onClick={() => handleChipClick(examplePrompt)}
            className="px-3 py-1.5 rounded-lg border border-zinc-800 bg-[#151519] hover:bg-zinc-800/90 hover:border-zinc-600 text-zinc-300 hover:text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
          >
            {examplePrompt}
          </button>
        ))}
      </div>
      )}
    </div>
  );
};

// ---------------- Blueprint Carousel (Rendered BELOW Canvas) ----------------

type BlueprintCategory = 'Everyday' | 'Money' | 'Health' | 'Science' | 'Society' | 'Tech';

interface BlueprintCardItem {
  id: string;
  category: Exclude<BlueprintCategory, 'Everyday'>;
  title: string;
  highlight: string;
  prompt: string;
  sampleIdx: number;
  sampleId: string;
  isEveryday?: boolean;
}

const BLUEPRINT_ITEMS: BlueprintCardItem[] = [
  // --- First 5 Visible Everyday Blueprints (Default Tab) ---
  {
    id: 'everyday-mortgage',
    category: 'Money',
    title: 'How does a mortgage work?',
    highlight: 'From application to keys to monthly payments.',
    prompt: 'How does a mortgage work?',
    sampleIdx: 21,
    sampleId: 'sample-mortgage-flow',
    isEveryday: true,
  },
  {
    id: 'everyday-caffeine',
    category: 'Health',
    title: 'How does caffeine affect sleep?',
    highlight: 'Why afternoon coffee makes it harder to get deep sleep at night.',
    prompt: 'How does caffeine affect sleep?',
    sampleIdx: 22,
    sampleId: 'sample-caffeine-sleep',
    isEveryday: true,
  },
  {
    id: 'everyday-bill-law',
    category: 'Society',
    title: 'How does a bill become law?',
    highlight: 'How a new idea gets debated, voted on, and signed into law.',
    prompt: 'How does a bill become law?',
    sampleIdx: 23,
    sampleId: 'sample-bill-to-law',
    isEveryday: true,
  },
  {
    id: 'everyday-compound',
    category: 'Money',
    title: 'How does compound interest grow?',
    highlight: 'How interest earns its own interest so savings grow faster.',
    prompt: 'How does compound interest grow?',
    sampleIdx: 24,
    sampleId: 'sample-compound-interest',
    isEveryday: true,
  },
  {
    id: 'everyday-vaccines',
    category: 'Science',
    title: 'How do vaccines train the immune system?',
    highlight: 'How a safe practice germ teaches your body to fight real ones.',
    prompt: 'How do vaccines train the immune system?',
    sampleIdx: 25,
    sampleId: 'sample-vaccines-immunity',
    isEveryday: true,
  },

  // --- Additional Everyday & Category Blueprints ---
  {
    id: 'habit-loop',
    category: 'Health',
    title: 'The Four-Stage Habit Loop',
    highlight: 'How a trigger, craving, action, and reward lock in a daily habit.',
    prompt: 'Explain how the four-stage habit loop works from cue to craving, routine, and reward.',
    sampleIdx: 18,
    sampleId: 'sample-habit-loop',
    isEveryday: true,
  },
  {
    id: 'refinance-tree',
    category: 'Money',
    title: 'Should I Refinance?',
    highlight: 'How to see if a lower loan rate saves more than the switching fees.',
    prompt: 'Should I refinance my mortgage? Show the decision flow based on rate drop, closing costs, and how long I stay.',
    sampleIdx: 19,
    sampleId: 'sample-refinance-decision',
    isEveryday: true,
  },
  {
    id: 'sleep-debt',
    category: 'Health',
    title: 'Why Sleep Debt Slows Focus',
    highlight: 'Why too little sleep slows your focus and reaction time.',
    prompt: 'Why does sleep debt slow down focus and decision making? Show the causes, brain mechanism, and outcomes.',
    sampleIdx: 20,
    sampleId: 'sample-sleep-debt-focus',
  },
  {
    id: 'cardio',
    category: 'Health',
    title: 'Cardio Timing & Substrates',
    highlight: 'How lifting before or after cardio changes which fuel you burn.',
    prompt: 'Compare fat oxidation vs glycogen burn over a 75-minute workout after vs before lifting.',
    sampleIdx: 0,
    sampleId: 'sample-cardio-timing',
  },
  {
    id: 'weekly-stress',
    category: 'Health',
    title: 'Weekly Stress & Recovery Schedule',
    highlight: 'How to balance lifting days, cardio days, and rest all week.',
    prompt: '5-Day lifting split + dynamic 45-min Zone 2 cardio frequency schedule from Mon to Sun.',
    sampleIdx: 1,
    sampleId: 'sample-weekly-stress',
  },
  {
    id: 'hypertrophy',
    category: 'Health',
    title: 'Hypertrophy vs Systemic Fatigue',
    highlight: 'When extra workout sets stop building muscle and just tire you out.',
    prompt: 'Compare optimal weekly hypertrophy set volume against excessive junk volume.',
    sampleIdx: 15,
    sampleId: 'sample-hypertrophy-volume',
  },
  {
    id: 'saas',
    category: 'Money',
    title: 'SaaS Cohort Expansion & NRR',
    highlight: 'How yearly plans compare to monthly plans for keeping customers.',
    prompt: 'Compare annual upfront commitments vs monthly rolling subscriptions over 24 months.',
    sampleIdx: 2,
    sampleId: 'sample-saas-pricing',
  },
  {
    id: 'stripe',
    category: 'Money',
    title: 'Stripe Payment Settlement',
    highlight: 'What happens in the seconds after you tap a card to pay.',
    prompt: 'Architect Stripe global payment settlement engine with tokenization and double-entry ledger.',
    sampleIdx: 11,
    sampleId: 'sample-stripe-settlement',
  },
  {
    id: 'waterfall',
    category: 'Money',
    title: 'VC Liquidation Waterfall',
    highlight: 'Who gets paid first when a startup sells for different prices.',
    prompt: 'Compare startup venture capital liquidation waterfall for 1x vs 2x preferred shares.',
    sampleIdx: 16,
    sampleId: 'sample-liquidation-waterfall',
  },
  {
    id: 'crispr',
    category: 'Science',
    title: 'CRISPR Prime Editing vs Cas9',
    highlight: 'How a gentler gene-editing tool swaps DNA with fewer mistakes.',
    prompt: 'Compare CRISPR Prime Editing search-and-replace against standard Cas9.',
    sampleIdx: 13,
    sampleId: 'sample-crispr-prime-editing',
  },
  {
    id: 'mrna',
    category: 'Science',
    title: 'mRNA Lipid Nanoparticle Delivery',
    highlight: 'How a tiny fat bubble brings cells instructions to build immunity.',
    prompt: 'Model mRNA vaccine lipid nanoparticle cellular delivery and immune activation cascade.',
    sampleIdx: 17,
    sampleId: 'sample-mrna-vaccine',
  },
  {
    id: 'grid-storage',
    category: 'Science',
    title: 'Renewable Grid Battery Dispatch',
    highlight: 'How giant batteries save daytime solar power for the evening.',
    prompt: '7-Day solar and wind balancing schedule with dynamic lithium-ion battery reserve slider.',
    sampleIdx: 4,
    sampleId: 'sample-grid-storage',
  },

  // --- Tech Examples (Under the Tech Tab) ---
  {
    id: 'instagram',
    category: 'Tech',
    title: 'Instagram Feed Fan-Out',
    highlight: "How a new post reaches millions of followers' feeds in seconds.",
    prompt: 'Design Instagram high-throughput feed generation and fan-out system architecture.',
    sampleIdx: 9,
    sampleId: 'sample-instagram-architecture',
  },
  {
    id: 'uber',
    category: 'Tech',
    title: 'Uber Geospatial Dispatch',
    highlight: 'How Uber finds nearby drivers and picks the fastest match.',
    prompt: 'Map Uber real-time driver dispatch architecture across H3 hexagonal spatial clusters.',
    sampleIdx: 10,
    sampleId: 'sample-uber-dispatch',
  },
  {
    id: 'kafka',
    category: 'Tech',
    title: 'Kafka Real-Time Order Stream',
    highlight: 'How online orders move through live queues without getting lost.',
    prompt: 'Map Kafka event-driven real-time order streaming architecture.',
    sampleIdx: 14,
    sampleId: 'sample-kafka-streaming',
  },
  {
    id: 'rag',
    category: 'Tech',
    title: 'Enterprise LLM RAG Pipeline',
    highlight: 'How an AI searches your files before writing an answer.',
    prompt: 'Create an enterprise RAG search architecture with hybrid vector retrieval and reranking.',
    sampleIdx: 12,
    sampleId: 'sample-rag-pipeline',
  },
  {
    id: 'npu',
    category: 'Tech',
    title: 'Edge NPU vs Cloud Inference',
    highlight: 'How running AI on your device compares to using cloud servers.',
    prompt: 'Compare on-device quantized Int4 NPU local execution against centralized cloud GPU clusters.',
    sampleIdx: 5,
    sampleId: 'sample-edge-ai',
  },
];

const CAROUSEL_TABS: readonly { id: BlueprintCategory; label: BlueprintCategory }[] = [
  { id: 'Everyday', label: 'Everyday' },
  { id: 'Money', label: 'Money' },
  { id: 'Health', label: 'Health' },
  { id: 'Science', label: 'Science' },
  { id: 'Society', label: 'Society' },
  { id: 'Tech', label: 'Tech' },
];

interface BlueprintCarouselProps {
  onSelectSample: (index: number) => void;
  activeSampleId?: string;
}

export const BlueprintCarousel: React.FC<BlueprintCarouselProps> = ({
  onSelectSample,
  activeSampleId,
}) => {
  const [activeTab, setActiveTab] = useState<BlueprintCategory>('Everyday');
  const railScrollRef = useRef<HTMLDivElement>(null);

  const visibleBlueprints = React.useMemo(() => {
    if (activeTab === 'Everyday') {
      return BLUEPRINT_ITEMS.filter((item) => item.isEveryday);
    }
    return BLUEPRINT_ITEMS.filter((item) => item.category === activeTab);
  }, [activeTab]);

  const scrollRail = (direction: 'left' | 'right') => {
    if (railScrollRef.current) {
      railScrollRef.current.scrollBy({
        left: direction === 'left' ? -320 : 320,
        behavior: 'smooth',
      });
    }
  };

  return (
    <section
      aria-label="Explore blueprints"
      className="w-full min-w-0 max-w-full flex flex-col gap-3 pt-4 border-t border-zinc-800/70"
    >
      <div className="w-full min-w-0 flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3 flex-wrap min-w-0 max-w-full">
          <h2 className="text-sm sm:text-base font-semibold text-zinc-100 tracking-tight whitespace-nowrap">
            Explore Blueprints
          </h2>

          {/* Interactive Filter Tabs */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#151519] border border-zinc-800/90 overflow-x-auto no-scrollbar max-w-full min-w-0">
            {CAROUSEL_TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'bg-zinc-100 text-zinc-950 font-semibold'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Scroll Controls */}
        <div className="flex items-center gap-1.5 ml-auto shrink-0">
          <button
            type="button"
            onClick={() => scrollRail('left')}
            className="w-7 h-7 rounded-lg border border-zinc-800 bg-[#161619] hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Scroll blueprints left"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => scrollRail('right')}
            className="w-7 h-7 rounded-lg border border-zinc-800 bg-[#161619] hover:bg-zinc-800 text-zinc-400 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Scroll blueprints right"
          >
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Horizontal Blueprint Cards Rail */}
      <div className="relative w-full min-w-0 max-w-full overflow-hidden">
        <div
          ref={railScrollRef}
          className="w-full flex items-stretch gap-3 overflow-x-auto pb-2 pt-1 scroll-smooth no-scrollbar snap-x"
        >
          {visibleBlueprints.map((item) => {
            const isActive = activeSampleId === item.sampleId;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectSample(item.sampleIdx)}
                className={`shrink-0 w-[268px] sm:w-[295px] snap-start p-4 rounded-xl border text-left transition-colors cursor-pointer flex flex-col justify-between gap-2.5 group ${
                  isActive
                    ? 'border-blue-500/80 bg-[#141b29]'
                    : 'border-zinc-800 bg-[#151519] hover:border-zinc-600 hover:bg-[#1a1a20]'
                }`}
              >
                <div className="flex flex-col gap-1.5">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-zinc-400">
                    <span className="truncate">{item.category}</span>
                    {isActive && (
                      <span className="inline-flex items-center gap-1 text-emerald-400 font-medium shrink-0">
                        <Check className="w-3 h-3" /> Active
                      </span>
                    )}
                  </div>

                  <div className="text-sm font-semibold text-white group-hover:text-blue-200 leading-snug line-clamp-1 transition-colors">
                    {item.title}
                  </div>
                  <div className="text-xs text-zinc-400 leading-normal line-clamp-2">
                    {item.highlight}
                  </div>
                </div>

                <div className="flex items-center gap-1 text-xs text-zinc-400 group-hover:text-zinc-200 pt-2 border-t border-zinc-800/70 transition-colors">
                  <span>{isActive ? 'Loaded on canvas' : 'Load diagram'}</span>
                  <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
