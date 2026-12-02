import React, { useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';

export const SynthesisLoadingState: React.FC<{ promptText?: string }> = ({ promptText }) => {
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    const timer = setInterval(() => setElapsed(s => s + 1), 1000);
    return () => clearInterval(timer);
  }, []);
  return (
    <div role="status" aria-live="polite" className="w-full rounded-2xl border border-zinc-800 bg-[#111114] p-8 sm:p-12 flex flex-col items-center text-center gap-4">
      <Loader2 aria-hidden="true" className="w-7 h-7 animate-spin text-blue-400" />
      <h3 className="text-lg font-semibold">Creating your four-part visual lesson</h3>
      {promptText && <p className="text-sm text-zinc-400 max-w-lg">{promptText}</p>}
      <p className="text-xs text-zinc-500">{elapsed < 15 ? 'Designing the visuals for the idea, mechanism, example, and exceptions.' : 'Still waiting for the AI service. Your previous visual is safe.'}</p>
    </div>
  );
};
