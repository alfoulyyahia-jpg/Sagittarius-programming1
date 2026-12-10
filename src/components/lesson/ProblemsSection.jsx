import React, { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { CheckCircle2, ChevronRight, ListChecks } from 'lucide-react';
import { asItems, bi, difficultyClass, difficultyLabel } from '@/lib/courseMeta';
import ProblemWorkspace from '@/components/lesson/ProblemWorkspace';

export default function ProblemsSection({ problems, lesson, isAr, dir, completed, onComplete }) {
  const { user } = useAuth();
  const [openId, setOpenId] = useState('');
  const [version, setVersion] = useState(0);

  const { data: submissions = [] } = useQuery({
    queryKey: ['lesson-submissions', lesson.id, user?.email, version],
    queryFn: () => base44.entities.Submission.filter({ lesson_id: lesson.id }).then(asItems),
    enabled: !!user,
  });

  const solved = new Set(submissions.filter((row) => row.status === 'accepted').map((row) => row.problem_id));
  const solvedCount = problems.filter((problem) => solved.has(problem.id)).length;
  const allSolved = problems.length > 0 && solvedCount === problems.length;

  // The section completes only when every problem in it has an accepted run.
  useEffect(() => {
    if (allSolved && !completed) onComplete();
  }, [allSolved, completed]);

  if (!problems.length) {
    return (
      <Card className="p-8 text-center space-y-2">
        <ListChecks className="w-8 h-8 mx-auto text-muted-foreground" />
        <p className="text-sm text-muted-foreground">
          {bi(isAr, 'No practice problems are attached to this lesson yet.', 'لا توجد مسائل تدريبية مرتبطة بهذا الدرس بعد.')}
        </p>
      </Card>
    );
  }

  const open = problems.find((problem) => problem.id === openId);

  if (open) {
    return (
      <ProblemWorkspace
        problem={open}
        lesson={lesson}
        isAr={isAr}
        onBack={() => setOpenId('')}
        onSolved={() => setVersion((value) => value + 1)}
      />
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between text-xs text-muted-foreground px-1">
        <span>{bi(isAr, 'Solved', 'تم الحل')}: {solvedCount}/{problems.length}</span>
        {completed && (
          <Badge className="gap-1 border-0 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
            <CheckCircle2 className="w-3.5 h-3.5" /> {bi(isAr, 'Problems complete', 'اكتملت المسائل')}
          </Badge>
        )}
      </div>

      {problems.map((problem) => (
        <Card key={problem.id} className="p-3 flex items-center gap-3 hover:border-primary/40 transition-colors">
          <span className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${solved.has(problem.id) ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-primary/10 text-primary'}`}>
            {solved.has(problem.id) ? <CheckCircle2 className="w-4 h-4" /> : <ListChecks className="w-4 h-4" />}
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium truncate">{problem.title}</p>
            <p className="text-[11px] text-muted-foreground">
              {(problem.supported_languages?.length ? problem.supported_languages : [problem.language]).join(' · ')}
              {problem.time_limit_ms ? ` · ${problem.time_limit_ms} ms` : ''}
            </p>
          </div>
          <Badge className={`border-0 text-[10px] shrink-0 ${difficultyClass(problem.difficulty)}`}>
            {difficultyLabel(problem.difficulty, isAr)}
          </Badge>
          <Button size="sm" variant="outline" className="gap-1 shrink-0" onClick={() => setOpenId(problem.id)}>
            {solved.has(problem.id) ? bi(isAr, 'Review', 'مراجعة') : bi(isAr, 'Solve', 'حل')}
            <ChevronRight className={`w-3.5 h-3.5 ${dir === 'rtl' ? 'rotate-180' : ''}`} />
          </Button>
        </Card>
      ))}

      {!allSolved && (
        <p className="text-[11px] text-muted-foreground px-1">
          {bi(isAr, 'This step completes when every problem above is accepted by the judge.', 'تُكتمل هذه الخطوة عندما يقبل المحكم حلاً لكل مسألة بالأعلى.')}
        </p>
      )}
    </div>
  );
}