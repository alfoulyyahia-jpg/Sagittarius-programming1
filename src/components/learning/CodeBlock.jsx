import React, { useState } from 'react';
import { Check, Copy } from 'lucide-react';

// Code is never translated: locked to LTR so Arabic pages keep it readable.
export default function CodeBlock({ code, label }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code || '');
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="rounded-lg border border-border bg-muted/40 overflow-hidden" dir="ltr" translate="no">
      <div className="flex items-center justify-between px-3 py-1.5 border-b border-border/60 bg-muted/60">
        <span className="text-[11px] font-medium text-muted-foreground uppercase tracking-wide">{label || 'code'}</span>
        <button onClick={copy} className="text-muted-foreground hover:text-foreground transition-colors" aria-label="Copy code">
          {copied ? <Check className="w-3.5 h-3.5 text-accent" /> : <Copy className="w-3.5 h-3.5" />}
        </button>
      </div>
      <pre className="p-3 text-[13px] leading-relaxed overflow-x-auto font-mono whitespace-pre">{code}</pre>
    </div>
  );
}