import React, { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { useAuth } from '@/lib/AuthContext';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { asItems, bi } from '@/lib/courseMeta';
import { AlertCircle, CheckCircle2, Clock, ListChecks, Loader2, RotateCcw, XCircle } from 'lucide-react';

export default function QuizSection({ quiz, isAr, completed, onComplete, saving }) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [stage, setStage] = useState('intro');
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [remaining, setRemaining] = useState(0);
  const [error, setError] = useState('');
  const [savingAttempt, setSavingAttempt] = useState(false);
  const submittedRef = useRef(false);

  const { data: attempts = [] } = useQuery({
    queryKey: ['quiz-attempts', quiz?.id, user?.email],
    queryFn: () => base44.entities.QuizAttempt.filter({ quiz_id: quiz.id }).then(asItems),
    enabled: !!user && !!quiz?.id,
  });

  const questions = quiz?.questions || [];
  const duration = Number(quiz?.duration_minutes) || 0;
  const passScore = Number(quiz?.passing_score) || 70;

  const finish = async (auto = false) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSavingAttempt(true);
    setError('');
    const graded = questions.filter((question) => question.type !== 'text' && Array.isArray(question.options) && question.options.length);
    const totalPoints = graded.reduce((sum, question) => sum + (Number(question.points) || 1), 0);
    const earned = graded.reduce((sum, question) => {
      const picked = answers[questions.indexOf(question)];
      return sum + (picked === question.correct_index ? Number(question.points) || 1 : 0);
    }, 0);
    const score = totalPoints ? Math.round((earned / totalPoints) * 100) : 0;
    const passed = score >= passScore;

    try {
      await base44.entities.QuizAttempt.create({
        quiz_id: quiz.id,
        quiz_title: quiz.title,
        score,
        passed,
        auto_submitted: auto,
      });
      setResult({ score, passed, auto });
      setStage('done');
      queryClient.invalidateQueries({ queryKey: ['quiz-attempts', quiz.id] });
      if (passed && !completed) onComplete();
    } catch (err) {
      setError(String(err?.message || err));
      submittedRef.current = false;
    } finally {
      setSavingAttempt(false);
    }
  };

  useEffect(() => {
    if (stage !== 'running' || !duration) return undefined;
    const tick = setInterval(() => {
      setRemaining((seconds) => {
        if (seconds <= 1) {
          clearInterval(tick);
          finish(true);
          return 0;
        }
        return seconds - 1;
      });
    }, 1000);
    return () => clearInterval(tick);
  }, [stage, duration]);

  if (!quiz) {
    return (
      <Card className="p-8 text-center space-y-2">
        <ListChecks className="w-8 h-8 mx-auto text-muted-foreground" />
        <p className="text-sm text-muted-foreground">{bi(isAr, 'No quiz has been added to this lesson yet.', 'لم يُضف اختبار لهذا الدرس بعد.')}</p>
      </Card>
    );
  }

  const best = attempts.length ? Math.max(...attempts.map((attempt) => Number(attempt.score) || 0)) : null;

  const start = () => {
    setAnswers({});
    setIndex(0);
    setResult(null);
    submittedRef.current = false;
    setRemaining(duration * 60);
    setStage('running');
  };

  if (stage === 'intro') {
    return (
      <Card className="p-6 space-y-3 text-center">
        <ListChecks className="w-9 h-9 mx-auto text-primary" />
        <h3 className="font-semibold">{quiz.title}</h3>
        <p className="text-sm text-muted-foreground">{quiz.description}</p>
        <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">{questions.length} {bi(isAr, 'questions', 'أسئلة')}</Badge>
          <Badge variant="outline">{bi(isAr, 'pass', 'النجاح')} {passScore}%</Badge>
          {duration ? <Badge variant="outline" className="gap-1"><Clock className="w-3 h-3" />{duration} {bi(isAr, 'min', 'دقيقة')}</Badge> : null}
          {best !== null && <Badge className="bg-primary/10 text-primary border-0">{bi(isAr, 'best', 'أفضل')} {best}%</Badge>}
        </div>
        {attempts.length > 0 && !quiz.allow_retry ? (
          <p className="text-xs text-muted-foreground">{bi(isAr, 'Retaking is disabled for this quiz.', 'إعادة المحاولة غير مسموحة لهذا الاختبار.')}</p>
        ) : (
          <Button className="gap-1.5" onClick={start} disabled={!questions.length}>
            {attempts.length > 0 ? <RotateCcw className="w-4 h-4" /> : <ListChecks className="w-4 h-4" />}
            {attempts.length > 0 ? bi(isAr, 'Retake quiz', 'أعد الاختبار') : bi(isAr, 'Start quiz', 'ابدأ الاختبار')}
          </Button>
        )}
      </Card>
    );
  }

  if (stage === 'done' && result) {
    return (
      <Card className="p-6 space-y-3 text-center">
        <div className={`w-14 h-14 rounded-full mx-auto flex items-center justify-center ${result.passed ? 'bg-emerald-500/15 text-emerald-500' : 'bg-rose-500/15 text-rose-500'}`}>
          {result.passed ? <CheckCircle2 className="w-7 h-7" /> : <XCircle className="w-7 h-7" />}
        </div>
        <h3 className="text-lg font-semibold">{result.score}%</h3>
        <p className="text-sm text-muted-foreground">
          {result.passed ? bi(isAr, 'You passed this quiz.', 'لقد نجحت في هذا الاختبار.') : bi(isAr, `You need ${passScore}% to pass.`, `تحتاج ${passScore}% للنجاح.`)}
          {result.auto ? ` · ${bi(isAr, 'submitted when time ran out', 'تم التسليم عند انتهاء الوقت')}` : ''}
        </p>
        {quiz.allow_retry && (
          <Button variant="outline" className="gap-1.5" onClick={start}>
            <RotateCcw className="w-4 h-4" /> {bi(isAr, 'Try again', 'حاول مرة أخرى')}
          </Button>
        )}
      </Card>
    );
  }

  const question = questions[index];
  const value = answers[index];
  const answeredCount = Object.keys(answers).length;

  return (
    <Card className="p-4 space-y-3">
      <div className="flex items-center justify-between text-xs text-muted-foreground">
        <span>{bi(isAr, 'Question', 'سؤال')} {index + 1}/{questions.length}</span>
        {duration ? (
          <span className={`flex items-center gap-1 ${remaining < 60 ? 'text-destructive' : ''}`}>
            <Clock className="w-3.5 h-3.5" />
            {Math.floor(remaining / 60)}:{String(remaining % 60).padStart(2, '0')}
          </span>
        ) : null}
      </div>

      <p dir="auto" className="font-medium">{question.prompt}</p>

      {Array.isArray(question.options) && question.options.length ? (
        <div className="space-y-1.5">
          {question.options.map((option, optionIndex) => (
            <button
              key={optionIndex}
              dir="auto"
              onClick={() => setAnswers({ ...answers, [index]: optionIndex })}
              className={`w-full text-start text-sm rounded-lg border px-3 py-2 transition-colors flex items-center gap-2 ${
                value === optionIndex ? 'border-primary bg-primary/10' : 'border-border hover:border-primary/50'
              }`}
            >
              <span className="font-mono text-[10px] text-muted-foreground">{String.fromCharCode(65 + optionIndex)}</span>
              <span>{option}</span>
            </button>
          ))}
        </div>
      ) : (
        <Input
          dir="auto"
          value={value || ''}
          onChange={(event) => setAnswers({ ...answers, [index]: event.target.value })}
          placeholder={bi(isAr, 'Your answer', 'إجابتك')}
        />
      )}

      {error && <p className="flex items-center gap-1.5 text-xs text-destructive"><AlertCircle className="w-3.5 h-3.5" />{error}</p>}

      <div className="flex items-center gap-2">
        <Button variant="outline" size="sm" disabled={index === 0} onClick={() => setIndex(index - 1)}>{bi(isAr, 'Back', 'السابق')}</Button>
        {index + 1 < questions.length ? (
          <Button size="sm" className="ms-auto" onClick={() => setIndex(index + 1)}>{bi(isAr, 'Next', 'التالي')}</Button>
        ) : (
          <Button size="sm" className="ms-auto gap-1.5" disabled={savingAttempt} onClick={() => finish(false)}>
            {savingAttempt ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
            {bi(isAr, 'Submit answers', 'تسليم الإجابات')}
          </Button>
        )}
      </div>
      <p className="text-[11px] text-muted-foreground text-center">{answeredCount}/{questions.length} {bi(isAr, 'answered', 'تمت الإجابة')}</p>
    </Card>
  );
}