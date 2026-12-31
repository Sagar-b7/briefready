import React, { useEffect, useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { briefProgress } from '../utils/briefProgress.js';

export default function BriefProgress({ text, type, waiting }) {
  const { subject, hints } = useMemo(() => briefProgress(text, type), [text, type]);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (!waiting || step > hints.length) return;
    const timer = setTimeout(() => setStep(value => value + 1), step === 0 ? 3000 : 6000);
    return () => clearTimeout(timer);
  }, [step, hints, waiting]);

  const hint = waiting && hints[step - 1];
  return (
    <div role="status" aria-atomic="true" className="flex items-start gap-3 rounded-xl bg-blue-50 px-4 py-3 text-sm text-ink">
      <Sparkles aria-hidden="true" className="mt-0.5 h-5 w-5 shrink-0 text-cobalt motion-safe:animate-pulse" />
      <div>
        <p className="font-semibold">
          {waiting ? `Reviewing your ${subject}…` : `Analysing your ${subject}…`}
        </p>
        {hint && <p className="mt-1 text-ink-soft">{hint}</p>}
        {waiting && step > hints.length && (
          <p className="mt-1 text-ink-soft">Your request is still here. Your questions will appear automatically.</p>
        )}
      </div>
    </div>
  );
}
