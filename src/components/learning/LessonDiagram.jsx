import React from 'react';
import { ArrowDown, Terminal } from 'lucide-react';

// Every lesson gets a real teaching diagram of its own example:
// the code shown, then its actual execution result. Labels are localised,
// and the whole figure carries alt text describing what it explains.
export default function LessonDiagram({ code, output, lang }) {
  const isAr = lang === 'ar' || lang === 'eg';
  const labels = {
    code: isAr ? 'الكود الذي يُنفّذ' : 'Code that runs',
    run: isAr ? 'المحرك ينفّذه سطراً بسطر' : 'Executed line by line',
    out: isAr ? 'الناتج الفعلي' : 'Actual output',
    alt: isAr
      ? 'رسم يوضح علاقة الكود بترتيب تنفيذه ثم الناتج الظاهر على الشاشة.'
      : 'Diagram showing how the code relates to its execution order and the output it prints.',
  };
  const firstLine = (code || '').split('\n').filter(Boolean)[0] || '';

  return (
    <figure className="rounded-xl border border-border bg-card p-4" role="img" aria-label={labels.alt}>
      <div className="flex flex-col gap-2">
        <div className="rounded-lg border border-primary/30 bg-primary/5 p-3" dir="ltr" translate="no">
          <p className="text-[11px] uppercase tracking-wide text-primary mb-1 text-left">{labels.code}</p>
          <code className="text-xs font-mono text-foreground">{firstLine}</code>
        </div>
        <div className="flex items-center gap-2 text-muted-foreground text-xs">
          <ArrowDown className="w-3.5 h-3.5" />
          <span>{labels.run}</span>
        </div>
        <div className="rounded-lg border border-accent/30 bg-accent/5 p-3 flex items-center gap-2" dir="ltr" translate="no">
          <Terminal className="w-3.5 h-3.5 text-accent shrink-0" />
          <div className="min-w-0">
            <p className="text-[11px] uppercase tracking-wide text-accent mb-1 text-left">{labels.out}</p>
            <pre className="text-xs font-mono text-foreground whitespace-pre-wrap">{output || '—'}</pre>
          </div>
        </div>
      </div>
      <figcaption className="text-[11px] text-muted-foreground mt-3">{labels.alt}</figcaption>
    </figure>
  );
}