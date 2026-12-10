import React from 'react';
import ReactMarkdown from 'react-markdown';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { BookOpen, CheckCircle2, Loader2 } from 'lucide-react';
import { bi } from '@/lib/courseMeta';

export default function ReadingSection({ reading, completed, onComplete, isAr, saving }) {
  return (
    <div className="space-y-3">
      <Card className="p-4 sm:p-6">
        {reading ? (
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            className="prose prose-sm max-w-none leading-relaxed [&_h1]:text-xl [&_h1]:font-bold [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:mt-5 [&_h3]:font-semibold [&_p]:my-2.5 [&_ul]:list-disc [&_ul]:ps-5 [&_ol]:list-decimal [&_ol]:ps-5 [&_li]:my-1 [&_pre]:bg-muted [&_pre]:p-3 [&_pre]:rounded-lg [&_pre]:overflow-x-auto [&_pre]:text-xs [&_code]:text-xs [&_code]:font-mono [&_blockquote]:border-s-2 [&_blockquote]:border-primary/40 [&_blockquote]:ps-3 [&_blockquote]:text-muted-foreground"
          >
            <ReactMarkdown>{reading}</ReactMarkdown>
          </div>
        ) : (
          <div className="text-center py-6 space-y-2">
            <BookOpen className="w-8 h-8 mx-auto text-muted-foreground" />
            <p className="text-sm text-muted-foreground">{bi(isAr, 'The reading material for this lesson is being prepared.', 'محتوى القراءة لهذا الدرس قيد الإعداد.')}</p>
          </div>
        )}
      </Card>

      {completed ? (
        <Badge className="gap-1 border-0 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
          <CheckCircle2 className="w-3.5 h-3.5" /> {bi(isAr, 'Reading complete', 'تم إكمال القراءة')}
        </Badge>
      ) : (
        <Button size="sm" className="gap-1.5" disabled={!reading || saving} onClick={onComplete}>
          {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCircle2 className="w-4 h-4" />}
          {bi(isAr, 'Mark reading as complete', 'أكملت قراءة الدرس')}
        </Button>
      )}
    </div>
  );
}