import React, { useState } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, XCircle, ListChecks, RotateCcw } from 'lucide-react';
import { base44 } from '@/api/base44Client';
import { pick } from '@/content/courses/helpers';

export const PASS_SCORE = 70;

// Module quiz: instant grading, per-question explanations, saved attempt.
export default function QuizRunner({ questions, courseKey, moduleKey, lang, title }) {
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [saving, setSaving] = useState(false);

  const submit = async () => {
    const details = questions.map((q, i) => ({
      index: i,
      picked: answers[i],
      correct: Number(answers[i]) === Number(q.a),
    }));
    const correctCount = details.filter((d) => d.correct).length;
    const score = Math.round((correctCount / questions.length) * 100);
    const passed = score >= PASS_SCORE;
    setResult({ score, passed, details });
    setSaving(true);
    try {
      await base44.entities.QuizAttempt.create({
        quiz_id: `${courseKey}:${moduleKey}`,
        quiz_title: title,
        score,
        passed,
        auto_submitted: false,
      });
    } catch {
      // Attempt logging is best-effort; the result stays visible regardless.
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setAnswers({});
    setResult(null);
  };

  return (
    <Card className="p-5 space-y-4" id={`quiz-${moduleKey}`}>
      <div className="flex items-center gap-2">
        <ListChecks className="w-4 h-4 text-primary" />
        <h3 className="font-semibold">{title}</h3>
        <span className="text-xs text-muted-foreground ms-auto">
          {questions.length} {lang === 'ar' || lang === 'eg' ? 'أسئلة' : 'questions'} · {PASS_SCORE}%
        </span>
      </div>

      {questions.map((q, i) => {
        const detail = result?.details[i];
        return (
          <div key={i} className="space-y-2">
            <p className="text-sm font-medium">{i + 1}. {pick(q.q, lang)}</p>
            <div className="space-y-1.5">
              {(q.o || []).map((opt, oi) => {
                const active = Number(answers[i]) === oi;
                const isRight = result && Number(q.a) === oi;
                const isWrongPick = result && active && !isRight;
                return (
                  <button
                    key={oi}
                    disabled={!!result}
                    onClick={() => setAnswers((prev) => ({ ...prev, [i]: oi }))}
                    className={`w-full text-start px-3 py-2 rounded-lg border text-sm transition-colors ${
                      isRight
                        ? 'border-accent bg-accent/10'
                        : isWrongPick
                          ? 'border-destructive bg-destructive/10'
                          : active
                            ? 'border-primary bg-primary/5'
                            : 'border-input hover:bg-muted/60'
                    }`}
                  >
                    {pick(opt, lang)}
                  </button>
                );
              })}
            </div>
            {detail && (
              <p className={`text-xs flex items-start gap-1.5 ${detail.correct ? 'text-accent' : 'text-destructive'}`}>
                {detail.correct ? <CheckCircle className="w-3.5 h-3.5 mt-0.5" /> : <XCircle className="w-3.5 h-3.5 mt-0.5" />}
                <span>{pick(q.e, lang)}</span>
              </p>
            )}
          </div>
        );
      })}

      {result ? (
        <div className="rounded-lg bg-muted/50 p-3 flex items-center justify-between gap-3">
          <p className="text-sm">
            <span className="font-bold text-lg">{result.score}%</span>{' '}
            <span className={result.passed ? 'text-accent' : 'text-destructive'}>
              {result.passed
                ? (lang === 'ar' || lang === 'eg' ? 'ناجح' : 'Passed')
                : (lang === 'ar' || lang === 'eg' ? `يحتاج ${PASS_SCORE}%` : `Needs ${PASS_SCORE}%`)}
            </span>
          </p>
          <Button variant="outline" size="sm" className="gap-2" onClick={reset} disabled={saving}>
            <RotateCcw className="w-3.5 h-3.5" />
            {lang === 'ar' || lang === 'eg' ? 'إعادة' : 'Retry'}
          </Button>
        </div>
      ) : (
        <Button
          onClick={submit}
          disabled={Object.keys(answers).length !== questions.length}
          className="w-full"
        >
          {lang === 'ar' || lang === 'eg' ? 'تسليم إجابات الوحدة' : 'Submit module quiz'}
        </Button>
      )}
    </Card>
  );
}