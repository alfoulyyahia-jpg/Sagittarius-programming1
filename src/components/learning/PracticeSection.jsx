import React from 'react';
import { Link } from 'react-router-dom';
import { useLang } from '@/context/LanguageContext';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Code2, ListChecks } from 'lucide-react';
import { DIFFICULTY_LABEL } from '@/lib/judge';
import { pick } from '@/content/courses/helpers';

// Practice problems come from the database: their hidden cases are stored as
// hashes, so nothing about the expected answers reaches the page.
export default function PracticeSection({ problems, lang }) {
  const { t } = useLang();
  if (!problems || problems.length === 0) return null;

  return (
    <div className="space-y-2">
      <h3 className="font-semibold flex items-center gap-2">
        <ListChecks className="w-4 h-4 text-primary" />
        {t('practice')}
        <span className="text-xs text-muted-foreground font-normal">({problems.length})</span>
      </h3>
      <div className="space-y-2">
        {problems.map((problem) => (
          <div key={problem.id} className="rounded-xl border border-border bg-card p-3 flex flex-wrap items-center gap-2">
            <Badge variant="secondary" className="text-[10px]">
              {pick(DIFFICULTY_LABEL[problem.difficulty], lang) || problem.difficulty}
            </Badge>
            <span className="text-sm font-medium flex-1 min-w-[140px]">{problem.title}</span>
            <Link to={`/compiler?problem=${problem.id}`}>
              <Button size="sm" variant="outline" className="gap-1.5">
                <Code2 className="w-3.5 h-3.5" />
                {t('solveProblem')}
              </Button>
            </Link>
          </div>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground">
        {lang === 'ar' || lang === 'eg'
          ? 'كل إرسال يُنفّذ فعلياً على حالات اختبار عامة وخفية، والنتيجة تأتي من التشغيل لا من مقارنة العينات.'
          : 'Every submission runs for real against public and hidden cases; the verdict comes from execution, not from matching samples.'}
      </p>
    </div>
  );
}