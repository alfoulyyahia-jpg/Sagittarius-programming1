import React from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useLang } from '@/context/LanguageContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { asItems, bi, statusClass, statusLabel } from '@/lib/courseMeta';
import { CheckCircle2, Gamepad2, Loader2, RefreshCw, Sparkles } from 'lucide-react';

export default function LessonGameReview({ lesson, onRegenerate, regenerating }) {
  const { lang } = useLang();
  const isAr = lang === 'ar';
  const queryClient = useQueryClient();

  const { data: games = [] } = useQuery({
    queryKey: ['admin-lesson-game', lesson.id],
    queryFn: () => base44.entities.LessonGame.filter({ lesson_id: lesson.id }).then(asItems),
  });

  const game = games[0];

  const setStatus = useMutation({
    mutationFn: (status) => base44.entities.LessonGame.update(game.id, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-lesson-game', lesson.id] });
      queryClient.invalidateQueries({ queryKey: ['lesson-game', lesson.id] });
    },
  });

  return (
    <Card className="p-4 space-y-2">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-semibold text-sm flex items-center gap-2">
          <Gamepad2 className="w-4 h-4 text-primary" /> {bi(isAr, 'Educational game', 'اللعبة التعليمية')}
        </h3>
        {game && <Badge className={`border-0 text-[10px] ${statusClass(game.status)}`}>{statusLabel(game.status, isAr)}</Badge>}
        <Button size="sm" variant="outline" className="ms-auto gap-1.5" disabled={regenerating} onClick={onRegenerate}>
          {regenerating ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : game ? <RefreshCw className="w-3.5 h-3.5" /> : <Sparkles className="w-3.5 h-3.5" />}
          {game ? bi(isAr, 'Regenerate with AI', 'إعادة التوليد بالذكاء') : bi(isAr, 'Generate with AI', 'توليد بالذكاء')}
        </Button>
      </div>

      {!game ? (
        <p className="text-xs text-muted-foreground">
          {bi(isAr, 'No game yet. Processing the lesson with AI drafts one from its content.', 'لا توجد لعبة بعد. معالجة الدرس بالذكاء تنشئ واحدة من محتواه.')}
        </p>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
            <span className="font-medium text-foreground">{game.title}</span>
            <Badge variant="outline" className="text-[10px]">{game.format}</Badge>
            <span>{(game.questions || []).length} {bi(isAr, 'questions', 'أسئلة')}</span>
            <span>{bi(isAr, 'pass', 'النجاح')} {game.pass_score || 70}%</span>
          </div>

          <div className="space-y-1.5 max-h-64 overflow-y-auto">
            {(game.questions || []).map((question, index) => (
              <div key={index} className="rounded-md bg-muted p-2 text-xs space-y-1">
                <p className="font-medium">{index + 1}. {question.prompt}</p>
                <div className="grid sm:grid-cols-2 gap-1">
                  {(question.options || []).map((option, optionIndex) => (
                    <span key={optionIndex} className={`flex items-center gap-1 ${optionIndex === question.correct_index ? 'text-emerald-600 dark:text-emerald-400 font-medium' : 'text-muted-foreground'}`}>
                      {optionIndex === question.correct_index && <CheckCircle2 className="w-3 h-3 shrink-0" />}
                      {option}
                    </span>
                  ))}
                </div>
                {question.explanation && <p className="text-muted-foreground">{question.explanation}</p>}
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            <Button size="sm" className="gap-1.5" disabled={game.status === 'published' || setStatus.isPending} onClick={() => setStatus.mutate('published')}>
              <CheckCircle2 className="w-3.5 h-3.5" /> {bi(isAr, 'Approve and publish', 'اعتماد ونشر')}
            </Button>
            {game.status === 'published' && (
              <Button size="sm" variant="outline" onClick={() => setStatus.mutate('needs_review')}>
                {bi(isAr, 'Unpublish', 'إلغاء النشر')}
              </Button>
            )}
          </div>
        </>
      )}
    </Card>
  );
}