import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useLang } from '@/context/LanguageContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { RUNNABLE } from '@/lib/judge';
import { asItems, bi, difficultyClass, difficultyLabel } from '@/lib/courseMeta';
import ProblemEditor from '@/components/admin/ProblemEditor';
import { AlertTriangle, Eye, EyeOff, ListChecks, Loader2, Plus } from 'lucide-react';

export default function LessonProblemsEditor({ lesson }) {
  const { lang } = useLang();
  const isAr = lang === 'ar';
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [language, setLanguage] = useState(RUNNABLE.includes(lesson.language) ? lesson.language : 'python');
  const [openId, setOpenId] = useState('');

  const { data: problems = [] } = useQuery({
    queryKey: ['admin-lesson-problems', lesson.id],
    queryFn: () => base44.entities.Problem.filter({ lesson_id: lesson.id }).then(asItems),
  });

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['admin-lesson-problems', lesson.id] });
    queryClient.invalidateQueries({ queryKey: ['lesson-problems', lesson.id] });
  };

  const create = useMutation({
    mutationFn: () =>
      base44.entities.Problem.create({
        lesson_id: lesson.id,
        course_id: lesson.course_id,
        title: title.trim(),
        language,
        supported_languages: [language],
        difficulty: 'easy',
        statement: '',
        published: false,
        time_limit_ms: 4000,
        memory_limit_mb: 256,
      }),
    onSuccess: (problem) => {
      setTitle('');
      refresh();
      setOpenId(problem.id);
    },
  });

  const toggle = useMutation({
    mutationFn: (problem) => base44.entities.Problem.update(problem.id, { published: !problem.published }),
    onSuccess: refresh,
  });

  if (openId) return <ProblemEditor problemId={openId} onBack={() => setOpenId('')} />;

  return (
    <Card className="p-4 space-y-2">
      <h3 className="font-semibold text-sm flex items-center gap-2">
        <ListChecks className="w-4 h-4 text-primary" /> {bi(isAr, 'Programming problems', 'مسائل البرمجة')}
      </h3>

      <div className="flex flex-col sm:flex-row gap-2">
        <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder={bi(isAr, 'Problem title', 'عنوان المسألة')} />
        <Select value={language} onValueChange={setLanguage}>
          <SelectTrigger className="sm:w-32"><SelectValue /></SelectTrigger>
          <SelectContent>
            {RUNNABLE.map((code) => <SelectItem key={code} value={code}>{code}</SelectItem>)}
          </SelectContent>
        </Select>
        <Button className="gap-1.5 shrink-0" disabled={!title.trim() || create.isPending} onClick={() => create.mutate()}>
          {create.isPending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
          {bi(isAr, 'Add', 'إضافة')}
        </Button>
      </div>

      {problems.length === 0 ? (
        <p className="text-xs text-muted-foreground">{bi(isAr, 'No problems attached to this lesson yet.', 'لا توجد مسائل مرتبطة بهذا الدرس بعد.')}</p>
      ) : (
        problems.map((problem) => (
          <div key={problem.id} className="flex items-center gap-2 border-t border-border pt-2">
            <button className="min-w-0 flex-1 text-start" onClick={() => setOpenId(problem.id)}>
              <p className="text-sm truncate">{problem.title}</p>
              <p className="text-[11px] text-muted-foreground">
                {problem.language} · {problem.published ? bi(isAr, 'published', 'منشورة') : bi(isAr, 'draft', 'مسودة')}
                {problem.ai_analysis && !problem.ai_analysis.reviewed ? ` · ${bi(isAr, 'AI review pending', 'مراجعة الذكاء معلّقة')}` : ''}
              </p>
            </button>
            <Badge className={`border-0 text-[10px] ${difficultyClass(problem.difficulty)}`}>{difficultyLabel(problem.difficulty, isAr)}</Badge>
            {problem.published && !problem.ai_analysis?.reviewed && (
              <AlertTriangle className="w-3.5 h-3.5 text-amber-500" />
            )}
            <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => toggle.mutate(problem)} aria-label="Toggle publish">
              {problem.published ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
            </Button>
          </div>
        ))
      )}
    </Card>
  );
}